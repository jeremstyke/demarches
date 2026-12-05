// 1 dec 2026 (Jeremy) : test des prix. Paiement unique pour 1 an, sans renouvellement automatique.
// PDF Démarches : 9,99 € TTC (4,99 € avec NOEL en décembre 2026) (Gumroad zuyahi). Hoplien Pro : 4,99 € TTC (Gumroad flkvpv).
// Reçoit le ping Gumroad relayé par gumroad-ping (?gumroad=clé) et ajoute 1 an au compte.
// Une fois par jour (pg_cron, ?rappels=clé) : rappels par mail 15 jours et 3 jours avant la fin, puis le jour de la fin.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const J = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json" } });
const AN = 365 * 864e5;
const SITES = {
  demarches: { nom: "PDF Démarches", offre: "le compte complet PDF Démarches", prix: "9,99 €", lien: "https://pdfdemarches.fr/compte/?src=rappel", couleur: "#17784A" },
  hop: { nom: "Hoplien", offre: "Hoplien Pro", prix: "4,99 €", lien: "https://hoplien.fr/pro/?src=rappel", couleur: "#2563EB" },
};
async function cles() { const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["annuel_ping_key", "resend_cvlibre", "resend_qoaq"]); const c: Record<string, string> = {}; (data || []).forEach((r) => { c[r.k] = r.v; }); return c; }
async function mail(c: Record<string, string>, nom: string, to: string, sujet: string, html: string, text: string) {
  for (const [k, from] of [["resend_cvlibre", `${nom} <nepasrepondre@cvlibre.com>`], ["resend_qoaq", `${nom} <nepasrepondre@qui-offre-a-qui.fr>`]]) {
    if (!c[k]) continue;
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: nom === "PDF Démarches" ? "contact@pdfdemarches.fr" : "contact@cvlibre.com", subject: sujet, html, text }) });
      if (r.ok) return true;
      console.log("resend", (await r.text()).slice(0, 200));
    } catch (e) { console.log("resend", String(e).slice(0, 200)); }
  }
  return false;
}
async function alerte(c: Record<string, string>, sujet: string, lignes: string[]) {
  if (!c.resend_qoaq) return;
  try { await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c.resend_qoaq}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Alertes Jérémy <alertes@qui-offre-a-qui.fr>", to: ["juryjeremy@gmail.com"], subject: sujet, text: lignes.join("\n") }) }); } catch { /* rien */ }
}
const jour = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
function gabarit(s: typeof SITES.demarches, titre: string, texte: string, bouton: string) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#EEF1F4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF1F4"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#172033"><tr><td style="background:#172033;padding:18px 24px;font-size:19px;font-weight:bold;color:#ffffff">${s.nom}</td></tr><tr><td style="padding:28px 28px 8px"><p style="margin:0 0 12px;font-size:21px;font-weight:bold;line-height:1.3">${titre}</p><p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#3d4555">${texte}</p><a href="${s.lien}" style="display:inline-block;background:${s.couleur};color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:12px">${bouton}</a><p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#5b6475">Pas d'abonnement : rien n'est prélevé sans votre accord. Si vous ne faites rien, votre compte repasse simplement en version gratuite.</p></td></tr><tr><td style="padding:18px 28px 24px;font-size:12px;color:#8a93a3">Une question ? Répondez simplement à ce message.</td></tr></table></td></tr></table></body></html>`;
}
async function jusquActuel(site: string, email: string) {
  if (site === "demarches") { const { data } = await sb.from("dm_comptes").select("abo_jusqu").eq("email", email).maybeSingle(); return data?.abo_jusqu ? new Date(data.abo_jusqu).getTime() : 0; }
  const { data } = await sb.from("hop_comptes").select("pro_jusqu").eq("email", email).maybeSingle(); return data?.pro_jusqu ? new Date(data.pro_jusqu).getTime() : 0;
}
async function fixer(site: string, email: string, t: number) {
  if (site === "demarches") await sb.from("dm_comptes").update({ abo_jusqu: new Date(t).toISOString() }).eq("email", email);
  else await sb.from("hop_comptes").update({ pro_jusqu: new Date(t).toISOString(), pro_demande: null }).eq("email", email);
}
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return J({ ok: false }, 405);
  const u = new URL(req.url), c = await cles();
  if (!c.annuel_ping_key) return J({ ok: false }, 500);

  if (u.searchParams.get("gumroad") === c.annuel_ping_key) {
    const f = new URLSearchParams(await req.text());
    const perm = `${f.get("product_permalink") || ""} ${f.get("permalink") || ""} ${f.get("product_name") || ""}`;
    const site = /zuyahi|1 an de compte complet/i.test(perm) ? "demarches" : /flkvpv|1 an en version Pro/i.test(perm) ? "hop" : "";
    if (!site) return J({ ok: true, skip: true });
    const mailA = String(f.get("email") || "").toLowerCase().trim().slice(0, 254), sale = String(f.get("sale_id") || "").slice(0, 80) || null;
    let email = "";
    if (site === "demarches") {
      for (const e of [String(f.get("url_params[compte]") || "").toLowerCase().trim(), mailA]) {
        if (!e || email) continue; const { data } = await sb.from("dm_comptes").select("email").eq("email", e).maybeSingle(); if (data) email = data.email;
      }
    } else {
      const gid = String(f.get("url_params[hop]") || "");
      if (/^[0-9a-f-]{36}$/.test(gid)) email = (await sb.from("hop_comptes").select("email").eq("gid", gid).maybeSingle()).data?.email || "";
      if (!email && mailA) email = (await sb.from("hop_comptes").select("email").eq("email", mailA).maybeSingle()).data?.email || "";
    }
    const S = SITES[site as "demarches" | "hop"];
    if (!email) { await alerte(c, `⚠️ ${S.nom} 1 an : paiement sans compte trouvé`, [`E-mail Gumroad : ${mailA}`, `Vente : ${sale}`, "Demande à Claude d'activer le bon compte."]); return J({ ok: false, sans_compte: true }); }
    const rembourse = f.get("refunded") === "true" || f.get("disputed") === "true" || f.get("chargebacked") === "true";
    if (rembourse) {
      if (sale) await sb.from("achats_annuels").update({ rembourse: true }).eq("sale_id", sale);
      await fixer(site, email, Date.now());
      await alerte(c, `↩️ ${S.nom} 1 an : remboursement (${email})`, [`Compte : ${email}`, "Le compte est repassé en gratuit."]);
      return J({ ok: true });
    }
    if (sale) { const { data: deja } = await sb.from("achats_annuels").select("id").eq("sale_id", sale).maybeSingle(); if (deja) return J({ ok: true, deja: true }); }
    const fin = Math.max(Date.now(), await jusquActuel(site, email)) + AN;
    await fixer(site, email, fin);
    await sb.from("achats_annuels").insert({ site, email, sale_id: sale, fin: new Date(fin).toISOString() });
    await alerte(c, `💶 ${S.nom} : 1 an payé (${email})`, [`Compte : ${email}`, `Actif jusqu'au : ${jour(new Date(fin))}`, "Activation automatique, rien à faire."]);
    return J({ ok: true });
  }

  if (u.searchParams.get("rappels") === c.annuel_ping_key) {
    const now = Date.now(), envoyes: string[] = [];
    const { data } = await sb.from("achats_annuels").select("*").eq("rembourse", false).gte("fin", new Date(now - 3 * 864e5).toISOString()).lte("fin", new Date(now + 16 * 864e5).toISOString()).order("created_at", { ascending: false });
    const vu = new Set<string>();
    for (const a of data || []) {
      const cle = a.site + "|" + a.email; if (vu.has(cle)) continue; vu.add(cle); // seulement le dernier achat
      const actuel = await jusquActuel(a.site, a.email);
      if (Math.abs(actuel - new Date(a.fin).getTime()) > 864e5) continue; // déjà prolongé autrement
      const S = SITES[a.site as "demarches" | "hop"], fin = new Date(a.fin), reste = fin.getTime() - now;
      let champ = "", sujet = "", titre = "", texte = "", bouton = "";
      if (reste <= 0 && !a.rappel_fin) { champ = "rappel_fin"; sujet = `Votre année ${S.nom} est terminée`; titre = "Votre année est terminée"; texte = `Votre accès à ${S.offre} s'est terminé le ${jour(fin)}. Votre compte est repassé en version gratuite : rien n'est perdu. Vous pouvez reprendre une année quand vous voulez, pour ${S.prix}.`; bouton = "Reprendre 1 an"; }
      else if (reste > 0 && reste <= 3 * 864e5 && !a.rappel_3) { champ = "rappel_3"; sujet = `Plus que 3 jours de ${S.offre}`; titre = "Plus que quelques jours"; texte = `Votre accès à ${S.offre} se termine le ${jour(fin)}. Pour continuer, reprenez une année pour ${S.prix}, payée une seule fois.`; bouton = "Reprendre 1 an"; }
      else if (reste > 3 * 864e5 && reste <= 15 * 864e5 && !a.rappel_15) { champ = "rappel_15"; sujet = `Votre année ${S.nom} se termine le ${jour(fin)}`; titre = "Votre année se termine bientôt"; texte = `Votre accès à ${S.offre} se termine le ${jour(fin)}. Si vous voulez continuer, vous pouvez reprendre une année pour ${S.prix}, payée une seule fois.`; bouton = "Reprendre 1 an"; }
      if (!champ) continue;
      const ok = await mail(c, S.nom, a.email, sujet, gabarit(S, titre, texte, bouton), `${texte}\n\n${bouton} : ${S.lien}\n\nPas d'abonnement : rien n'est prélevé sans votre accord.`);
      if (ok) { await sb.from("achats_annuels").update({ [champ]: new Date().toISOString() }).eq("id", a.id); envoyes.push(`${a.site} ${a.email} ${champ}`); }
    }
    return J({ ok: true, envoyes });
  }
  return J({ ok: false }, 403);
});
