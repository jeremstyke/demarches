// PDF Démarches : « Envoyer un dossier par lien sécurisé » (30 nov 2026, décision de Jeremy).
// Le fichier est chiffré sur l'appareil de l'expéditeur (AES-GCM 256) ; la clé est dans la partie # du lien, jamais envoyée ici.
// On ne stocke que du chiffré. 50 Mo maximum (offre gratuite Supabase : 50 Mo par fichier), supprimé au bout de 7 jours, gratuit, sans compte.
// 3 déc 2026 (Jeremy) : l'expéditeur peut être prévenu par e-mail au premier téléchargement (adresse facultative, effacée avec l'envoi),
// et voir dans « Mes liens en cours » si son dossier a été téléchargé (action « etat », avec son jeton).
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://jeremstyke.github.io", "https://pdfdemarches.fr", "https://www.pdfdemarches.fr", "http://localhost:8765"];
const BUCKET = "dm-envois";
const MAX = 52428800; // 50 Mo, chiffré compris
const JOUR_NB = 10, JOUR_OCTETS = 300 * 1048576, TOTAL_MAX = 700 * 1048576, DL_MAX = 50;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
async function purger() {
  const { data } = await sb.from("dm_partages").select("id").lt("expire", new Date().toISOString()).limit(500);
  const ids = (data || []).map((r) => r.id);
  if (ids.length) { await sb.storage.from(BUCKET).remove(ids); await sb.from("dm_partages").delete().in("id", ids); }
  // envois jamais terminés (plus d'une heure)
  const { data: v } = await sb.from("dm_partages").select("id").eq("pret", false).lt("created_at", new Date(Date.now() - 3600e3).toISOString()).limit(500);
  const vi = (v || []).map((r) => r.id);
  if (vi.length) { await sb.storage.from(BUCKET).remove(vi); await sb.from("dm_partages").delete().in("id", vi); }
  return ids.length + vi.length;
}
const quand = (d: string | Date) => new Date(d).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).replace(":", " h ");
const jour = (d: string | Date) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" });
async function prevenir(to: string, depot: string, expire: string, en = false) {
  const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["resend_cvlibre", "resend_qoaq"]);
  const c: Record<string, string> = {}; (data || []).forEach((r) => { c[r.k] = r.v; });
  const lien = en ? "https://jeremstyke.github.io/jdjweb/pdfdemarches/en/send-documents/?src=notif" : "https://jeremstyke.github.io/jdjweb/pdfdemarches/envoyer-des-documents/?src=notif";
  const fmtEN = (d: string | Date) => new Date(d).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
  const texte = en ? `The file you sent with PDF Démarches on ${fmtEN(depot)} has just been <b>downloaded by its recipient</b>, ${fmtEN(new Date())}.<br><br>It stays available until ${new Date(expire).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Europe/Paris" })}, then it is deleted automatically. You can also delete it earlier from « My active links » on the device that sent it.` : `Le dossier que vous avez envoyé avec PDF Démarches le ${quand(depot)} vient d'être <b>téléchargé par son destinataire</b>, ${quand(new Date())}.<br><br>Il reste disponible jusqu'au ${jour(expire)}, puis il sera supprimé automatiquement. Vous pouvez aussi le supprimer avant, depuis « Mes liens en cours » sur l'appareil qui l'a envoyé.`;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#EEF1F4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF1F4"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#172033"><tr><td style="background:#172033;padding:18px 24px;font-size:19px;font-weight:bold;color:#ffffff">PDF Démarches</td></tr><tr><td style="padding:28px 28px 8px"><p style="margin:0 0 12px;font-size:21px;font-weight:bold;line-height:1.3">📥 ${en ? "Your file has been downloaded" : "Votre dossier a été téléchargé"}</p><p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#3d4555">${texte}</p><a href="${lien}" style="display:inline-block;background:#17784A;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:12px">${en ? "Send another file" : "Envoyer un autre dossier"}</a></td></tr><tr><td style="padding:18px 28px 24px;font-size:12px;line-height:1.5;color:#8a93a3">${en ? "You receive this message only once, because you asked to be notified when sending. Your address is deleted together with the file. The content is encrypted: PDF Démarches cannot read it." : "Vous recevez ce message une seule fois, parce que vous avez demandé à être prévenu lors de l'envoi. Votre adresse est effacée en même temps que le dossier. Le contenu du dossier est chiffré : PDF Démarches ne peut pas le lire."}</td></tr></table></td></tr></table></body></html>`;
  const text = texte.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "") + (en ? `\n\nSend another file: ${lien}` : `\n\nEnvoyer un autre dossier : ${lien}`);
  for (const [k, from] of [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]]) {
    if (!c[k]) continue;
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: en ? "📥 Your file has been downloaded" : "📥 Votre dossier a été téléchargé", html, text }) });
      if (r.ok) return true;
      console.log("resend", (await r.text()).slice(0, 200));
    } catch (e) { console.log("resend", String(e).slice(0, 200)); }
  }
  return false;
}
Deno.serve(async (req: Request) => {
  const o = req.headers.get("origin") || "";
  const H = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "POST,OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" };
  const J = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { ...H, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return J({ ok: false }, 405);
  let b: any; try { b = await req.json(); } catch { return J({ ok: false, raison: "format" }, 400); }
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  const id = String(b.id || "");
  const okId = /^[0-9a-f-]{36}$/.test(id);

  if (b.action === "purge") {
    const { data } = await sb.from("tm_cfg").select("v").eq("k", "dm_partage_purge").maybeSingle();
    if (!data?.v || b.cle !== data.v) return J({ ok: false }, 401);
    return J({ ok: true, supprimes: await purger() });
  }
  if (b.action === "creer") {
    const t = Number(b.taille) || 0, m = b.meta, sup = String(b.sup || "");
    if (t <= 0 || t > MAX) return J({ ok: false, raison: "taille" }, 400);
    if (!m || typeof m.iv !== "string" || typeof m.ct !== "string" || m.ct.length > 6000 || !/^[0-9a-f]{64}$/.test(sup)) return J({ ok: false, raison: "format" }, 400);
    const notif = String(b.notif || "").toLowerCase().trim();
    if (notif && !EMAIL.test(notif)) return J({ ok: false, raison: "email" }, 400);
    const ipH = await sha("dmp|" + ip), dep = new Date(Date.now() - 86400e3).toISOString();
    const { data: mes } = await sb.from("dm_partages").select("taille").eq("ip_hash", ipH).gte("created_at", dep);
    const n = (mes || []).length, oct = (mes || []).reduce((a, r) => a + Number(r.taille), 0);
    if (n >= JOUR_NB || oct + t > JOUR_OCTETS) return J({ ok: false, raison: "limite" }, 429);
    await purger();
    const { data: tot } = await sb.from("dm_partages").select("taille");
    if ((tot || []).reduce((a, r) => a + Number(r.taille), 0) + t > TOTAL_MAX) return J({ ok: false, raison: "plein" }, 503);
    const { data: r } = await sb.from("dm_partages").insert({ meta: { iv: m.iv.slice(0, 40), ct: m.ct, sup }, taille: t, ip_hash: ipH, notif: notif || null, lang: b.lang === "en" ? "en" : "fr" }).select("id,expire").single();
    if (!r) return J({ ok: false }, 500);
    const { data: u, error } = await sb.storage.from(BUCKET).createSignedUploadUrl(r.id);
    if (error || !u) { await sb.from("dm_partages").delete().eq("id", r.id); return J({ ok: false, raison: "stockage" }, 500); }
    return J({ ok: true, id: r.id, url: u.signedUrl, expire: r.expire });
  }
  if (b.action === "pret") {
    if (!okId) return J({ ok: false }, 400);
    const { data: r } = await sb.from("dm_partages").select("id").eq("id", id).maybeSingle();
    if (!r) return J({ ok: false }, 404);
    await sb.from("dm_partages").update({ pret: true }).eq("id", id);
    return J({ ok: true });
  }
  if (b.action === "lire" || b.action === "telecharger") {
    if (!okId) return J({ ok: false, raison: "introuvable" }, 404);
    const { data: r } = await sb.from("dm_partages").select("id,meta,taille,expire,pret,telechargements,notif,notif_at,premier_dl,created_at,lang").eq("id", id).maybeSingle();
    if (!r || !r.pret || new Date(r.expire).getTime() < Date.now()) return J({ ok: false, raison: "introuvable" }, 404);
    const meta = { iv: (r.meta as any).iv, ct: (r.meta as any).ct };
    if (b.action === "lire") return J({ ok: true, meta, taille: r.taille, expire: r.expire });
    if (r.telechargements >= DL_MAX) return J({ ok: false, raison: "trop" }, 429);
    const { data: u } = await sb.storage.from(BUCKET).createSignedUrl(id, 600);
    if (!u) return J({ ok: false, raison: "introuvable" }, 404);
    const maj: Record<string, unknown> = { telechargements: r.telechargements + 1 };
    if (!r.premier_dl) maj.premier_dl = new Date().toISOString();
    await sb.from("dm_partages").update(maj).eq("id", id);
    if (r.notif && !r.notif_at) {
      // On marque d'abord (un seul mail même si deux téléchargements arrivent en même temps), puis on envoie.
      const { data: pris } = await sb.from("dm_partages").update({ notif_at: new Date().toISOString() }).eq("id", id).is("notif_at", null).select("id");
      if (pris && pris.length) await prevenir(r.notif, r.created_at, r.expire, r.lang === "en");
    }
    return J({ ok: true, url: u.signedUrl });
  }
  if (b.action === "etat") {
    // L'expéditeur voit si son envoi a été téléchargé (jeton de suppression comme preuve).
    if (!okId || typeof b.jeton !== "string") return J({ ok: false }, 400);
    const { data: r } = await sb.from("dm_partages").select("meta,telechargements,premier_dl,expire,notif").eq("id", id).maybeSingle();
    if (!r) return J({ ok: true, existe: false });
    if ((r.meta as any).sup !== await sha("dmps|" + b.jeton)) return J({ ok: false }, 403);
    return J({ ok: true, existe: true, telechargements: r.telechargements, premier_dl: r.premier_dl, expire: r.expire, prevenu: !!r.notif });
  }
  if (b.action === "supprimer") {
    // L'expéditeur supprime son envoi avec son jeton de suppression (on ne garde que son empreinte).
    if (!okId || typeof b.jeton !== "string") return J({ ok: false }, 400);
    const { data: r } = await sb.from("dm_partages").select("id,meta").eq("id", id).maybeSingle();
    if (!r) return J({ ok: true });
    if ((r.meta as any).sup !== await sha("dmps|" + b.jeton)) return J({ ok: false }, 403);
    await sb.storage.from(BUCKET).remove([id]);
    await sb.from("dm_partages").delete().eq("id", id);
    return J({ ok: true });
  }
  return J({ ok: false }, 400);
});
