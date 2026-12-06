// Diagnostic Logement (5 déc 2026, décision de Jeremy) : demandes de devis des particuliers et inscriptions des diagnostiqueurs.
// Phase de lancement : chaque demande est enregistrée et envoyée par e-mail à Jeremy. La vente des demandes aux diagnostiqueurs viendra ensuite.
import { createClient } from "npm:@supabase/supabase-js@2";
import { mail, mailAlerte, mailClient, mailClientSansPro, mailJeremyDevis, fiche, esc, SITE } from "./dl-mail.ts";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://jeremstyke.github.io", "https://diagnostic-logement.fr", "https://www.diagnostic-logement.fr", "http://localhost:8767"];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
const t = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
// Commune officielle (API Géo de l'État) : nom, coordonnées et département, à partir du code INSEE choisi dans le formulaire.
async function commune(insee: string) {
  if (!/^[0-9AB]{5}$/i.test(insee)) return null;
  const r = await fetch(`https://geo.api.gouv.fr/communes/${insee}?fields=nom,centre,codeDepartement,codesPostaux`, { signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!r || !r.ok) return null;
  const c: any = await r.json().catch(() => null);
  return c && c.centre ? { nom: c.nom, lat: c.centre.coordinates[1], lon: c.centre.coordinates[0], dep: c.codeDepartement, cps: c.codesPostaux || [] } : null;
}
function km(a: number, b: number, c: number, d: number) { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
async function envoyer(to: string, sujet: string, html: string) {
  const { data } = await sb.from("tm_cfg").select("v").eq("k", "resend_qoaq").maybeSingle();
  if (!data?.v) return;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${data.v}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Diagnostic Logement <alertes@qui-offre-a-qui.fr>", to: [to], reply_to: "contact@diagnostic-logement.fr", subject: sujet, html }) });
    if (!r.ok) console.log("resend", (await r.text()).slice(0, 200));
  } catch (e) { console.log("resend", String(e).slice(0, 200)); }
}
Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
  const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", ...cors } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return out({ error: "methode" }, 405);
  let b: any; try { b = JSON.parse(await req.text()); } catch { return out({ error: "format" }, 400); }
  if (b.a === "hit") { await sb.from("dl_hits").insert({ n: t(b.n, 40), p: t(b.p, 200) }); return out({ ok: true }); }
  if (b.site) return out({ ok: true }); // robot (champ piège rempli)
  const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
  const ipH = await sha("dl|" + ip);
  const hier = new Date(Date.now() - 864e5).toISOString();
  if (b.a === "devis") {
    // Durées de conservation annoncées dans la politique de confidentialité : demandes 12 mois, comptes pros inactifs 3 ans.
    await sb.from("dl_demandes").delete().lt("cree", new Date(Date.now() - 365 * 864e5).toISOString());
    await sb.from("dl_pros").delete().lt("derniere_connexion", new Date(Date.now() - 3 * 365 * 864e5).toISOString());
    const d = { op: t(b.op, 20), type: t(b.type, 20), cp: t(b.cp, 5), ville: t(b.ville, 80), surface: t(b.surface, 6), annee: t(b.annee, 20), diags: (Array.isArray(b.diags) ? b.diags : []).map((x: unknown) => t(x, 20)).slice(0, 10), delai: t(b.delai, 20), nom: t(b.nom, 80), tel: t(b.tel, 25), email: t(b.email, 160), message: t(b.message, 800), page: t(b.page, 200), ip_h: ipH };
    const manque = !/^[0-9][0-9AB][0-9]{3}$/i.test(d.cp) ? "code postal" : !d.ville ? "ville" : !d.nom ? "nom" : d.tel.replace(/\D/g, "").length < 9 ? "téléphone" : !EMAIL.test(d.email) ? "e-mail" : "";
    if (manque) return out({ error: "champs", champ: manque }, 400);
    if (!Array.isArray(b.accord) || !b.accord.length) return out({ error: "champs", champ: "accord" }, 400);
    const { count } = await sb.from("dl_demandes").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier);
    if ((count || 0) >= 4) return out({ error: "limite" }, 429);
    const com = await commune(t(b.insee, 5));
    let dep = d.cp.startsWith("20") ? (Number(d.cp) < 20200 ? "2A" : "2B") : d.cp.startsWith("97") ? d.cp.slice(0, 3) : d.cp.slice(0, 2);
    if (com) { dep = com.dep; d.ville = com.nom; }
    const geo = com ? { insee: t(b.insee, 5), lat: com.lat, lon: com.lon } : {};
    const jeton = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const { data: cree, error } = await sb.from("dl_demandes").insert({ ...d, dep, ...geo, jeton }).select("id").single();
    if (error || !cree) { console.log("insert", error?.message); return out({ error: "base" }, 500); }
    // Alerte aux diagnostiqueurs vérifiés dont la zone couvre la commune (rayon autour de leur ville, ou département entier), sans les coordonnées du client.
    const { data: tous } = await sb.from("dl_pros").select("email,deps,lat,lon,rayon").eq("statut", "valide").limit(1000);
    const pros = (tous || []).map((pr) => ({ ...pr, dist: com && pr.lat != null ? Math.round(km(com.lat, com.lon, pr.lat, pr.lon)) : null })).filter((pr) => (pr.dist != null && pr.dist <= (pr.rayon || 30)) || (pr.deps || []).includes(dep));
    const dd = { ...d, dep, annuler: `${SITE}/annuler-ma-demande/?id=${cree.id}&j=${jeton}` };
    for (const pr of pros) await envoyer(pr.email, pr.dist != null ? `Nouvelle demande à ${pr.dist} km : ${d.ville}` : `Nouvelle demande à ${d.ville} (${d.cp})`, mailAlerte(dd, pr.dist));
    await envoyer(d.email, pros.length ? "Votre demande de devis est bien envoyée" : "Votre demande de devis est bien reçue", pros.length ? mailClient(dd) : mailClientSansPro(dd));
    await envoyer("juryjeremy@gmail.com", `${pros.length ? "🏠" : "⚠️ SANS PRO"} Demande de devis : ${d.ville} (${d.cp}), ${d.type} ${d.surface} m²`, mailJeremyDevis(dd, pros.length));
    return out({ ok: true });
  }
  // Annulation par le client (6 déc 2026), depuis le lien de son e-mail de confirmation (page /annuler-ma-demande/).
  // Les pros qui avaient débloqué le contact sont prévenus et recrédités, sauf si le client a trouvé son diagnostiqueur grâce au site
  // ou si le pro a marqué le client « Gagné ».
  if (b.a === "etat" || b.a === "annuler") {
    const id = Number(b.id) || 0, j = t(b.j, 40);
    const { data: dm } = await sb.from("dl_demandes").select("id,cree,type,surface,ville,cp,op,jeton,statut,annulee_le,nom").eq("id", id).maybeSingle();
    if (!dm || !dm.jeton || dm.jeton !== j) return out({ error: "lien" }, 404);
    const resume = { type: dm.type, surface: dm.surface, ville: dm.ville, cp: dm.cp, op: dm.op, cree: dm.cree, annulee: !!dm.annulee_le };
    if (b.a === "etat" || dm.annulee_le) return out({ ok: true, demande: resume });
    const MOTIFS = ["trouve_site", "trouve_ailleurs", "abandon", "erreur", "autre"];
    const motif = MOTIFS.includes(t(b.motif, 20)) ? t(b.motif, 20) : "autre";
    await sb.from("dl_demandes").update({ statut: "annulee", annulee_le: new Date().toISOString(), motif }).eq("id", id);
    const { data: achats } = await sb.from("dl_achats").select("id,pro_id,suivi").eq("demande_id", id);
    for (const a of achats || []) {
      const { data: pr } = await sb.from("dl_pros").select("id,email,credits").eq("id", a.pro_id).maybeSingle();
      if (!pr) continue;
      const rend = motif !== "trouve_site" && a.suivi !== "gagne";
      if (rend) await sb.from("dl_pros").update({ credits: (pr.credits || 0) + 1 }).eq("id", pr.id);
      await envoyer(pr.email, `Demande annulée par le client : ${dm.ville}`, mail({ apercu: "Le client a annulé sa demande", titre: "Demande annulée par le client",
        corps: fiche([["Logement", `${dm.type} de ${dm.surface} m²`], ["Commune", `${dm.ville} (${dm.cp})`]]) + `<p style="margin:0 0 14px">${esc(dm.nom)} a annulé sa demande de devis${motif === "trouve_site" ? " : il a trouvé son diagnostiqueur grâce au site." : "."} ${rend ? "<b>Le contact vous est rendu</b> : il est de nouveau disponible dans votre solde." : ""}</p>` }));
    }
    await envoyer("juryjeremy@gmail.com", `↩️ Demande annulée par le client : ${dm.ville}`, mail({ apercu: "Demande annulée", titre: "Demande annulée par le client", corps: `<p style="margin:0 0 14px">Demande n°${id} (${esc(dm.ville)}), motif : ${motif}. ${(achats || []).length} pro(s) prévenu(s).</p>` }));
    return out({ ok: true, demande: { ...resume, annulee: true } });
  }
  if (b.a === "pro") {
    const d = { nom: t(b.nom, 80), entreprise: t(b.entreprise, 120), email: t(b.email, 160), tel: t(b.tel, 25), certif: t(b.certif, 60), ville: t(b.ville, 80), zone: t(b.zone, 200), ip_h: ipH };
    if (!d.nom || !EMAIL.test(d.email) || !d.ville) return out({ error: "champs", champ: !d.nom ? "nom" : !d.ville ? "ville" : "e-mail" }, 400);
    const { count } = await sb.from("dl_pros").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier);
    if ((count || 0) >= 3) return out({ error: "limite" }, 429);
    await sb.from("dl_pros").insert(d);
    await envoyer("juryjeremy@gmail.com", `🧰 Nouveau diagnostiqueur inscrit : ${d.nom} (${d.ville})`, mail({ apercu: d.nom, titre: "Nouveau diagnostiqueur inscrit", corps: fiche([["Nom", d.nom], ["Entreprise", d.entreprise], ["E-mail", d.email], ["Téléphone", d.tel], ["Certification", d.certif], ["Ville", d.ville], ["Zone", d.zone]]) }));
    return out({ ok: true });
  }
  return out({ error: "action" }, 400);
});
