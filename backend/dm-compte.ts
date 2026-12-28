// 28 déc 2026 : le site vit sur jeremstyke.github.io/jdjweb/pdfdemarches/ (JDJWeb).
// PDF Démarches : compte payant (29 nov 2026, décision de Jeremy). Connexion par code à 6 chiffres envoyé par e-mail (Resend).
// Abonnement Gumroad « Compte PDF Démarches » (gnfvub), 4,99 € TTC par mois, 7 jours d'essai : IA sans limite et pas de pub.
// Les lettres et explications gardées sont chiffrées SUR L'APPAREIL avec la clé secrète de la personne : ici on ne stocke que du texte chiffré.
// Clé perdue = historique perdu (choix de Jeremy). Suppression du compte par la personne elle-même (RGPD).
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "x";
const ORIGINS = ["https://jeremstyke.github.io", "https://pdfdemarches.fr", "https://www.pdfdemarches.fr", "http://localhost:8765"];
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const GR_ABO = "https://jeremstyke.gumroad.com/l/gnfvub";
const IA_MOIS_MAX = 200; // garde-fou contre les abus, invisible pour un usage normal
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
const b64u = (x: string) => btoa(unescape(encodeURIComponent(x))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const deb64u = (x: string) => { try { return decodeURIComponent(escape(atob(x.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return ""; } };
async function jeton(email: string) { const exp = Math.floor(Date.now() / 1000) + 180 * 86400; return `${b64u(email)}.${exp}.${(await sha(`dmc|${email}|${exp}|${SECRET}`)).slice(0, 32)}`; }
async function lireJeton(t: string) {
  const m = /^([A-Za-z0-9_-]{4,400})\.(\d{9,11})\.([a-f0-9]{32})$/.exec(String(t || ""));
  if (!m || +m[2] < Date.now() / 1000) return null;
  const e = deb64u(m[1]).toLowerCase();
  if (!EMAIL.test(e) || (await sha(`dmc|${e}|${m[2]}|${SECRET}`)).slice(0, 32) !== m[3]) return null;
  return e;
}
function alnum(n: number) { const A = "abcdefghijkmnopqrstuvwxyz23456789", a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => A[x % A.length]).join(""); }
async function envoyer(to: string, sujet: string, html: string, text: string) {
  const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["resend_cvlibre", "resend_qoaq"]);
  const cles: Record<string, string> = {}; (data || []).forEach((r) => { cles[r.k] = r.v; });
  for (const [k, from] of [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]]) {
    if (!cles[k]) continue;
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${cles[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: sujet, html, text }) });
      if (r.ok) return true;
      console.log("resend", from, (await r.text()).slice(0, 200));
    } catch (e) { console.log("resend", String(e).slice(0, 200)); }
  }
  return false;
}
async function lettre(email: string, oui: boolean) {
  const { data: d } = await sb.from("dm_abonnes").select("jeton").eq("email", email).maybeSingle();
  if (!d && !oui) return;
  const hex = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, "0")).join(""); };
  await sb.from("dm_abonnes").upsert({ email, jeton: d?.jeton || hex(), actif: oui, source: "compte", ...(oui ? { confirme: true, confirme_at: new Date().toISOString() } : {}) }, { onConflict: "email" });
}
const BUCKET = "dm-fichiers";
// 1 dec 2026 (Jeremy) : sauvegarde des documents pour tous les comptes. Gratuit : 10 Mo (25 Mo avant le 2 dec 2026) ; abonnés : 500 Mo.
// 10 déc 2026 (Jeremy) : plus de compte payant, 100 Mo pour tous.
const QUOTA_GRATUIT = 100 * 1048576, QUOTA_ABONNE = 500 * 1048576;
async function utilise(email: string) { const { data } = await sb.from("dm_fichiers").select("taille").eq("email", email); return (data || []).reduce((a, r) => a + (Number(r.taille) || 0), 0); }
async function chemin(email: string, id: string) { return `${(await sha("f|" + email)).slice(0, 32)}/${id}`; }
async function viderFichiers(email: string) {
  const { data } = await sb.from("dm_fichiers").select("id").eq("email", email);
  const ch = await Promise.all((data || []).map((r) => chemin(email, r.id)));
  for (let i = 0; i < ch.length; i += 100) await sb.storage.from(BUCKET).remove(ch.slice(i, i + 100));
  await sb.from("dm_fichiers").delete().eq("email", email);
}
async function etat(email: string) {
  const { data: c } = await sb.from("dm_comptes").select("email,created_at,sel,verif,abo_jusqu,abo_sub_id,ia_tok").eq("email", email).maybeSingle();
  if (!c) return null;
  const { count } = await sb.from("dm_coffre").select("id", { count: "exact", head: true }).eq("email", email);
  const { data: nl } = await sb.from("dm_abonnes").select("actif,confirme").eq("email", email).maybeSingle();
  const abonne = !!(c.abo_jusqu && new Date(c.abo_jusqu).getTime() > Date.now());
  return { email, abonne, jusqu: c.abo_jusqu, gerer: c.abo_sub_id ? `https://app.gumroad.com/subscriptions/${c.abo_sub_id}/manage` : "https://app.gumroad.com/library",
    sabonner: `${GR_ABO}${Date.now() < Date.parse("2027-01-01T00:00:00+01:00") ? "/LANCEMENT" : ""}?wanted=true&compte=${encodeURIComponent(email)}`, sel: c.sel, verif: c.verif, ia_tok: abonne ? c.ia_tok : null, nb: count || 0, lettre: !!(nl?.actif && nl?.confirme), utilise: await utilise(email), quota: abonne ? QUOTA_ABONNE : QUOTA_GRATUIT };
}
Deno.serve(async (req: Request) => {
  const o = req.headers.get("origin") || "";
  const H = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "POST,OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
  const J = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { ...H, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return J({ ok: false }, 405);
  let b: any; try { b = await req.json(); } catch { return J({ ok: false, raison: "format" }, 400); }
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";

  if (b.action === "code") {
    const em = String(b.email || "").trim().toLowerCase().slice(0, 254);
    if (!EMAIL.test(em)) return J({ ok: false, raison: "email" }, 400);
    const ipH = await sha("dmc|" + ip), eh = await sha("dmce|" + em), dep = new Date(Date.now() - 3600e3).toISOString();
    const { count: ni } = await sb.from("dm_envois").select("id", { count: "exact", head: true }).eq("ip_hash", ipH).gte("at", dep);
    const { count: ne } = await sb.from("dm_envois").select("id", { count: "exact", head: true }).eq("email_hash", eh).gte("at", dep);
    if ((ni || 0) >= 8 || (ne || 0) >= 4) return J({ ok: false, raison: "limite" }, 429);
    await sb.from("dm_envois").insert({ email_hash: eh, ip_hash: ipH });
    const a = new Uint32Array(1); crypto.getRandomValues(a); const code = String(a[0] % 1e6).padStart(6, "0");
    await sb.from("dm_codes").upsert({ email: em, code_hash: await sha(`dmk|${em}|${code}|${SECRET}`), expire: new Date(Date.now() + 15 * 60e3).toISOString(), essais: 0 }, { onConflict: "email" });
    // 29 nov 2026 (Jeremy) : mail du code repensé (en-tête, code bien lisible, conseil de sécurité).
    // 1 dec 2026 (Jeremy) : code d'un seul bloc (facile à copier) et bouton qui connecte directement (code dans la partie # du lien, jamais envoyée au serveur du site).
    const lienCode = `https://jeremstyke.github.io/jdjweb/pdfdemarches/compte/#e=${encodeURIComponent(em)}&c=${code}`;
    const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Votre code PDF Démarches</title></head><body style="margin:0;padding:0;background:#EEF1F4;-webkit-text-size-adjust:100%"><div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#EEF1F4">Votre code : ${code}. Il est valable 15 minutes.</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF1F4"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#172033"><tr><td style="background:#172033;padding:18px 24px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="vertical-align:middle;padding-right:12px"><img src="https://jeremstyke.github.io/jdjweb/pdfdemarches/assets/icon-192.png" width="40" height="40" alt="" style="display:block;border:0;border-radius:10px"></td><td style="vertical-align:middle"><div style="font-size:19px;font-weight:bold;color:#ffffff">PDF Démarches</div><div style="font-size:13px;color:#D7DEE9">Outils gratuits pour vos dossiers</div></td></tr></table></td></tr><tr><td style="padding:30px 28px 8px"><p style="margin:0 0 6px;font-size:22px;font-weight:bold;line-height:1.3">Votre code de connexion</p><p style="margin:0 0 22px;font-size:15px;line-height:1.5;color:#5b6475">Saisissez ce code sur PDF Démarches pour vous connecter à votre compte.</p></td></tr><tr><td align="center" style="padding:0 28px"><div style="background:#FBF3DF;border:2px solid #E8C77A;border-radius:14px;padding:18px 10px;font-size:38px;font-weight:bold;letter-spacing:6px;color:#172033;font-family:'Courier New',Courier,monospace;-webkit-user-select:all;user-select:all">${code}</div><p style="margin:12px 0 0;font-size:14px;color:#5b6475">Valable 15 minutes. Appuyez longuement sur le code pour le copier.</p></td></tr><tr><td align="center" style="padding:20px 28px 0"><a href="${lienCode}" style="display:inline-block;background:#17784A;color:#ffffff;font-size:17px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:12px">Me connecter sans copier le code</a></td></tr><tr><td style="padding:26px 28px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#E3F3E9;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.5;color:#17633C">🔒 <b>Ne communiquez ce code à personne.</b> PDF Démarches ne vous le demandera jamais par téléphone, SMS ou message.</td></tr></table></td></tr><tr><td style="padding:16px 28px 28px;font-size:14px;line-height:1.5;color:#5b6475">Vous n'avez rien demandé ? Ignorez simplement ce message : sans ce code, personne ne peut se connecter à votre compte.</td></tr><tr><td style="border-top:1px solid #EEF1F4;padding:16px 28px 22px;font-size:12px;line-height:1.5;color:#8a93a3"><a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/" style="color:#17784A;font-weight:bold;text-decoration:none">PDF Démarches</a> · site indépendant, non affilié aux administrations.<br>Une question ? Répondez simplement à ce message.</td></tr></table></td></tr></table></body></html>`;
    const ok = await envoyer(em, `${code} : votre code PDF Démarches`, html, `Votre code de connexion PDF Démarches : ${code}\n\nOu connectez-vous directement : ${lienCode}\n\nIl est valable 15 minutes. Vous n'avez rien demandé ? Ignorez ce message.`);
    return J({ ok });
  }
  if (b.action === "verifier") {
    const em = String(b.email || "").trim().toLowerCase().slice(0, 254), code = String(b.code || "").replace(/\D/g, "");
    if (!EMAIL.test(em) || code.length !== 6) return J({ ok: false, raison: "code" }, 400);
    const { data: c } = await sb.from("dm_codes").select("code_hash,expire,essais").eq("email", em).maybeSingle();
    if (!c || new Date(c.expire).getTime() < Date.now()) return J({ ok: false, raison: "expire" }, 400);
    if (c.essais >= 5) return J({ ok: false, raison: "essais" }, 429);
    if ((await sha(`dmk|${em}|${code}|${SECRET}`)) !== c.code_hash) { await sb.from("dm_codes").update({ essais: c.essais + 1 }).eq("email", em); return J({ ok: false, raison: "code" }, 400); }
    await sb.from("dm_codes").delete().eq("email", em);
    const { data: deja } = await sb.from("dm_comptes").select("email,ia_tok").eq("email", em).maybeSingle();
    if (!deja) {
      await sb.from("dm_comptes").insert({ email: em, ia_tok: alnum(32), last_login: new Date().toISOString() });
      // Case cochée à la création du compte : l'adresse est déjà vérifiée par le code, l'inscription à la lettre est confirmée directement.
      if (b.newsletter === true) await lettre(em, true);
    } else await sb.from("dm_comptes").update({ last_login: new Date().toISOString(), ...(deja.ia_tok ? {} : { ia_tok: alnum(32) }) }).eq("email", em);
    return J({ ok: true, s: await jeton(em), compte: await etat(em), nouveau: !deja });
  }
  const em = await lireJeton(b.s);
  if (!em) return J({ ok: false, raison: "session" }, 401);
  if (b.action === "moi") return J({ ok: true, compte: await etat(em) });
  if (b.action === "cle") {
    // Première clé, ou nouvelle clé après réinitialisation (l'ancien historique est alors effacé).
    const sel = String(b.sel || ""), v = b.verif;
    if (!/^[A-Za-z0-9+/=]{16,64}$/.test(sel) || !v || typeof v.iv !== "string" || typeof v.ct !== "string" || v.ct.length > 400) return J({ ok: false, raison: "format" }, 400);
    const { data: c } = await sb.from("dm_comptes").select("verif").eq("email", em).maybeSingle();
    if (c?.verif && !b.remplacer) return J({ ok: false, raison: "deja" }, 409);
    if (b.remplacer) { await sb.from("dm_coffre").delete().eq("email", em); await viderFichiers(em); }
    await sb.from("dm_comptes").update({ sel, verif: { iv: v.iv.slice(0, 40), ct: v.ct } }).eq("email", em);
    return J({ ok: true, compte: await etat(em) });
  }
  if (b.action === "liste") {
    const { data } = await sb.from("dm_coffre").select("id,kind,data,created_at").eq("email", em).order("created_at", { ascending: false }).limit(300);
    return J({ ok: true, items: data || [] });
  }
  if (b.action === "garder") {
    const st = await etat(em);
    if (!st) return J({ ok: false }, 404);
    const d = b.data, kind = String(b.kind || "").replace(/[^a-z-]/g, "").slice(0, 20) || "lettre";
    if (!d || typeof d.iv !== "string" || typeof d.ct !== "string" || d.ct.length > 300000) return J({ ok: false, raison: "format" }, 400);
    if ((st.nb || 0) >= 1000) return J({ ok: false, raison: "plein" }, 400);
    const { data } = await sb.from("dm_coffre").insert({ email: em, kind, data: { iv: d.iv.slice(0, 40), ct: d.ct } }).select("id").single();
    return J({ ok: true, id: data?.id });
  }
  // 29 nov 2026 (Jeremy) : les fichiers de « Mes documents » aussi, sans limite totale. Chiffrés sur l'appareil, on ne stocke que du chiffré.
  if (b.action === "fichiers") {
    const { data } = await sb.from("dm_fichiers").select("id,meta,taille,created_at").eq("email", em).eq("pret", true).order("created_at", { ascending: false }).limit(2000);
    return J({ ok: true, items: data || [] });
  }
  if (b.action === "fichier_envoi") {
    const st = await etat(em);
    if (!st) return J({ ok: false }, 404);
    const m = b.meta, t = Number(b.taille) || 0;
    if (!m || typeof m.iv !== "string" || typeof m.ct !== "string" || m.ct.length > 4000 || t <= 0 || t > 52428800) return J({ ok: false, raison: "format" }, 400);
    if (st.utilise + t > st.quota) return J({ ok: false, raison: "plein", utilise: st.utilise, quota: st.quota, abonne: st.abonne }, 400);
    const { data: r } = await sb.from("dm_fichiers").insert({ email: em, meta: { iv: m.iv.slice(0, 40), ct: m.ct }, taille: t }).select("id").single();
    if (!r) return J({ ok: false }, 500);
    const { data: u, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(await chemin(em, r.id));
    if (error || !u) { await sb.from("dm_fichiers").delete().eq("id", r.id); return J({ ok: false, raison: "stockage" }, 500); }
    return J({ ok: true, id: r.id, url: u.signedUrl });
  }
  if (b.action === "fichier_pret") {
    const id = String(b.id || "");
    const { data: r } = await sb.from("dm_fichiers").select("id").eq("email", em).eq("id", id).maybeSingle();
    if (!r) return J({ ok: false }, 404);
    await sb.from("dm_fichiers").update({ pret: true }).eq("id", id);
    return J({ ok: true });
  }
  if (b.action === "fichier_meta") {
    // Changement de catégorie (ou de nom) : on remplace les infos chiffrées du fichier.
    const id = String(b.id || ""), m = b.meta;
    if (!m || typeof m.iv !== "string" || typeof m.ct !== "string" || m.ct.length > 4000) return J({ ok: false, raison: "format" }, 400);
    const { data: r } = await sb.from("dm_fichiers").select("id").eq("email", em).eq("id", id).maybeSingle();
    if (!r) return J({ ok: false }, 404);
    await sb.from("dm_fichiers").update({ meta: { iv: m.iv.slice(0, 40), ct: m.ct } }).eq("id", id);
    return J({ ok: true });
  }
  if (b.action === "fichier_lien") {
    const id = String(b.id || "");
    const { data: r } = await sb.from("dm_fichiers").select("id").eq("email", em).eq("id", id).maybeSingle();
    if (!r) return J({ ok: false }, 404);
    const { data: u } = await sb.storage.from(BUCKET).createSignedUrl(await chemin(em, id), 600);
    return u ? J({ ok: true, url: u.signedUrl }) : J({ ok: false }, 404);
  }
  if (b.action === "fichier_retirer") {
    const id = String(b.id || "");
    const { data: r } = await sb.from("dm_fichiers").select("id").eq("email", em).eq("id", id).maybeSingle();
    if (r) { await sb.storage.from(BUCKET).remove([await chemin(em, id)]); await sb.from("dm_fichiers").delete().eq("id", id); }
    return J({ ok: true });
  }
  if (b.action === "lettre") { await lettre(em, b.oui === true); return J({ ok: true, compte: await etat(em) }); }
  if (b.action === "retirer") { await sb.from("dm_coffre").delete().eq("email", em).eq("id", Number(b.id) || 0); return J({ ok: true }); }
  if (b.action === "supprimer_compte") {
    await viderFichiers(em);
    await sb.from("dm_coffre").delete().eq("email", em);
    await sb.from("dm_codes").delete().eq("email", em);
    await sb.from("dm_abonnes").delete().eq("email", em).eq("source", "compte");
    await sb.from("dm_comptes").delete().eq("email", em);
    return J({ ok: true });
  }
  return J({ ok: false }, 400);
});
