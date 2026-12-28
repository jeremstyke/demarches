// 3 dec 2026 (Jeremy) : rappels par e-mail des dates limites de « Mon dossier » (pdfdemarches.fr/mon-dossier/).
// Gratuit. Double confirmation : le premier rappel d'une adresse envoie un lien de confirmation.
// Chaque mail porte un lien « Ne plus recevoir » qui efface toutes les données de l'adresse.
// Une fois par jour (pg_cron, ?envoi=clé) : rappel 3 jours avant et la veille, puis purge des dates passées.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const FN = "https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-rappels";
const SITE = "https://jeremstyke.github.io/jdjweb/pdfdemarches/mon-dossier/", SITE_EN = "https://jeremstyke.github.io/jdjweb/pdfdemarches/en/my-file/";
// 3 déc 2026 : version anglaise (lang "en") : mails en anglais et liens vers /en/my-file/.
const ORIG = /^https:\/\/jeremstyke\.github\.io$|^https:\/\/(www\.)?pdfdemarches\.fr$|^http:\/\/localhost(:\d+)?$/;
function cors(req: Request) { const o = req.headers.get("origin") || ""; return { "Access-Control-Allow-Origin": ORIG.test(o) ? o : "https://jeremstyke.github.io", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Vary": "Origin" }; }
const J = (req: Request, x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: { "Content-Type": "application/json", ...cors(req) } });
const go = (q: string, en = false) => new Response(null, { status: 302, headers: { Location: (en ? SITE_EN : SITE) + "?rappels=" + q + "#suivi" } });
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const propre = (s: unknown, n: number) => String(s || "").replace(/https?:\/\/\S+|www\.\S+/gi, "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
function tok() { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, (x) => x.toString(16).padStart(2, "0")).join(""); }
async function hash(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dmr|" + s)); return Array.from(new Uint8Array(b).slice(0, 12), (x) => x.toString(16).padStart(2, "0")).join(""); }
async function cles() { const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["dm_rappels_key", "resend_cvlibre", "resend_qoaq"]); const c: Record<string, string> = {}; (data || []).forEach((r) => { c[r.k] = r.v; }); return c; }
async function mail(c: Record<string, string>, to: string, sujet: string, html: string, text: string, stop: string) {
  for (const [k, from] of [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]]) {
    if (!c[k]) continue;
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: sujet, html, text, headers: { "List-Unsubscribe": `<${stop}>` } }) });
      if (r.ok) return true;
      console.log("resend", (await r.text()).slice(0, 200));
    } catch (e) { console.log("resend", String(e).slice(0, 200)); }
  }
  return false;
}
const jour = (d: string, en = false) => new Date(d + "T12:00:00Z").toLocaleDateString(en ? "en-GB" : "fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
const auj = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const plus = (d: string, n: number) => { const t = new Date(d + "T12:00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function gabarit(titre: string, texte: string, bouton: string, lien: string, stop: string, en = false) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#EEF1F4"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#EEF1F4"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#172033"><tr><td style="background:#172033;padding:18px 24px;font-size:19px;font-weight:bold;color:#ffffff">PDF Démarches · ${en ? "My file" : "Mon dossier"}</td></tr><tr><td style="padding:28px 28px 8px"><p style="margin:0 0 12px;font-size:21px;font-weight:bold;line-height:1.3">${titre}</p><p style="margin:0 0 20px;font-size:15px;line-height:1.55;color:#3d4555">${texte}</p><a href="${lien}" style="display:inline-block;background:#1f4fd1;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:12px">${bouton}</a></td></tr><tr><td style="padding:18px 28px 24px;font-size:12px;line-height:1.5;color:#8a93a3">${en ? `You receive this message because this address asked for a reminder on PDF Démarches. <a href="${stop}" style="color:#8a93a3">Stop reminders</a> (also deletes your dates).` : `Vous recevez ce message parce que cette adresse a demandé un rappel sur PDF Démarches. <a href="${stop}" style="color:#8a93a3">Ne plus recevoir de rappels</a> (efface aussi vos dates).`}</td></tr></table></td></tr></table></body></html>`;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
  const u = new URL(req.url);
  if (req.method === "GET") {
    const ok = u.searchParams.get("ok") || "", stop = u.searchParams.get("stop") || "";
    if (/^[0-9a-f]{48}$/.test(ok)) {
      const { data } = await sb.from("dm_rappels").select("email,lang").eq("tok", ok).maybeSingle();
      if (!data) return go("introuvable");
      await sb.from("dm_rappels").update({ ok: true }).eq("email", data.email);
      return go("ok", data.lang === "en");
    }
    if (/^[0-9a-f]{48}$/.test(stop)) {
      const { data } = await sb.from("dm_rappels").select("email,lang").eq("tok", stop).maybeSingle();
      if (data) await sb.from("dm_rappels").delete().eq("email", data.email);
      return go("stop", data?.lang === "en");
    }
    return go("introuvable");
  }
  if (req.method !== "POST") return J(req, { ok: false }, 405);
  const c = await cles();
  if (c.dm_rappels_key && u.searchParams.get("envoi") === c.dm_rappels_key) {
    const a = auj(), envoyes: string[] = [];
    await sb.from("dm_rappels").delete().lt("dl", plus(a, -1));
    await sb.from("dm_rappels").delete().eq("ok", false).lt("created_at", new Date(Date.now() - 7 * 864e5).toISOString());
    const { data } = await sb.from("dm_rappels").select("*").eq("ok", true).gte("dl", a).lte("dl", plus(a, 3));
    for (const r of data || []) {
      const champ = r.dl <= plus(a, 1) ? (r.r1 ? "" : "r1") : (r.r3 ? "" : "r3");
      if (!champ) continue;
      const stop = `${FN}?stop=${r.tok}`;
      if (r.lang === "en") {
        const when = r.dl === a ? "today" : r.dl === plus(a, 1) ? "tomorrow" : "in 3 days";
        const t = `<b>${esc(r.titre)}</b>${r.org ? ` (${esc(r.org)})` : ""}: the deadline is ${when}, ${jour(r.dl, true)}.<br><br>Remember to send your reply or documents in time. Once done, set the procedure to « Sent » in My file.`;
        const ok = await mail(c, r.email, `Reminder: ${r.titre.slice(0, 60)}, deadline ${when}`, gabarit(`Deadline ${when}`, t, "Open My file", SITE_EN + "?src=rappel#suivi", stop, true), `${r.titre}: deadline ${when} (${jour(r.dl, true)}).\n\nMy file: ${SITE_EN}\n\nStop reminders: ${stop}`, stop);
        if (ok) { const maj: Record<string, string> = { [champ]: new Date().toISOString() }; if (champ === "r1") maj.r3 = r.r3 || new Date().toISOString(); await sb.from("dm_rappels").update(maj).eq("id", r.id); envoyes.push(`${r.id} ${champ} en`); }
        continue;
      }
      const quand = r.dl === a ? "aujourd'hui" : r.dl === plus(a, 1) ? "demain" : `le ${jour(r.dl)}`;
      const texte = `<b>${esc(r.titre)}</b>${r.org ? ` (${esc(r.org)})` : ""} : la date limite est ${quand === "aujourd'hui" || quand === "demain" ? quand + ", le " + jour(r.dl) : quand}.<br><br>Pensez à envoyer votre réponse ou vos pièces à temps. Une fois fait, passez la démarche en « Envoyé » dans Mon dossier.`;
      const sujet = `Rappel : ${r.titre.slice(0, 60)}, date limite ${quand === "aujourd'hui" || quand === "demain" ? quand : "dans 3 jours"}`;
      const ok = await mail(c, r.email, sujet, gabarit(`Date limite ${quand}`, texte, "Ouvrir Mon dossier", SITE + "?src=rappel#suivi", stop), `${r.titre} : date limite ${quand} (${jour(r.dl)}).\n\nMon dossier : ${SITE}\n\nNe plus recevoir de rappels : ${stop}`, stop);
      if (ok) {
        const maj: Record<string, string> = { [champ]: new Date().toISOString() };
        if (champ === "r1") maj.r3 = maj.r3 || r.r3 || new Date().toISOString();
        await sb.from("dm_rappels").update(maj).eq("id", r.id); envoyes.push(`${r.id} ${champ}`);
      }
    }
    return J(req, { ok: true, envoyes });
  }
  let b: Record<string, unknown> = {};
  try { b = await req.json(); } catch { return J(req, { ok: false, error: "json" }, 400); }
  // 3 déc 2026 (Jeremy) : bouton « Signaler le problème » quand l'IA ou un outil ne marche pas. Mail d'alerte à Jeremy.
  if (b.action === "signaler") {
    const ipS = await hash("sig|" + (req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?"));
    const depuis = new Date(Date.now() - 864e5).toISOString();
    const { count: nIp } = await sb.from("dm_signalements").select("id", { count: "exact", head: true }).eq("ip", ipS).gte("at", depuis);
    const { count: nTot } = await sb.from("dm_signalements").select("id", { count: "exact", head: true }).gte("at", depuis);
    if ((nIp || 0) >= 5 || (nTot || 0) >= 60) return J(req, { ok: true, limite: true });
    const row = { ip: ipS, page: propre(b.page, 120), outil: propre(b.outil, 40), erreur: propre(b.erreur, 80), message: propre(b.message, 500), contact: EMAIL.test(String(b.contact || "")) ? String(b.contact).toLowerCase().slice(0, 254) : null, nav: propre(req.headers.get("user-agent"), 160) };
    await sb.from("dm_signalements").insert(row);
    if (c.resend_qoaq) {
      try { await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c.resend_qoaq}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "Alertes Jérémy <alertes@qui-offre-a-qui.fr>", to: ["juryjeremy@gmail.com"], subject: `🛠️ Problème signalé sur PDF Démarches : ${row.outil || "?"}`, text: [`Page : https://pdfdemarches.fr${row.page}`, `Outil : ${row.outil}`, `Erreur : ${row.erreur || "?"}`, `Message : ${row.message || "(aucun)"}`, `Contact : ${row.contact || "(aucun)"}`, `Navigateur : ${row.nav}`, "", "Demande à Claude de regarder."].join("\n") }) }); } catch { /* rien */ }
    }
    return J(req, { ok: true });
  }
  if (b.action === "suppr") {
    const t = String(b.tok || "");
    if (/^[0-9a-f]{48}$/.test(t)) await sb.from("dm_rappels").delete().eq("tok", t);
    return J(req, { ok: true });
  }
  if (b.action === "maj") {
    const t = String(b.tok || ""), dl = String(b.dl || "");
    if (!/^[0-9a-f]{48}$/.test(t) || !/^\d{4}-\d{2}-\d{2}$/.test(dl)) return J(req, { ok: false }, 400);
    await sb.from("dm_rappels").update({ dl, r1: null, r3: null }).eq("tok", t);
    return J(req, { ok: true });
  }
  if (b.action !== "ajout") return J(req, { ok: false }, 400);
  const email = String(b.email || "").toLowerCase().trim(), titre = propre(b.titre, 80), org = propre(b.org, 40), dl = String(b.dl || ""), lang = b.lang === "en" ? "en" : "fr";
  if (!EMAIL.test(email)) return J(req, { ok: false, error: "email" }, 400);
  if (!titre) return J(req, { ok: false, error: "titre" }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dl) || dl < auj() || dl > plus(auj(), 800)) return J(req, { ok: false, error: "date" }, 400);
  const ip = await hash(req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "?");
  const depuis = new Date(Date.now() - 864e5).toISOString();
  const { count: nIp } = await sb.from("dm_rappels").select("id", { count: "exact", head: true }).eq("ip", ip).gte("created_at", depuis);
  if ((nIp || 0) >= 30) return J(req, { ok: false, error: "trop" }, 429);
  const { data: deja } = await sb.from("dm_rappels").select("ok").eq("email", email);
  if ((deja || []).length >= 40) return J(req, { ok: false, error: "trop" }, 429);
  const confirme = (deja || []).some((x) => x.ok);
  const enAttente = (deja || []).length > 0 && !confirme;
  const t = tok();
  const { error } = await sb.from("dm_rappels").insert({ tok: t, email, titre, org, dl, ok: confirme, ip, lang });
  if (error) { console.log(error.message); return J(req, { ok: false }, 500); }
  if (!confirme && !enAttente) {
    const lien = `${FN}?ok=${t}`, stop = `${FN}?stop=${t}`;
    if (lang === "en") {
      const t2 = `You asked for an email reminder for: <b>${esc(titre)}</b>, by ${jour(dl, true)}.<br><br>Confirm your address to turn it on. You will be reminded 3 days before and the day before. It is free, and you can stop at any time.`;
      await mail(c, email, "Confirm your deadline reminders", gabarit("Confirm your reminders", t2, "Turn on my reminders", lien, stop, true), `You asked for a reminder for: ${titre}, by ${jour(dl, true)}.\n\nTurn on my reminders: ${lien}\n\nNot you? Ignore this message.`, stop);
      return J(req, { ok: true, tok: t, confirme });
    }
    const texte = `Vous avez demandé un rappel par e-mail pour : <b>${esc(titre)}</b>, avant le ${jour(dl)}.<br><br>Confirmez votre adresse pour l'activer. Vous serez prévenu 3 jours avant et la veille. C'est gratuit, et vous pouvez arrêter quand vous voulez.`;
    await mail(c, email, "Confirmez vos rappels de date limite", gabarit("Confirmez vos rappels", texte, "Activer mes rappels", lien, stop), `Vous avez demandé un rappel pour : ${titre}, avant le ${jour(dl)}.\n\nActiver mes rappels : ${lien}\n\nPas vous ? Ignorez ce message.`, stop);
  }
  return J(req, { ok: true, tok: t, confirme });
});
