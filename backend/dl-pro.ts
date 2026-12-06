// Diagnostic Logement : espace des diagnostiqueurs (5 déc 2026, décision de Jeremy).
// Connexion par un code reçu par e-mail (pas de mot de passe). Le pro choisit ses départements et voit les demandes de devis de sa zone
// sans les coordonnées du client. « Voir le contact » coûte 1 crédit ; une demande est vendue à 3 diagnostiqueurs au maximum.
// Chaque inscription est validée à la main par Jeremy (vérification du numéro de certification) : tant qu'elle ne l'est pas, pas d'alerte ni de contact.
// Lancement : 3 crédits offerts à l'inscription. Packs payants par Gumroad (pingGumroad), bouton visible quand dl_pack_url est rempli.
import { createClient } from "npm:@supabase/supabase-js@2";
import { mail, p as par, bouton, mailCode, mailActive, mailRefus, mailJeremyPro, mailAlerte, mailClient, mailJeremyDevis } from "./dl-mail.ts";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://jeremstyke.github.io", "https://diagnostic-logement.fr", "https://www.diagnostic-logement.fr", "http://localhost:8768"];
const ESPACE = "https://diagnostic-logement.fr/espace-pro/";
const SELF = "https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dl-pro";
const ANNUAIRE = "https://diagnostiqueurs.din.developpement-durable.gouv.fr/";
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const SUIVIS = ["a_appeler", "appele", "attente", "relance", "devis", "gagne", "perdu", "sans_reponse", "non_valable"];
const MAX_PAR_DEMANDE = 3;
// Charte des diagnostiqueurs (5 déc 2026, Jeremy) : obligatoire avant l'inscription ; date et version enregistrées.
const CHARTE = "1";
const DEPS = new Set([...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, "0")).filter((d) => d !== "20"), "2A", "2B", "971", "972", "973", "974", "976"]);
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
const hasard = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, "0")).join("");
const t = (x: unknown, n: number) => String(x ?? "").trim().slice(0, n);
const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
async function envoyer(to: string, sujet: string, html: string) {
  const { data } = await sb.from("tm_cfg").select("v").eq("k", "resend_qoaq").maybeSingle();
  if (!data?.v) return false;
  const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${data.v}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Diagnostic Logement <alertes@qui-offre-a-qui.fr>", to: [to], reply_to: "contact@diagnostic-logement.fr", subject: sujet, html }) }).catch(() => null);
  if (!r || !r.ok) { console.log("resend", r ? (await r.text()).slice(0, 200) : "net"); return false; }
  return true;
}
async function proDe(s: string) {
  if (!s) return null;
  const { data } = await sb.from("dl_sessions").select("pro_id,expire").eq("h", await sha("dls|" + s)).maybeSingle();
  if (!data || new Date(data.expire) < new Date()) return null;
  const { data: p } = await sb.from("dl_pros").select("*").eq("id", data.pro_id).maybeSingle();
  return p;
}
async function commune(insee: string) {
  if (!/^[0-9AB]{5}$/i.test(insee)) return null;
  const r = await fetch(`https://geo.api.gouv.fr/communes/${insee}?fields=nom,centre,codeDepartement`, { signal: AbortSignal.timeout(6000) }).catch(() => null);
  if (!r || !r.ok) return null;
  const c: any = await r.json().catch(() => null);
  return c && c.centre ? { nom: c.nom, lat: c.centre.coordinates[1], lon: c.centre.coordinates[0], dep: c.codeDepartement } : null;
}
function km(a: number, b: number, c: number, d: number) { const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180; const h = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
const RAYONS = [10, 20, 30, 50, 80, 120];
// Pièces justificatives (6 déc 2026, Jeremy) : déposées par le pro dans son espace, stockées dans un espace privé (bucket dl-pieces),
// visibles seulement par Jeremy depuis le lien de l'e-mail de validation. Effacées avec le compte.
const PIECES: Record<string, string> = { certif: "Attestation de certification", assurance: "Attestation d'assurance RC professionnelle", kbis: "Kbis ou avis de situation SIRET" };
const MIMES: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
async function piecesDe(id: number) {
  const { data } = await sb.from("dl_pieces").select("id,type,chemin,nom,taille,recu").eq("pro_id", id).order("recu", { ascending: false });
  return data || [];
}
const lienPieces = (p: any) => `${SELF}?a=pieces&id=${p.id}&j=${p.jeton}`;
const couvre = (p: any, d: any) => (p.deps || []).includes(d.dep) || (p.lat != null && d.lat != null && km(p.lat, p.lon, d.lat, d.lon) <= (p.rayon || 30));
const publicPro = (p: any) => ({ charte: !!p.charte_le, statut: p.statut, insee: p.insee || "", rayon: p.rayon || 30, email: p.email, nom: p.nom || "", entreprise: p.entreprise || "", tel: p.tel || "", certif: p.certif || "", ville: p.ville || "", deps: p.deps || [], diags: p.diags || [], credits: p.credits, visible: !!p.visible, siret: p.siret || "", code_partenaire: p.code_partenaire || "" });

// Paiement Gumroad d'un pack de crédits (6 déc 2026 : Pack 5 contacts, 49 € HT). Le ping arrive par le relais gumroad-ping
// avec la clé dl_ping_key (tm_cfg). Le site ajoute ?pro=<id> au lien Gumroad ; sinon on retrouve le pro par l'e-mail d'achat.
// 5 déc 2026 (soir) : aussi « 1 contact » à 12 € HT (rjoir) et « Pack 10 contacts » à 89 € HT (iqpbci).
const PACKS: [RegExp, number][] = [[/xkxiu|diagnostic-logement-5-contacts|Pack 5 contacts - Diagnostic Logement/i, 5], [/rjoir|diagnostic-logement-1-contact|1 contact - Diagnostic Logement/i, 1], [/iqpbci|diagnostic-logement-10-contacts|Pack 10 contacts - Diagnostic Logement/i, 10]];
async function pingGumroad(cle: string, raw: string) {
  const J = (o: unknown, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "Content-Type": "application/json" } });
  const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dl_ping_key").maybeSingle();
  if (!kc?.v || cle !== kc.v) return J({ ok: false }, 403);
  const f = new URLSearchParams(raw);
  const perm = `${f.get("product_permalink") || ""} ${f.get("permalink") || ""} ${f.get("short_product_id") || ""} ${f.get("product_name") || ""}`;
  const pk = PACKS.find(([re]) => re.test(perm));
  if (!pk) return J({ ok: true, skip: true });
  const credits = pk[1] * Math.max(1, Math.min(20, Number(f.get("quantity")) || 1));
  const sale = t(f.get("sale_id"), 80), mailA = t(f.get("email"), 254).toLowerCase();
  const prix = `${(Number(f.get("price") || 0) / 100).toFixed(2)} ${f.get("currency") || ""}`;
  const rembourse = ["refunded", "disputed", "chargebacked"].some((k) => f.get(k) === "true");
  if (!sale) return J({ ok: false, sans_vente: true });
  const { data: deja } = await sb.from("dl_paiements").select("*").eq("sale_id", sale).maybeSingle();
  if (deja) {
    if (rembourse && !deja.rembourse) {
      await sb.from("dl_paiements").update({ rembourse: true }).eq("id", deja.id);
      if (deja.pro_id) { const { data: pr } = await sb.from("dl_pros").select("credits").eq("id", deja.pro_id).maybeSingle(); if (pr) await sb.from("dl_pros").update({ credits: Math.max(0, (pr.credits || 0) - deja.credits) }).eq("id", deja.pro_id); }
      await envoyer("juryjeremy@gmail.com", "↩️ Pack Diagnostic Logement remboursé", mail({ apercu: "Remboursement", titre: "Pack remboursé", corps: par(`Vente ${esc(sale)} (${esc(deja.email)}) : ${deja.credits} crédits retirés.`) }));
    }
    return J({ ok: true, deja: true });
  }
  if (rembourse) return J({ ok: true, ignore: true });
  let pro: any = null;
  const idP = Number(f.get("url_params[pro]")) || 0;
  if (idP) { const { data } = await sb.from("dl_pros").select("id,email,nom,credits").eq("id", idP).maybeSingle(); pro = data; }
  if (!pro && mailA) { const { data } = await sb.from("dl_pros").select("id,email,nom,credits").ilike("email", mailA).maybeSingle(); pro = data; }
  const { error } = await sb.from("dl_paiements").insert({ sale_id: sale, pro_id: pro?.id || null, email: mailA, credits, prix });
  if (error) return J({ ok: true, deja: true });
  if (!pro) {
    await envoyer("juryjeremy@gmail.com", "⚠️ Pack Diagnostic Logement payé sans compte", mail({ apercu: "Paiement sans compte", titre: "Paiement à rattacher", corps: par(`E-mail d'achat : ${esc(mailA)}. Vente ${esc(sale)}, ${prix}. Aucun compte pro trouvé : demande à Claude d'ajouter les ${credits} crédits au bon compte.`) }));
    return J({ ok: true, sans_compte: true });
  }
  const total = (pro.credits || 0) + credits;
  await sb.from("dl_pros").update({ credits: total }).eq("id", pro.id);
  await envoyer(pro.email, `${credits > 1 ? credits + " contacts ajoutés" : "1 contact ajouté"} à votre espace pro`, mail({ apercu: "Contacts ajoutés", titre: "Merci pour votre achat", corps: par(`${credits > 1 ? "Vos " + credits + " contacts sont disponibles" : "Votre contact est disponible"} : vous avez maintenant <b>${total} contact${total > 1 ? "s" : ""} disponible${total > 1 ? "s" : ""}</b> pour débloquer les coordonnées des demandes de votre secteur.`) + bouton("Ouvrir mon espace pro", ESPACE) + par("Votre facture se télécharge depuis le reçu Gumroad (lien « Generate » en bas du reçu).") }));
  await envoyer("juryjeremy@gmail.com", `💶 Pack Diagnostic Logement vendu : ${pro.nom || pro.email}`, mail({ apercu: "Pack vendu", titre: "Contacts vendus", corps: par(`${esc(pro.nom || "")} (${esc(pro.email)}) : +${credits} contacts, ${prix}. Ajout automatique, rien à faire.`) }));
  return J({ ok: true });
}

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
  const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", ...cors } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const uq = new URL(req.url);
  if (req.method === "POST" && uq.searchParams.get("gumroad")) return await pingGumroad(uq.searchParams.get("gumroad")!, await req.text());
  if (req.method === "GET") {
    // Liens « Valider » et « Refuser » de l'e-mail envoyé à Jeremy.
    const u = new URL(req.url), a = u.searchParams.get("a") || "", id = Number(u.searchParams.get("id")) || 0, j = u.searchParams.get("j") || "";
    const page = (titre: string, txt: string) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titre)}</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;color:#14262B"><h1 style="font-size:22px">${esc(titre)}</h1><p>${txt}</p></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    const { data: p } = await sb.from("dl_pros").select("*").eq("id", id).maybeSingle();
    if (a === "pieces" && p && j && p.jeton === j) {
      const ps = await piecesDe(id);
      let li = "";
      for (const x of ps) {
        const { data: su } = await sb.storage.from("dl-pieces").createSignedUrl(x.chemin, 3600);
        li += `<li style="margin:10px 0"><b>${esc(PIECES[x.type] || x.type)}</b><br><a href="${esc(su?.signedUrl || "#")}">${esc(x.nom || "fichier")}</a> <span style="color:#56686D">(${Math.round((x.taille || 0) / 1024)} Ko, reçu le ${new Date(x.recu).toLocaleDateString("fr-FR")})</span></li>`;
      }
      const lien = (x: string) => `${SELF}?a=${x}&id=${p.id}&j=${p.jeton}`;
      return page(`Pièces de ${p.nom || p.email}`, `Certification : <b>${esc(p.certif)}</b> · SIRET : <b>${esc(p.siret || "non indiqué")}</b> · <a href="${ANNUAIRE}">annuaire officiel</a></p><ul style="padding-left:18px">${li || "<li>Aucune pièce déposée pour l'instant.</li>"}</ul><p style="color:#56686D">Les liens sont valables 1 heure. Rechargez la page pour en obtenir de nouveaux.</p><p><a href="${lien("valider")}" style="background:#0B6E5C;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Valider</a> &nbsp; <a href="${lien("refuser")}" style="color:#B3261E">Refuser</a>`);
    }
    if (!p || !j || p.jeton !== j || !["valider", "refuser"].includes(a)) return page("Lien invalide", "Ce lien ne correspond à aucune inscription.");
    const ok = a === "valider";
    await sb.from("dl_pros").update({ statut: ok ? "valide" : "refuse", valide_le: ok ? new Date().toISOString() : null }).eq("id", id);
    if (ok) await envoyer(p.email, "Votre compte diagnostiqueur est activé", mailActive(p.nom || "", p.credits));
    else await envoyer(p.email, "Vérification de votre inscription", mailRefus());
    return page(ok ? "Diagnostiqueur validé" : "Inscription refusée", ok ? `${esc(p.nom)} a reçu un e-mail : son compte est actif.` : `${esc(p.email)} a été prévenu.`);
  }
  if (req.method !== "POST") return out({ error: "methode" }, 405);
  let b: any; try { b = await req.json(); } catch { return out({ error: "format" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
  const ipH = await sha("dl|" + ip);

  // Encadré public des pages de villes (6 déc 2026, option C de Jeremy) : seuls les pros validés qui ont coché « Apparaître sur la page de ma ville ».
  // Jamais d'e-mail ni de téléphone : le client passe par la demande de devis.
  if (b.a === "pros_ville") {
    const { data: c } = await sb.from("dl_communes").select("lat,lon,dep").ilike("nom", t(b.ville, 60)).eq("dep", t(b.dep, 3)).order("pop", { ascending: false }).limit(1).maybeSingle();
    if (!c) return out({ pros: [] });
    const { data: ps } = await sb.from("dl_pros").select("nom,entreprise,ville,deps,diags,lat,lon,rayon").eq("statut", "valide").eq("visible", true).limit(500);
    const pros = (ps || []).filter((x: any) => couvre(x, c)).map((x: any) => ({ nom: x.entreprise || x.nom || "", ville: x.ville || "", diags: x.diags || [], km: x.lat != null ? Math.round(km(x.lat, x.lon, c.lat, c.lon)) : null }))
      .filter((x: any) => x.nom).sort((x: any, y: any) => (x.km ?? 999) - (y.km ?? 999)).slice(0, 8);
    return out({ pros });
  }
  // Formulaire « Devenir partenaire » (6 déc 2026, Jeremy veut que les partenaires le contactent eux-mêmes) : public, 3 envois par IP et par jour.
  if (b.a === "partenaire") {
    const TYPES: Record<string, string> = { formation: "Centre de formation", certification: "Organisme de certification", assurance: "Assureur", logiciel: "Éditeur de logiciel", materiel: "Matériel", federation: "Fédération ou syndicat", autre: "Autre" };
    const d = { type: TYPES[t(b.type, 20)] ? t(b.type, 20) : "autre", organisme: t(b.organisme, 120), nom: t(b.nom, 80), email: t(b.email, 190).toLowerCase(), tel: t(b.tel, 25), site: t(b.site, 200), message: t(b.message, 2000) };
    if (String(b.piege || "")) return out({ ok: true });
    if (!d.organisme || !EMAIL.test(d.email) || d.message.length < 10) return out({ error: "champs" }, 400);
    const { count } = await sb.from("dl_demandes_partenaires").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", new Date(Date.now() - 864e5).toISOString());
    if ((count || 0) >= 3) return out({ error: "limite" }, 429);
    await sb.from("dl_demandes_partenaires").insert({ ...d, ip_h: ipH });
    await envoyer("juryjeremy@gmail.com", `🤝 Demande de partenariat : ${d.organisme} (${TYPES[d.type]})`, mail({ apercu: `${d.organisme} veut devenir partenaire.`, titre: "Demande de partenariat", corps: par("Une demande est arrivée depuis la page « Devenir partenaire » :") + `<table style="font:15px/1.6 Arial,sans-serif">${[["Type", TYPES[d.type]], ["Organisme", d.organisme], ["Nom", d.nom], ["E-mail", d.email], ["Téléphone", d.tel], ["Site", d.site]].map(([k, v]) => `<tr><td style="color:#56686D;padding-right:12px">${k}</td><td>${esc(v || "")}</td></tr>`).join("")}</table>` + par(esc(d.message).replace(/\n/g, "<br>")) + par("Réponds simplement à cette personne depuis ta boîte contact@diagnostic-logement.fr.") }));
    return out({ ok: true });
  }
  // Purge quotidienne (tâche pg_cron dl-pieces-purge) : justificatifs des inscriptions refusées depuis plus de 3 mois.
  if (b.a === "purge") {
    const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dm_ia_key").maybeSingle();
    if (!kc?.v || String(b.k || "") !== kc.v) return out({ error: "interdit" }, 403);
    const { data: refus } = await sb.from("dl_pros").select("id").eq("statut", "refuse").lt("derniere_connexion", new Date(Date.now() - 90 * 864e5).toISOString());
    let n = 0;
    for (const r of refus || []) { const ps = await piecesDe(r.id); if (ps.length) { await sb.storage.from("dl-pieces").remove(ps.map((x: any) => x.chemin)); await sb.from("dl_pieces").delete().eq("pro_id", r.id); n += ps.length; } }
    return out({ ok: true, effaces: n });
  }
  if (b.a === "apercu") {
    const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dm_ia_key").maybeSingle();
    if (!kc?.v || String(b.k || "") !== kc.v) return out({ error: "interdit" }, 403);
    const ex = { op: "vente", type: "maison", cp: "38200", ville: "Vienne", surface: "110", annee: "1949-1997", diags: ["dpe", "amiante", "elec", "gaz"], delai: "15j", nom: "Marie Exemple", tel: "06 00 00 00 00", email: "client@exemple.fr", message: "Maison avec sous-sol, disponible le samedi." };
    const pro = { nom: "Paul Exemple", entreprise: "Diag Exemple", email: "pro@exemple.fr", tel: "06 11 11 11 11", certif: "CPDI0000", zone: "Vienne + 30 km" };
    const liste: [string, string][] = [["1. Code de connexion", mailCode("482913")], ["2. Alerte nouvelle demande à côté de chez eux", mailAlerte(ex, 12)], ["3. Compte activé", mailActive("Paul Exemple", 3)], ["4. Inscription refusée", mailRefus()], ["5. Confirmation au client", mailClient(ex)], ["6. Pour toi : nouvelle demande", mailJeremyDevis(ex, 2)], ["7. Pour toi : diagnostiqueur à valider", mailJeremyPro(pro, ESPACE, ESPACE, ANNUAIRE)]];
    for (const [sujet, html] of liste) await envoyer("juryjeremy@gmail.com", "[Aperçu] " + sujet, html);
    return out({ ok: true, envoyes: liste.length });
  }
  if (b.a === "code") {
    const email = t(b.email, 160).toLowerCase();
    if (!EMAIL.test(email)) return out({ error: "email" }, 400);
    const quart = new Date(Date.now() - 15 * 60e3).toISOString();
    const [{ count: ne }, { count: ni }] = await Promise.all([
      sb.from("dl_codes").select("id", { count: "exact", head: true }).eq("email", email).gte("cree", quart),
      sb.from("dl_codes").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", quart)]);
    if ((ne || 0) >= 3 || (ni || 0) >= 8) return out({ error: "limite" }, 429);
    const code = String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000));
    await sb.from("dl_codes").insert({ email, code_h: await sha("dlc|" + email + "|" + code), ip_h: ipH });
    const ok = await envoyer(email, `${code} : votre code de connexion`, mailCode(code));
    return ok ? out({ ok: true }) : out({ error: "envoi" }, 502);
  }
  if (b.a === "connexion") {
    const email = t(b.email, 160).toLowerCase(), code = t(b.code, 6);
    const { data: c } = await sb.from("dl_codes").select("id,code_h,essais,cree").eq("email", email).order("cree", { ascending: false }).limit(1).maybeSingle();
    if (!c || Date.now() - new Date(c.cree).getTime() > 15 * 60e3) return out({ error: "expire" }, 400);
    if (c.essais >= 5) return out({ error: "essais" }, 429);
    if (c.code_h !== await sha("dlc|" + email + "|" + code)) { await sb.from("dl_codes").update({ essais: c.essais + 1 }).eq("id", c.id); return out({ error: "code" }, 400); }
    await sb.from("dl_codes").delete().eq("email", email);
    let { data: p } = await sb.from("dl_pros").select("*").ilike("email", email).maybeSingle();
    let nouveau = false;
    if (!p) {
      if (b.charte !== true) return out({ error: "charte" }, 400);
      const r = await sb.from("dl_pros").insert({ email, ip_h: ipH, charte_le: new Date().toISOString(), charte_version: CHARTE }).select("*").single();
      p = r.data; nouveau = true;
      await envoyer("juryjeremy@gmail.com", `🧰 Nouveau compte diagnostiqueur : ${email}`, mail({ apercu: email, titre: "Nouveau compte diagnostiqueur", corps: par(`Un diagnostiqueur vient de créer son compte : <b>${esc(email)}</b>. Il doit encore compléter son profil ; tu recevras alors le bouton de validation.`) }));
    }
    if (!p) return out({ error: "base" }, 500);
    const s = hasard(32);
    await sb.from("dl_sessions").insert({ h: await sha("dls|" + s), pro_id: p.id, expire: new Date(Date.now() + 60 * 864e5).toISOString() });
    await sb.from("dl_pros").update({ derniere_connexion: new Date().toISOString() }).eq("id", p.id);
    return out({ ok: true, s, nouveau });
  }

  const p = await proDe(t(b.s, 80));
  if (!p) return out({ error: "session" }, 401);

  if (b.a === "moi") {
    let demandes: any[] = [];
    if ((p.deps || []).length || p.lat != null) {
      const { data: brut } = await sb.from("dl_demandes").select("id,cree,op,type,cp,ville,surface,annee,diags,delai,dep,lat,lon,nom,tel,email,message,statut").not("statut", "in", "(test,annulee)").gte("cree", new Date(Date.now() - 60 * 864e5).toISOString()).order("cree", { ascending: false }).limit(1000);
      const data = (brut || []).filter((d) => couvre(p, d)).slice(0, 60);
      // 6 déc 2026 : les clients débloqués restent visibles même après 60 jours ou hors zone, pour le suivi.
      const { data: mesA } = await sb.from("dl_achats").select("demande_id").eq("pro_id", p.id).order("id", { ascending: false }).limit(300);
      const manquants = (mesA || []).map((a) => a.demande_id).filter((id) => !data.some((d) => d.id === id));
      if (manquants.length) {
        const { data: anciens } = await sb.from("dl_demandes").select("id,cree,op,type,cp,ville,surface,annee,diags,delai,dep,lat,lon,nom,tel,email,message,statut").in("id", manquants);
        data.push(...(anciens || []));
      }
      const ids = (data || []).map((d) => d.id);
      const { data: achats } = ids.length ? await sb.from("dl_achats").select("pro_id,demande_id,suivi,note,suivi_le,archive").in("demande_id", ids) : { data: [] };
      demandes = (data || []).map((d) => {
        const ach = (achats || []).filter((a) => a.demande_id === d.id);
        const mien = ach.find((a) => a.pro_id === p.id);
        const moi = !!mien;
        const dist = p.lat != null && d.lat != null ? Math.round(km(p.lat, p.lon, d.lat, d.lon)) : null;
        const base = { id: d.id, dist, cree: d.cree, op: d.op, type: d.type, cp: d.cp, ville: d.ville, surface: d.surface, annee: d.annee, diags: d.diags, delai: d.delai, pris: ach.length, complet: !moi && ach.length >= MAX_PAR_DEMANDE, debloquee: moi, annulee: d.statut === "annulee" };
        return moi ? { ...base, nom: d.nom, tel: d.tel, email: d.email, message: d.message, suivi: mien.suivi, note: mien.note || "", suivi_le: mien.suivi_le, archive: !!mien.archive } : base;
      });
    }
    // Pack de crédits : le bouton n'apparaît que si le lien est enregistré dans tm_cfg (dl_pack_url), c'est-à-dire une fois le produit publié.
    let pack: string | null = null, un: string | null = null, dix: string | null = null;
    if (p.statut === "valide") {
      const { data: cu } = await sb.from("tm_cfg").select("k,v").in("k", ["dl_pack_url", "dl_contact_url", "dl_pack10_url"]);
      const q = `?wanted=true&email=${encodeURIComponent(p.email)}&pro=${p.id}`;
      for (const c of cu || []) { if (c.k === "dl_pack_url" && c.v) pack = c.v + q; if (c.k === "dl_contact_url" && c.v) un = c.v + q; if (c.k === "dl_pack10_url" && c.v) dix = c.v + q; }
    }
    const pieces = (await piecesDe(p.id)).map((x: any) => ({ type: x.type, nom: x.nom, recu: x.recu }));
    return out({ ok: true, pro: publicPro(p), demandes, pack, un, dix, pieces });
  }
  if (b.a === "profil") {
    const deps = (Array.isArray(b.deps) ? b.deps : String(b.deps || "").split(/[\s,;]+/)).map((x: unknown) => t(x, 3).toUpperCase().replace(/^(\d)$/, "0$1")).filter((x: string) => DEPS.has(x));
    const com = await commune(t(b.insee, 5));
    const rayon = RAYONS.includes(Number(b.rayon)) ? Number(b.rayon) : 30;
    const geo = com ? { insee: t(b.insee, 5), lat: com.lat, lon: com.lon, ville: com.nom } : {};
    const maj: any = { nom: t(b.nom, 80), entreprise: t(b.entreprise, 120), tel: t(b.tel, 25), certif: t(b.certif, 60), ville: t(b.ville, 80), deps: [...new Set(deps)].slice(0, 20), diags: (Array.isArray(b.diags) ? b.diags : []).map((x: unknown) => t(x, 20)).slice(0, 12), rayon, visible: b.visible === true, siret: t(b.siret, 20).replace(/\D/g, "").slice(0, 14), ...geo };
    if (!p.charte_le) {
      if (b.charte !== true) return out({ error: "charte" }, 400);
      maj.charte_le = new Date().toISOString(); maj.charte_version = CHARTE;
    }
    // Code partenaire (6 déc 2026) : un centre de formation ou un partenaire donne un code à ses stagiaires ; une seule fois par compte, contacts offerts en plus.
    let codeEtat = "";
    const codeSaisi = t(b.code, 30).toUpperCase().replace(/\s+/g, "");
    if (codeSaisi && !p.code_partenaire) {
      const { data: cp } = await sb.from("dl_partenaires").select("code,bonus,actif").eq("code", codeSaisi).maybeSingle();
      if (cp && cp.actif) { maj.code_partenaire = cp.code; maj.credits = (p.credits || 0) + (cp.bonus || 0); codeEtat = "ok"; }
      else codeEtat = "invalide";
    }
    const aVerifier = maj.nom && maj.certif && p.statut !== "valide" && (p.statut !== "attente" || p.certif !== maj.certif);
    const extra: any = aVerifier ? { statut: "attente", jeton: hasard(16) } : {};
    await sb.from("dl_pros").update({ ...maj, ...extra }).eq("id", p.id);
    if (aVerifier) {
      const lien = (x: string) => `${SELF}?a=${x}&id=${p.id}&j=${extra.jeton}`;
      await envoyer("juryjeremy@gmail.com", `🧰 Diagnostiqueur à valider : ${maj.nom} (${maj.certif})`, mailJeremyPro({ ...maj, email: p.email, code_partenaire: maj.code_partenaire || p.code_partenaire || "", pieces: lienPieces({ ...p, ...extra }), nbPieces: (await piecesDe(p.id)).length, zone: (maj.ville || p.ville || "") + " + " + maj.rayon + " km" + (maj.deps.length ? ", départements " + maj.deps.join(", ") : "") }, lien("valider"), lien("refuser"), ANNUAIRE));
    }
    return out({ ok: true, code: codeEtat, pro: publicPro({ ...p, ...maj, ...extra }) });
  }
  if (b.a === "debloquer") {
    const id = Number(b.id) || 0;
    if (!p.nom || !p.certif) return out({ error: "profil" }, 400);
    if (p.statut !== "valide") return out({ error: "attente" }, 403);
    if (!p.charte_le) return out({ error: "charte" }, 403);
    const { data: d } = await sb.from("dl_demandes").select("*").eq("id", id).maybeSingle();
    if (!d || !couvre(p, d) || d.statut === "annulee") return out({ error: "demande" }, 404);
    const { data: deja } = await sb.from("dl_achats").select("id").eq("pro_id", p.id).eq("demande_id", id).maybeSingle();
    if (!deja) {
      if (p.credits < 1) return out({ error: "credits" }, 402);
      const { count } = await sb.from("dl_achats").select("id", { count: "exact", head: true }).eq("demande_id", id);
      if ((count || 0) >= MAX_PAR_DEMANDE) return out({ error: "complet" }, 409);
      const { error } = await sb.from("dl_achats").insert({ pro_id: p.id, demande_id: id });
      if (error) return out({ error: "base" }, 500);
      await sb.from("dl_pros").update({ credits: p.credits - 1 }).eq("id", p.id);
    }
    return out({ ok: true, credits: deja ? p.credits : p.credits - 1, contact: { nom: d.nom, tel: d.tel, email: d.email, message: d.message } });
  }
  // Suivi des clients débloqués (6 déc 2026) : statut et note privée du pro. « non_valable » prévient Jeremy (contact à recréditer après vérification).
  if (b.a === "suivi") {
    const id = Number(b.id) || 0, st = t(b.suivi, 20);
    if (!SUIVIS.includes(st)) return out({ error: "suivi" }, 400);
    const { data: a } = await sb.from("dl_achats").select("id,suivi,cree").eq("pro_id", p.id).eq("demande_id", id).maybeSingle();
    if (!a) return out({ error: "demande" }, 404);
    await sb.from("dl_achats").update({ suivi: st, note: t(b.note, 1000), suivi_le: new Date().toISOString() }).eq("id", a.id);
    if (st === "non_valable" && a.suivi !== "non_valable") {
      const recent = Date.now() - new Date(a.cree).getTime() < 7 * 864e5;
      await envoyer("juryjeremy@gmail.com", `⚠️ Contact signalé non valable : ${p.nom || p.email}`, mail({ apercu: "Contact signalé", titre: "Contact signalé non valable", corps: par(`${esc(p.nom || "")} (${esc(p.email)}) signale la demande n°${id} comme non valable${recent ? "" : " (débloquée il y a plus de 7 jours)"}. Note : ${esc(t(b.note, 1000)) || "aucune"}.`) + par("Vérifie, puis demande à Claude de recréditer 1 contact si c'est justifié.") }));
    }
    return out({ ok: true });
  }
  // Archiver ou ressortir un client (6 déc 2026).
  if (b.a === "archiver") {
    const { error } = await sb.from("dl_achats").update({ archive: b.archive === true }).eq("pro_id", p.id).eq("demande_id", Number(b.id) || 0);
    return error ? out({ error: "base" }, 500) : out({ ok: true });
  }
  if (b.a === "deconnexion") { await sb.from("dl_sessions").delete().eq("h", await sha("dls|" + t(b.s, 80))); return out({ ok: true }); }
  if (b.a === "piece") {
    const type = t(b.type, 20), mime = t(b.mime, 40).toLowerCase();
    if (!PIECES[type] || !MIMES[mime]) return out({ error: "format" }, 400);
    let bytes: Uint8Array;
    try { bytes = Uint8Array.from(atob(String(b.data || "")), (c) => c.charCodeAt(0)); } catch { return out({ error: "format" }, 400); }
    if (!bytes.length || bytes.length > 6 * 1024 * 1024) return out({ error: "taille" }, 400);
    const chemin = `${p.id}/${type}-${Date.now()}.${MIMES[mime]}`;
    const { error } = await sb.storage.from("dl-pieces").upload(chemin, bytes, { contentType: mime });
    if (error) { console.log("piece", error.message); return out({ error: "envoi" }, 500); }
    const anciennes = (await piecesDe(p.id)).filter((x: any) => x.type === type);
    if (anciennes.length) { await sb.storage.from("dl-pieces").remove(anciennes.map((x: any) => x.chemin)); await sb.from("dl_pieces").delete().in("id", anciennes.map((x: any) => x.id)); }
    await sb.from("dl_pieces").insert({ pro_id: p.id, type, chemin, nom: t(b.nom, 120), taille: bytes.length });
    const toutes = await piecesDe(p.id);
    // Dès que les 2 pièces obligatoires sont là, Jeremy est prévenu (une seule fois par jeton de vérification).
    if (p.statut === "attente" && p.jeton && type !== "kbis" && ["certif", "assurance"].every((k) => toutes.some((x: any) => x.type === k))) {
      await envoyer("juryjeremy@gmail.com", `📎 Pièces reçues : ${p.nom || p.email} (${p.certif || "?"})`, mail({ apercu: "Les justificatifs sont arrivés.", titre: "Pièces reçues", corps: par(`${esc(p.nom || p.email)} a déposé son attestation de certification et son attestation d'assurance.`) + bouton("Voir les pièces et valider", lienPieces(p)) }));
    }
    return out({ ok: true, pieces: toutes.map((x: any) => ({ type: x.type, nom: x.nom, recu: x.recu })) });
  }
  if (b.a === "supprimer") {
    const ps = await piecesDe(p.id);
    if (ps.length) await sb.storage.from("dl-pieces").remove(ps.map((x: any) => x.chemin));
    await sb.from("dl_pros").delete().eq("id", p.id); return out({ ok: true });
  }
  return out({ error: "action" }, 400);
});
