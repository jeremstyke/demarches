// Diagnostic Logement (5 déc 2026, décision de Jeremy) : demandes de devis des particuliers et inscriptions des diagnostiqueurs.
// Phase de lancement : chaque demande est enregistrée et envoyée par e-mail à Jeremy. La vente des demandes aux diagnostiqueurs viendra ensuite.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://jeremstyke.github.io", "https://diagnostic-logement.fr", "https://www.diagnostic-logement.fr", "http://localhost:8767"];
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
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
async function mailJeremy(sujet: string, lignes: [string, unknown][]) {
  const { data } = await sb.from("tm_cfg").select("v").eq("k", "resend_qoaq").maybeSingle();
  if (!data?.v) return;
  const html = `<div style="font-family:system-ui,sans-serif;color:#14262B"><table style="border-collapse:collapse">${lignes.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#56686D">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join("")}</table></div>`;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${data.v}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Diagnostic Logement <alertes@qui-offre-a-qui.fr>", to: ["juryjeremy@gmail.com"], subject: sujet, html }) });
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
    const { error } = await sb.from("dl_demandes").insert({ ...d, dep, ...geo });
    if (error) { console.log("insert", error.message); return out({ error: "base" }, 500); }
    // Alerte aux diagnostiqueurs inscrits sur ce département, sans les coordonnées du client.
    const { data: tous } = await sb.from("dl_pros").select("email,deps,lat,lon,rayon").eq("statut", "valide").limit(1000);
    const pros = (tous || []).filter((pr) => (pr.deps || []).includes(dep) || (com && pr.lat != null && km(com.lat, com.lon, pr.lat, pr.lon) <= (pr.rayon || 30)));
    const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "resend_qoaq").maybeSingle();
    for (const pr of pros || []) {
      if (!kc?.v) break;
      await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${kc.v}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Diagnostic Logement <alertes@qui-offre-a-qui.fr>", to: [pr.email], reply_to: "contact@pdfdemarches.fr", subject: `Nouvelle demande de devis à ${d.ville} (${d.cp})`,
        html: `<div style="font-family:system-ui,sans-serif;color:#14262B;max-width:560px"><p>Une nouvelle demande vient d'arriver dans votre secteur :</p><p style="font-size:17px"><b>${esc(d.type)} de ${esc(d.surface)} m² à ${esc(d.ville)} (${esc(d.cp)})</b><br>Pour : ${esc(d.op)}. Construction : ${esc(d.annee)}. Délai : ${esc(d.delai)}.<br>Diagnostics : ${esc(d.diags.join(", ") || "non précisé")}</p><p>Elle est partagée entre 3 diagnostiqueurs au maximum.</p><p><a href="https://jeremstyke.github.io/diagnostic-logement/espace-pro/" style="background:#0B6E5C;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:700">Voir la demande</a></p></div>` }) }).catch(() => null);
    }
    await mailJeremy(`🏠 Demande de devis : ${d.ville} (${d.cp}), ${d.type} ${d.surface} m²`, [["Pour", d.op], ["Logement", d.type], ["Ville", `${d.ville} (${d.cp})`], ["Surface", d.surface + " m²"], ["Construction", d.annee], ["Diagnostics", d.diags.join(", ") || "non précisé"], ["Délai", d.delai], ["Nom", d.nom], ["Téléphone", d.tel], ["E-mail", d.email], ["Précisions", d.message || "aucune"], ["Page", d.page]]);
    return out({ ok: true });
  }
  if (b.a === "pro") {
    const d = { nom: t(b.nom, 80), entreprise: t(b.entreprise, 120), email: t(b.email, 160), tel: t(b.tel, 25), certif: t(b.certif, 60), ville: t(b.ville, 80), zone: t(b.zone, 200), ip_h: ipH };
    if (!d.nom || !EMAIL.test(d.email) || !d.ville) return out({ error: "champs", champ: !d.nom ? "nom" : !d.ville ? "ville" : "e-mail" }, 400);
    const { count } = await sb.from("dl_pros").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier);
    if ((count || 0) >= 3) return out({ error: "limite" }, 429);
    await sb.from("dl_pros").insert(d);
    await mailJeremy(`🧰 Nouveau diagnostiqueur inscrit : ${d.nom} (${d.ville})`, [["Nom", d.nom], ["Entreprise", d.entreprise], ["E-mail", d.email], ["Téléphone", d.tel], ["Certification", d.certif], ["Ville", d.ville], ["Zone", d.zone]]);
    return out({ ok: true });
  }
  return out({ error: "action" }, 400);
});
