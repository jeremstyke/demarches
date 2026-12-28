import { createClient } from "npm:@supabase/supabase-js@2";
// PDF Démarches : Pack dossier (gratuit depuis le 29 nov 2026) et IA (Courrier IA, Comprendre un courrier) : gratuite au quotidien depuis le 30 nov 2026 (2 rédactions par appareil et par jour), illimitée avec le compte. Les anciens achats Gumroad restent honorés.
// Le ping Gumroad arrive par gumroad-ping (relais unique du compte) avec la clé dm_ping_key (tm_cfg).
// Le site envoie un jeton aléatoire dans l'adresse Gumroad (?dm=<jeton>) puis demande ici si ce jeton est payé.
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "content-type", "Content-Type": "application/json" };
const J = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
const DUREE = 24 * 3600e3; // le pack reste ouvert 24 h sur l'appareil qui a payé
const TOK = /^[A-Za-z0-9]{20,64}$/;
const MAX_IA = 3; // 29 nov 2026 : 1,99 € TTC la lettre, jusqu'à 3 versions (avant : 5 rédactions)
// 30 nov 2026 (Jeremy, option A) : l'IA est gratuite au quotidien. Chaque appareil a 2 rédactions offertes par jour
// (lettres et explications de courrier confondues), avec un plafond global pour borner la dépense IA. Le compte reste illimité.
const GRATUIT_TOKEN_JOUR = 2, GRATUIT_IP_JOUR = 4, GRATUIT_JOUR = 40;
const jour0 = () => new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").toISOString();
async function gratuitReste(t: string) {
  const [{ count: nt }, { count: ng }] = await Promise.all([
    sb.from("dm_ia_free").select("id", { count: "exact", head: true }).eq("token", t).gte("at", jour0()),
    sb.from("dm_ia_free").select("id", { count: "exact", head: true }).gte("at", jour0())]);
  if ((ng || 0) >= GRATUIT_JOUR) return { reste: 0, plein: true };
  return { reste: Math.max(0, GRATUIT_TOKEN_JOUR - (nt || 0)), plein: false };
}
async function alerte(sujet: string, lignes: string[]) {
  try {
    const { data } = await sb.from("tm_cfg").select("v").eq("k", "resend_qoaq").maybeSingle();
    if (!data?.v) return;
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${data.v}`, "Content-Type": "application/json" }, body: JSON.stringify({
      from: "Alertes Jérémy <alertes@qui-offre-a-qui.fr>", to: ["juryjeremy@gmail.com"], subject: sujet, text: lignes.join("\n") }) });
  } catch { /* rien */ }
}
// Newsletter (28 nov 2026) : double opt-in, désinscription en un clic. Envoi des numéros seulement quand Jeremy le demande.
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const SITE = "https://jeremstyke.github.io/jdjweb/pdfdemarches";
async function sha(x: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)); return [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, "0")).join(""); }
function cle() { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, "0")).join(""); }
async function envoyer(to: string, sujet: string, html: string, text: string) {
  const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["resend_cvlibre", "resend_qoaq"]);
  const cles: Record<string, string> = {}; (data || []).forEach((r) => { cles[r.k] = r.v; });
  const essais: [string, string][] = [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]];
  for (const [k, from] of essais) {
    if (!cles[k]) continue;
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${cles[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: sujet, html, text }) });
      if (r.ok) return true;
      console.log("resend", from, (await r.text()).slice(0, 200));
    } catch (e) { console.log("resend", String(e).slice(0, 200)); }
  }
  return false;
}
// 29 nov 2026 : abonnés du Compte PDF Démarches (Gumroad gnfvub). Leur jeton IA (ia_tok) donne l'IA sans payer, avec un garde-fou mensuel.
const IA_ABO_MAX = 200;
async function abonneParJeton(t: string) {
  const { data } = await sb.from("dm_comptes").select("email,abo_jusqu,ia_mois,ia_n").eq("ia_tok", t).maybeSingle();
  if (!data || !data.abo_jusqu || new Date(data.abo_jusqu).getTime() < Date.now()) return null;
  const mois = new Date().toISOString().slice(0, 7);
  return { email: data.email, n: data.ia_mois === mois ? data.ia_n || 0 : 0, mois };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  const u = new URL(req.url);
  const pk = u.searchParams.get("gumroad");
  if (pk && req.method === "POST") {
    const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dm_ping_key").maybeSingle();
    if (!kc?.v || pk !== kc.v) return J({ ok: false }, 403);
    const f = new URLSearchParams(await req.text());
    const perm = `${f.get("product_permalink") || ""} ${f.get("permalink") || ""} ${f.get("product_name") || ""}`;
    if (/gnfvub|Compte PDF D/i.test(perm)) {
      const compte = String(f.get("url_params[compte]") || "").toLowerCase().trim().slice(0, 254), mailA = String(f.get("email") || "").toLowerCase().trim().slice(0, 254);
      let cible = "";
      for (const e of [compte, mailA]) { if (!e || cible) continue; const { data } = await sb.from("dm_comptes").select("email").eq("email", e).maybeSingle(); if (data) cible = data.email; }
      const res = String(f.get("resource_name") || "sale"), sub = String(f.get("subscription_id") || "").slice(0, 80);
      if (!cible) { await alerte("⚠️ Abonnement PDF Démarches sans compte", [`E-mail : ${mailA}`, `Compte indiqué : ${compte || "aucun"}`, `Type : ${res}`, "Demande à Claude de relier cet abonnement à un compte."]); return J({ ok: true, sans_compte: true }); }
      const fin = (f.get("refunded") === "true" || f.get("disputed") === "true" || res === "subscription_ended") ? new Date() : res === "cancellation" ? null
        : f.get("free_trial_ends_at") ? new Date(new Date(String(f.get("free_trial_ends_at"))).getTime() + 864e5) : new Date(Date.now() + 32 * 864e5);
      const maj: Record<string, unknown> = { ...(sub ? { abo_sub_id: sub } : {}), ...(res === "sale" ? { abo_sale: String(f.get("sale_id") || "").slice(0, 80) } : {}) };
      if (fin) maj.abo_jusqu = fin.toISOString();
      await sb.from("dm_comptes").update(maj).eq("email", cible);
      await alerte(res === "cancellation" ? "Compte PDF Démarches : résiliation (accès jusqu'à la fin de la période)" : res === "subscription_ended" ? "Compte PDF Démarches : abonnement terminé" : f.get("free_trial_ends_at") ? "Compte PDF Démarches : essai gratuit commencé 🎉" : "Compte PDF Démarches : abonnement payé 💶", [`Compte : ${cible}`, `Prix : ${(Number(f.get("price") || 0) / 100).toFixed(2)} ${f.get("currency") || ""}`]);
      return J({ ok: true });
    }
    const estIA = /snwwwm|zgaamy|Courrier r.dig. par l|Comprendre un courrier/i.test(perm); // zgaamy : Comprendre un courrier reçu (29 nov 2026), même fonctionnement
    if (!estIA && !/tenqbu|Pack dossier PDF D/i.test(perm)) return J({ ok: true, skip: true });
    const produit = estIA ? "courrier" : "pack";
    const body: Record<string, string> = {}; f.forEach((v, k) => { body[k] = v; });
    const token = String(f.get("url_params[dm]") || "");
    const pack = String(f.get("url_params[pack]") || "").replace(/[^a-z-]/g, "").slice(0, 30);
    const mail = String(f.get("email") || "").toLowerCase().trim().slice(0, 254);
    const sale = String(f.get("sale_id") || "").slice(0, 80);
    const rembourse = f.get("refunded") === "true" || f.get("disputed") === "true" || f.get("chargebacked") === "true";
    if (!TOK.test(token)) {
      await alerte("⚠️ Pack dossier PDF Démarches : paiement sans jeton", [`E-mail : ${mail}`, `Vente : ${sale}`, "Le client n'a pas pu être débloqué automatiquement. Demande à Claude de l'aider."]);
      return J({ ok: false });
    }
    // 29 nov 2026 : un nouvel achat sur le même appareil (même jeton) repart à 0 version et 24 h ; avant, il était ignoré.
    const { data: avant } = await sb.from("dm_packs").select("rembourse,sale_id").eq("token", token).maybeSingle();
    const nouvelle = !avant || (sale && avant.sale_id !== sale);
    if (avant && !nouvelle && avant.rembourse === rembourse) return J({ ok: true, deja: true });
    if (avant && nouvelle && rembourse) return J({ ok: true, ancien: true }); // remboursement d'une vente plus ancienne : ne touche pas à l'achat en cours
    await sb.from("dm_packs").upsert({ token, produit, pack, sale_id: sale, email: mail, prix: `${f.get("price") || ""} ${f.get("currency") || ""}`, rembourse, body, ...(nouvelle ? { usages: 0, paid_at: new Date().toISOString() } : {}) }, { onConflict: "token" });
    await alerte((estIA ? "Courrier IA" : "Pack dossier") + (rembourse ? " PDF Démarches : remboursement ↩️" : " PDF Démarches vendu 💶"), [`Pack : ${pack || "?"}`, `E-mail : ${mail}`, `Prix : ${(Number(f.get("price") || 0) / 100).toFixed(2)} ${f.get("currency") || ""}`, "Déblocage automatique, rien à faire."]);
    return J({ ok: true });
  }
  if (req.method === "GET") {
    const t = u.searchParams.get("t") || "";
    if (!TOK.test(t)) return J({ paye: false }, 400);
    const produit = u.searchParams.get("p") === "courrier" ? "courrier" : "pack";
    if (produit === "courrier") { const ab = await abonneParJeton(t); if (ab) return J({ paye: true, gratuit: false, abonne: true, reste: Math.max(0, IA_ABO_MAX - ab.n) }); }
    const g = produit === "courrier" ? await gratuitReste(t) : undefined;
    const gratuit = g ? g.reste > 0 : undefined;
    const { data } = await sb.from("dm_packs").select("paid_at,rembourse,usages").eq("token", t).eq("produit", produit).order("paid_at", { ascending: false }).limit(1).maybeSingle();
    if (!data || data.rembourse) return J({ paye: false, gratuit, gratuit_reste: g?.reste, plein: g?.plein });
    const fin = new Date(data.paid_at).getTime() + DUREE;
    return J({ paye: fin > Date.now() && (data.usages || 0) < MAX_IA, gratuit, gratuit_reste: g?.reste, plein: g?.plein, jusqu: new Date(fin).toISOString(), reste: produit === "courrier" ? Math.max(0, MAX_IA - (data.usages || 0)) : undefined });
  }
  if (req.method === "POST") {
    let b: any; try { b = await req.json(); } catch { return J({ ok: false }, 400); }
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
    // Appel interne du serveur IA (cvlibre-ai) : vérifie et compte une rédaction (abonné, ancien achat ou rédaction offerte).
    if (b.action === "ia_use") {
      const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dm_ia_key").maybeSingle();
      if (!kc?.v || b.k !== kc.v) return J({ ok: false }, 403);
      const t = String(b.t || "");
      const modele = String(b.modele || "").slice(0, 80), longueur = Number(b.longueur || 0) || 0;
      const log = (mode: string, ok: boolean, raison = "") => sb.from("dm_ia_log").insert({ mode, modele, ok, raison, longueur });
      if (!TOK.test(t)) { await log("?", false, "jeton"); return J({ ok: false, raison: "jeton" }); }
      const ab = await abonneParJeton(t);
      if (ab) {
        if (ab.n >= IA_ABO_MAX) { await log("abonne", false, "epuise"); return J({ ok: false, raison: "epuise" }); }
        await sb.from("dm_comptes").update({ ia_mois: ab.mois, ia_n: ab.n + 1 }).eq("email", ab.email);
        await log("abonne", true);
        return J({ ok: true, reste: IA_ABO_MAX - ab.n - 1, abonne: true });
      }
      const { data } = await sb.from("dm_packs").select("token,paid_at,rembourse,usages").eq("token", t).eq("produit", "courrier").maybeSingle();
      // Achat encore valable (anciens achats Gumroad) : on l'utilise d'abord.
      if (data && !data.rembourse && new Date(data.paid_at).getTime() + DUREE > Date.now() && (data.usages || 0) < MAX_IA) {
        await sb.from("dm_packs").update({ usages: (data.usages || 0) + 1 }).eq("token", t);
        await log("payant", true);
        return J({ ok: true, reste: MAX_IA - (data.usages || 0) - 1 });
      }
      // Sinon, rédaction offerte (2 par appareil et par jour, 4 par adresse IP, 40 pour tout le site).
      const g = await gratuitReste(t);
      if (g.plein) { await log("gratuit", false, "plein"); return J({ ok: false, raison: "plein" }); }
      if (g.reste <= 0) { await log("gratuit", false, "deja_utilise"); return J({ ok: false, raison: "gratuit_fini" }); }
      const ipv = String(b.ip || "?"), ipH = await sha("dmia|" + ipv);
      if (ipv !== "?") {
        const { count: nip } = await sb.from("dm_ia_free").select("id", { count: "exact", head: true }).eq("ip_hash", ipH).gte("at", jour0());
        if ((nip || 0) >= GRATUIT_IP_JOUR) { await log("gratuit", false, "ip"); return J({ ok: false, raison: "gratuit_fini" }); }
      }
      await sb.from("dm_ia_free").insert({ token: t, ip_hash: ipH });
      await log("gratuit", true);
      return J({ ok: true, gratuit: true, reste: g.reste - 1 });
    }
    // 29 nov 2026 : si l'IA échoue (erreur ou réponse illisible), la version n'est pas décomptée.
    if (b.action === "ia_rendre") {
      const { data: kc } = await sb.from("tm_cfg").select("v").eq("k", "dm_ia_key").maybeSingle();
      if (!kc?.v || b.k !== kc.v) return J({ ok: false }, 403);
      const t = String(b.t || "");
      if (!TOK.test(t)) return J({ ok: false });
      const ab = await abonneParJeton(t);
      if (ab) { await sb.from("dm_comptes").update({ ia_mois: ab.mois, ia_n: Math.max(0, ab.n - 1) }).eq("email", ab.email); return J({ ok: true, reste: IA_ABO_MAX - Math.max(0, ab.n - 1) }); }
      const { data } = await sb.from("dm_packs").select("usages,paid_at").eq("token", t).eq("produit", "courrier").maybeSingle();
      if (!data || new Date(data.paid_at).getTime() + DUREE < Date.now()) {
        // Rédaction offerte ratée : on la rend (on retire la dernière du jour pour cet appareil).
        const { data: f } = await sb.from("dm_ia_free").select("id").eq("token", t).gte("at", jour0()).order("at", { ascending: false }).limit(1).maybeSingle();
        if (f) await sb.from("dm_ia_free").delete().eq("id", f.id);
        await sb.from("dm_ia_log").insert({ mode: "gratuit", modele: "", ok: false, raison: "rendu_" + String(b.raison || "").slice(0, 20), longueur: 0 });
        return J({ ok: true, gratuit: true });
      }
      const u = Math.max(0, (data.usages || 0) - 1);
      await sb.from("dm_packs").update({ usages: u }).eq("token", t);
      await sb.from("dm_ia_log").insert({ mode: "payant", modele: "", ok: false, raison: "rendu_" + String(b.raison || "").slice(0, 20), longueur: 0 });
      return J({ ok: true, reste: MAX_IA - u });
    }
    // 29 nov 2026 : aperçu de la dernière lettre, envoyé uniquement à Jeremy (adresse fixe, 1 envoi toutes les 10 minutes au plus).
    if (b.action === "nl_apercu") {
      const { data: l } = await sb.from("dm_lettres").select("id,sujet,html,texte,apercu_at").order("id", { ascending: false }).limit(1).maybeSingle();
      if (!l) return J({ ok: false, raison: "aucune" });
      if (l.apercu_at && Date.now() - new Date(l.apercu_at).getTime() < 600e3) return J({ ok: false, raison: "deja" }, 429);
      const moi = "juryjeremy@gmail.com";
      const { data: ab } = await sb.from("dm_abonnes").select("jeton").eq("email", moi).maybeSingle();
      const stop = ab?.jeton ? `${SITE}/newsletter/?stop=${ab.jeton}` : `${SITE}/newsletter/`;
      const ok = await envoyer(moi, l.sujet, String(l.html).split("{{STOP}}").join(stop), String(l.texte).split("{{STOP}}").join(stop));
      if (ok) await sb.from("dm_lettres").update({ apercu_at: new Date().toISOString() }).eq("id", l.id);
      return J({ ok, id: l.id });
    }
    if (b.action === "nl_inscrire") {
      const em = String(b.email || "").trim().toLowerCase().slice(0, 254);
      if (!EMAIL.test(em)) return J({ ok: false, raison: "email" }, 400);
      const { data: deja } = await sb.from("dm_abonnes").select("confirme,actif,jeton").eq("email", em).maybeSingle();
      if (deja?.confirme && deja.actif) return J({ ok: true, deja: true });
      const ipH = await sha("dm|" + ip), eh = await sha("dmnl|" + em), dep = new Date(Date.now() - 3600e3).toISOString();
      const { count: ni } = await sb.from("dm_envois").select("id", { count: "exact", head: true }).eq("ip_hash", ipH).gte("at", dep);
      const { count: ne } = await sb.from("dm_envois").select("id", { count: "exact", head: true }).eq("email_hash", eh).gte("at", dep);
      if ((ni || 0) >= 6 || (ne || 0) >= 2) return J({ ok: false, raison: "limite" }, 429);
      await sb.from("dm_envois").insert({ email_hash: eh, ip_hash: ipH });
      const j = deja?.jeton || cle() + cle();
      await sb.from("dm_abonnes").upsert({ email: em, jeton: j, actif: true, source: String(b.src || "site").slice(0, 60) }, { onConflict: "email" });
      const lien = `${SITE}/newsletter/?c=${j}`;
      const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#F3EBDD"><div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;background:#fff;color:#172033;padding:28px 24px"><p style="margin:0 0 18px;font-size:20px;font-weight:bold">PDF Démarches</p><h1 style="font-size:22px;margin:0 0 12px">Confirmez votre inscription</h1><p style="font-size:15px;line-height:1.5;margin:0 0 18px">Un clic pour recevoir La lettre des démarches : aides, droits, nouveautés des administrations et astuces pour vos dossiers, expliqués simplement. 2 e-mails par mois au maximum.</p><p style="margin:0 0 18px"><a href="${lien}" style="display:inline-block;background:#17784A;color:#fff;text-decoration:none;font-weight:bold;padding:13px 20px;border-radius:10px">Oui, je confirme</a></p><p style="font-size:12px;color:#5b6475;margin:0">Vous n'avez rien demandé ? Ignorez ce message : sans clic, vous ne recevrez rien.</p></div></body></html>`;
      const ok = await envoyer(em, "Confirmez votre inscription à La lettre des démarches", html, `Confirmez votre inscription à La lettre des démarches : ${lien}\n\nVous n'avez rien demandé ? Ignorez ce message.`);
      return J({ ok });
    }
    if (b.action === "nl_confirmer" || b.action === "nl_stop") {
      const j = String(b.j || "");
      if (!/^[a-f0-9]{48}$/.test(j)) return J({ ok: false, raison: "lien" }, 400);
      const maj = b.action === "nl_confirmer" ? { confirme: true, actif: true, confirme_at: new Date().toISOString() } : { actif: false };
      const { data } = await sb.from("dm_abonnes").update(maj).eq("jeton", j).select("email");
      if (b.action === "nl_confirmer" && data && data.length) await alerte("📬 PDF Démarches : nouvel abonné à la newsletter", [`Source : ${String(b.src || "")}`]);
      return J({ ok: !!(data && data.length) });
    }
  }
  return J({ ok: false }, 405);
});
