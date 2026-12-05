// PDF Démarches : rubrique « Questions sur vos démarches » (5 déc 2026, décision de Jeremy).
// Un visiteur pose une question sans compte. L'IA (service Railway cvlibre-ai, route /question-ia) l'anonymise et y répond tout de suite.
// Seule la question anonymisée est gardée. Si la personne accepte la publication et que l'IA la juge utile à d'autres,
// Jeremy reçoit un e-mail avec un lien « Publier » ; la page statique est créée par la synchronisation du site (toutes les heures).
// Les visiteurs peuvent ajouter leur expérience sous une question publiée : anonymisée, filtrée par l'IA, puis validée par Jeremy de la même façon.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://pdfdemarches.fr", "https://www.pdfdemarches.fr", "http://localhost:8765"];
const IA = "https://cvlibre-ai-production.up.railway.app/question-ia";
const SELF = "https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-questions";
const PAR_IP = 3, PAR_JOUR = 40, TEM_IP = 3;
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join(""); }
const jeton = () => [...crypto.getRandomValues(new Uint8Array(18))].map((x) => x.toString(16).padStart(2, "0")).join("");
const hier = () => new Date(Date.now() - 864e5).toISOString();
const esc = (s: string) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function slugify(t: string) {
  return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['\u2019]/g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").split("-").filter(Boolean).slice(0, 12).join("-").slice(0, 80).replace(/-+$/, "") || "question";
}
async function cfg(keys: string[]) { const { data } = await sb.from("tm_cfg").select("k,v").in("k", keys); const c: Record<string, string> = {}; (data || []).forEach((r) => { c[r.k] = r.v; }); return c; }
async function mailJeremy(sujet: string, html: string) {
  const c = await cfg(["resend_qoaq"]);
  if (!c.resend_qoaq) return;
  try {
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c.resend_qoaq}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: "PDF Démarches <alertes@qui-offre-a-qui.fr>", to: ["juryjeremy@gmail.com"], subject: sujet, html }) });
    if (!r.ok) console.log("resend", (await r.text()).slice(0, 200));
  } catch (e) { console.log("resend", String(e).slice(0, 200)); }
}
const page = (titre: string, texte: string) => new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titre)}</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 20px;color:#172033"><h1 style="font-size:1.4rem">${esc(titre)}</h1><p style="line-height:1.6">${texte}</p><p><a href="https://pdfdemarches.fr/questions/">Voir la rubrique Questions</a></p></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Vary": "Origin" };
  const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", ...cors } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const url = new URL(req.url);
  const a = url.searchParams.get("a") || "";

  // Liste publique des questions publiées, lue par la synchronisation du site pour créer les pages.
  if (req.method === "GET" && a === "liste") {
    const { data: qs } = await sb.from("dm_questions").select("id,titre,question,reponse,liens,categorie,slug,cree,publie_le").eq("statut", "publiee").order("publie_le", { ascending: false }).limit(2000);
    const ids = (qs || []).map((q) => q.id);
    const { data: ts } = ids.length ? await sb.from("dm_q_temoignages").select("question_id,texte,publie_le").eq("statut", "publiee").in("question_id", ids).order("publie_le") : { data: [] };
    const par: Record<number, unknown[]> = {};
    (ts || []).forEach((t) => { (par[t.question_id] ||= []).push({ texte: t.texte, date: t.publie_le }); });
    return out({ questions: (qs || []).map((q) => ({ ...q, temoignages: par[q.id] || [] })) });
  }

  // Liens « Publier » et « Refuser » des e-mails envoyés à Jeremy.
  if (req.method === "GET" && (a === "publier" || a === "refuser")) {
    const type = url.searchParams.get("type") === "t" ? "t" : "q", id = Number(url.searchParams.get("id")) || 0, j = url.searchParams.get("j") || "";
    const table = type === "t" ? "dm_q_temoignages" : "dm_questions";
    const { data: row } = await sb.from(table).select("id,statut,jeton").eq("id", id).maybeSingle();
    if (!row || !j || row.jeton !== j) return page("Lien invalide", "Ce lien ne correspond à aucune question.");
    const statut = a === "publier" ? "publiee" : "refusee";
    await sb.from(table).update({ statut, publie_le: statut === "publiee" ? new Date().toISOString() : null }).eq("id", id);
    if (type === "q" && statut === "publiee") {
      const { data: q } = await sb.from("dm_questions").select("slug").eq("id", id).maybeSingle();
      return page("Question publiée", `Elle sera en ligne d'ici une heure, à l'adresse <a href="https://pdfdemarches.fr/questions/${esc(q?.slug || "")}/">pdfdemarches.fr/questions/${esc(q?.slug || "")}/</a>.`);
    }
    return page(statut === "publiee" ? "Témoignage publié" : "Refusé", statut === "publiee" ? "Il apparaîtra sous la question d'ici une heure." : "Il ne sera pas publié.");
  }

  if (req.method !== "POST") return out({ error: "methode" }, 405);
  let b: any; try { b = await req.json(); } catch { return out({ error: "format" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
  const ipH = await sha("dmq|" + ip);
  const c = await cfg(["dm_ia_key"]);
  if (!c.dm_ia_key) return out({ error: "config" }, 500);

  if (b.a === "poser") {
    const texte = String(b.question || "").slice(0, 2000).trim();
    if (texte.length < 15) return out({ error: "court" }, 400);
    const [{ count: nip }, { count: njour }] = await Promise.all([
      sb.from("dm_questions").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier()),
      sb.from("dm_questions").select("id", { count: "exact", head: true }).gte("cree", hier())]);
    if ((nip || 0) >= PAR_IP) return out({ error: "limite" }, 429);
    if ((njour || 0) >= PAR_JOUR) return out({ error: "plein" }, 429);
    const r: any = await fetch(IA, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k: c.dm_ia_key, texte }), signal: AbortSignal.timeout(140000) }).then((x) => x.json()).catch(() => null);
    if (!r || r.error || !r.reponse) return out({ error: "ia" }, 502);
    if (r.hors_sujet) return out({ hors_sujet: true, reponse: r.reponse });
    const publier = !!b.publier && !!r.publiable;
    const j = jeton();
    let slug = slugify(r.titre);
    const { count: pris } = await sb.from("dm_questions").select("id", { count: "exact", head: true }).eq("slug", slug);
    if (pris) slug = (slug + "-" + jeton().slice(0, 4));
    const { data: row, error } = await sb.from("dm_questions").insert({ statut: publier ? "attente" : "privee", titre: r.titre, question: r.question, reponse: r.reponse, liens: r.liens || [], categorie: r.categorie || "autre", slug: publier ? slug : null, jeton: j, ip_h: ipH }).select("id").single();
    if (error) console.log("insert", error.message);
    if (publier && row) {
      const lien = (x: string) => `${SELF}?a=${x}&type=q&id=${row.id}&j=${j}`;
      await mailJeremy(`❓ Question à valider : ${r.titre}`, `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#172033"><h2 style="font-size:18px">${esc(r.titre)}</h2><p><b>Question (anonymisée)</b><br>${esc(r.question).replace(/\n/g, "<br>")}</p><p><b>Réponse de l'IA</b><br>${esc(r.reponse).replace(/\n/g, "<br>")}</p><p>Liens : ${(r.liens || []).map(esc).join(", ") || "aucun"}</p><p><a href="${lien("publier")}" style="background:#17784A;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:700">Publier</a> &nbsp; <a href="${lien("refuser")}" style="color:#b42318">Refuser</a></p></div>`);
    }
    return out({ id: row?.id || 0, titre: r.titre, question: r.question, reponse: r.reponse, liens: r.liens || [], publication: publier ? "attente" : (b.publier ? "non_publiable" : "privee") });
  }

  if (b.a === "temoigner") {
    const texte = String(b.texte || "").slice(0, 1500).trim(), slug = String(b.slug || "").slice(0, 120);
    if (texte.length < 20) return out({ error: "court" }, 400);
    const { data: q } = await sb.from("dm_questions").select("id,titre").eq("slug", slug).eq("statut", "publiee").maybeSingle();
    if (!q) return out({ error: "question" }, 404);
    const { count: nip } = await sb.from("dm_q_temoignages").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier());
    if ((nip || 0) >= TEM_IP) return out({ error: "limite" }, 429);
    const r: any = await fetch(IA, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k: c.dm_ia_key, mode: "temoignage", texte, contexte: q.titre }), signal: AbortSignal.timeout(60000) }).then((x) => x.json()).catch(() => null);
    if (!r || r.error) return out({ error: "ia" }, 502);
    if (!r.ok) return out({ ok: false, raison: "refuse" });
    const j = jeton();
    const { data: row } = await sb.from("dm_q_temoignages").insert({ question_id: q.id, texte: r.texte, jeton: j, ip_h: ipH }).select("id").single();
    if (row) {
      const lien = (x: string) => `${SELF}?a=${x}&type=t&id=${row.id}&j=${j}`;
      await mailJeremy(`💬 Témoignage à valider : ${q.titre}`, `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#172033"><p>Sous la question <a href="https://pdfdemarches.fr/questions/${esc(slug)}/">${esc(q.titre)}</a> :</p><blockquote style="border-left:3px solid #1f4fd1;margin:0;padding:4px 14px">${esc(r.texte)}</blockquote><p><a href="${lien("publier")}" style="background:#17784A;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:700">Publier</a> &nbsp; <a href="${lien("refuser")}" style="color:#b42318">Refuser</a></p></div>`);
    }
    return out({ ok: true });
  }
  return out({ error: "action" }, 400);
});
