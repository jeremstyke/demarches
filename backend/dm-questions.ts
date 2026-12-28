// PDF Démarches : rubrique « Questions sur vos démarches » (5 déc 2026, décision de Jeremy).
// Un visiteur pose une question sans compte. L'IA (service Railway cvlibre-ai, route /question-ia) l'anonymise et y répond tout de suite.
// Seule la question anonymisée est gardée. Si la personne accepte la publication et que l'IA la juge utile à d'autres,
// Publiée tout de suite (7 déc 2026), Jeremy reçoit un e-mail avec un lien « Retirer » ; la page statique est créée par la synchronisation du site (toutes les heures).
// Les visiteurs peuvent ajouter leur expérience sous une question publiée : anonymisée, filtrée par l'IA, puis validée par Jeremy de la même façon.
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIGINS = ["https://jeremstyke.github.io", "https://pdfdemarches.fr", "https://www.pdfdemarches.fr", "http://localhost:8765"];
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
// 7 déc 2026 (Jeremy) : pour répondre, il faut être connecté au compte PDF Démarches (même jeton que dm-compte).
const SECRET = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "x";
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const deb64u = (x: string) => { try { return decodeURIComponent(escape(atob(x.replace(/-/g, "+").replace(/_/g, "/")))); } catch { return ""; } };
async function lireJeton(t: string) {
  const m = /^([A-Za-z0-9_-]{4,400})\.(\d{9,11})\.([a-f0-9]{32})$/.exec(String(t || ""));
  if (!m || +m[2] < Date.now() / 1000) return null;
  const e = deb64u(m[1]).toLowerCase();
  if (!EMAIL.test(e) || (await sha(`dmc|${e}|${m[2]}|${SECRET}`)).slice(0, 32) !== m[3]) return null;
  return e;
}
async function mailA(to: string, sujet: string, html: string) {
  const c = await cfg(["resend_cvlibre", "resend_qoaq"]);
  for (const [k, from] of [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]]) {
    if (!c[k]) continue;
    try { const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: sujet, html }) }); if (r.ok) return true; } catch { /* suivant */ }
  }
  return false;
}
async function prevenirAuteur(questionId: number) {
  const { data: q } = await sb.from("dm_questions").select("email,titre,slug").eq("id", questionId).maybeSingle();
  if (!q?.email || !q.slug) return;
  await mailA(q.email, `Nouvelle réponse à votre question : ${q.titre}`, `<div style="font-family:system-ui,sans-serif;max-width:600px;color:#172033"><p>Bonjour,</p><p>Quelqu'un a répondu à votre question <b>${esc(q.titre)}</b> sur PDF Démarches.</p><p><a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/questions/${esc(q.slug)}/#temoignages" style="background:#17784A;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:700">Lire la réponse</a></p><p style="color:#4f5a6e;font-size:14px">La page est mise à jour dans l'heure. Vous recevez ce message parce que vous avez demandé à être prévenu.</p></div>`);
}
const page = (titre: string, texte: string) => new Response(`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titre)}</title><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 20px;color:#172033"><h1 style="font-size:1.4rem">${esc(titre)}</h1><p style="line-height:1.6">${texte}</p><p><a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/questions/">Voir la rubrique Questions</a></p></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });

Deno.serve(async (req) => {
  const o = req.headers.get("origin") || "";
  const cors = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type, authorization, apikey", "Vary": "Origin" };
  const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json", ...cors } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const url = new URL(req.url);
  const a = url.searchParams.get("a") || "";

  // Liste publique des questions publiées, lue par la synchronisation du site pour créer les pages.
  if (req.method === "GET" && a === "liste") {
    const { data: qs } = await sb.from("dm_questions").select("id,titre,question,reponse,liens,categorie,slug,cree,publie_le,source,moi_aussi,reponse_le").eq("statut", "publiee").order("publie_le", { ascending: false }).limit(2000);
    const ids = (qs || []).map((q) => q.id);
    const { data: ts } = ids.length ? await sb.from("dm_q_temoignages").select("question_id,texte,publie_le").eq("statut", "publiee").in("question_id", ids).order("publie_le") : { data: [] };
    const par: Record<number, unknown[]> = {};
    (ts || []).forEach((t) => { (par[t.question_id] ||= []).push({ texte: t.texte, date: t.publie_le }); });
    const now = Date.now();
    return out({ questions: (qs || []).map((q: any) => { const pret = !q.reponse_le || Date.parse(q.reponse_le) <= now; return { ...q, reponse: pret ? q.reponse : null, liens: pret ? q.liens : [], temoignages: par[q.id] || [] }; }) });
  }

  // 7 déc 2026 : avis sur les accueils des administrations. Données officielles : Annuaire de l'administration (DILA), licence ouverte.
  if (req.method === "GET" && a === "agences") {
    const type = (url.searchParams.get("type") || "caf").slice(0, 30), seul = (url.searchParams.get("slug") || "").slice(0, 120);
    let qa = sb.from("dm_agences").select("id,type,slug,lieu,nom,commune,code_postal,departement,adresse,horaires,telephone,maj_source").eq("type", type).order("nom").limit(2000);
    if (seul) qa = qa.eq("slug", seul);
    const { data: ags } = await qa;
    const ids = (ags || []).map((x: any) => x.id);
    const avis: any[] = [];
    for (let i = 0; i < ids.length; i += 150) {
      const { data } = await sb.from("dm_agence_avis").select("agence_id,note_globale,note_accueil,note_telephone,delai,texte,publie_le").eq("statut", "publiee").in("agence_id", ids.slice(i, i + 150)).order("publie_le", { ascending: false });
      avis.push(...(data || []));
    }
    const par: Record<string, any[]> = {};
    avis.forEach((v) => { (par[v.agence_id] ||= []).push({ g: v.note_globale, a: v.note_accueil, t: v.note_telephone, d: v.delai, texte: v.texte, date: v.publie_le }); });
    return out({ agences: (ags || []).map((x: any) => ({ ...x, avis: par[x.id] || [] })) });
  }

  // Liens « Publier » et « Refuser » des e-mails envoyés à Jeremy.
  if (req.method === "GET" && (a === "publier" || a === "refuser")) {
    const tp = url.searchParams.get("type"), type = tp === "t" ? "t" : tp === "a" ? "a" : "q", id = Number(url.searchParams.get("id")) || 0, j = url.searchParams.get("j") || "";
    const table = type === "t" ? "dm_q_temoignages" : type === "a" ? "dm_agence_avis" : "dm_questions";
    const { data: row } = await sb.from(table).select("id,statut,jeton").eq("id", id).maybeSingle();
    if (!row || !j || row.jeton !== j) return page("Lien invalide", "Ce lien ne correspond à aucune question.");
    const statut = a === "publier" ? "publiee" : "refusee";
    await sb.from(table).update({ statut, publie_le: statut === "publiee" ? new Date().toISOString() : null }).eq("id", id);
    if (type === "t" && statut === "publiee") { const { data: t } = await sb.from("dm_q_temoignages").select("question_id").eq("id", id).maybeSingle(); if (t) await prevenirAuteur(t.question_id); }
    if (type === "q" && statut === "publiee") {
      const { data: q } = await sb.from("dm_questions").select("slug").eq("id", id).maybeSingle();
      return page("Question publiée", `Elle sera en ligne d'ici une heure, à l'adresse <a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/questions/${esc(q?.slug || "")}/">PDF Démarches : questions/${esc(q?.slug || "")}/</a>.`);
    }
    return page(statut === "publiee" ? "Témoignage publié" : "Refusé", statut === "publiee" ? "Il apparaîtra sous la question d'ici une heure." : "Il ne sera pas publié.");
  }

  if (req.method !== "POST") return out({ error: "methode" }, 405);
  let b: any; try { b = await req.json(); } catch { return out({ error: "format" }, 400); }
  const ip = (req.headers.get("x-forwarded-for") || "?").split(",")[0].trim();
  const ipH = await sha("dmq|" + ip);
  const c = await cfg(["dm_ia_key"]);
  if (!c.dm_ia_key) return out({ error: "config" }, 500);

  if (b.a === "avis_agence") {
    const auteur = await lireJeton(b.s);
    if (!auteur) return out({ error: "connexion" }, 401);
    const slug = String(b.slug || "").slice(0, 120), typeA = String(b.type || "caf").slice(0, 30);
    const { data: ag } = await sb.from("dm_agences").select("id,nom,slug,type").eq("type", typeA).eq("slug", slug).maybeSingle();
    if (!ag) return out({ error: "agence" }, 404);
    const n = (x: unknown) => { const v = Math.round(Number(x)); return v >= 1 && v <= 5 ? v : null; };
    const g = n(b.note_globale); if (!g) return out({ error: "note" }, 400);
    const delais = ["moins d'une semaine", "1 à 2 semaines", "2 à 4 semaines", "1 à 2 mois", "plus de 2 mois", "je ne sais pas"];
    const delai = delais.includes(String(b.delai)) ? String(b.delai) : null;
    let texte = String(b.texte || "").slice(0, 1500).trim();
    const { count: deja } = await sb.from("dm_agence_avis").select("id", { count: "exact", head: true }).eq("agence_id", ag.id).eq("auteur_email", auteur).neq("statut", "refusee");
    if ((deja || 0) > 0) return out({ error: "deja" }, 409);
    const { count: nip } = await sb.from("dm_agence_avis").select("id", { count: "exact", head: true }).eq("ip_h", ipH).gte("cree", hier());
    if ((nip || 0) >= 5) return out({ error: "limite" }, 429);
    if (texte.length >= 20) {
      const r: any = await fetch(IA, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ k: c.dm_ia_key, mode: "temoignage", texte, contexte: "Avis sur l'accueil : " + ag.nom }), signal: AbortSignal.timeout(60000) }).then((x) => x.json()).catch(() => null);
      if (!r || r.error) return out({ error: "ia" }, 502);
      if (!r.ok) return out({ ok: false, raison: "refuse" });
      texte = r.texte;
    } else texte = "";
    const j = jeton();
    const { data: row } = await sb.from("dm_agence_avis").insert({ agence_id: ag.id, note_globale: g, note_accueil: n(b.note_accueil), note_telephone: n(b.note_telephone), delai, texte: texte || null, auteur_email: auteur, ip_h: ipH, jeton: j, statut: "publiee" }).select("id").single();
    if (row) {
      const dir = ({ caf: "avis-caf", cpam: "avis-cpam", "france-travail": "avis-france-travail", impots: "avis-centre-impots", prefecture: "avis-prefecture" } as Record<string, string>)[ag.type] || "avis-caf";
      const lien = `${SELF}?a=refuser&type=a&id=${row.id}&j=${j}`;
      await mailJeremy(`⭐ Nouvel avis (${g}/5) : ${ag.nom}`, `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#172033"><p><a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/${dir}/${esc(ag.slug)}/">${esc(ag.nom)}</a> : <b>${g}/5</b>${delai ? ", délai : " + esc(delai) : ""}</p>${texte ? `<blockquote style="border-left:3px solid #1f4fd1;margin:0;padding:4px 14px">${esc(texte)}</blockquote>` : ""}<p>Publié tout de suite (membre connecté${texte ? ", texte filtré par l'IA" : ""}). <a href="${lien}" style="color:#b42318;font-weight:700">Retirer cet avis</a></p></div>`);
    }
    return out({ ok: true });
  }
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
    const { data: row, error } = await sb.from("dm_questions").insert({ statut: publier ? "publiee" : "privee", ...(publier ? { publie_le: new Date().toISOString(), reponse_le: new Date().toISOString() } : {}), titre: r.titre, question: r.question, reponse: r.reponse, liens: r.liens || [], categorie: r.categorie || "autre", slug: publier ? slug : null, jeton: j, ip_h: ipH, email: publier && EMAIL.test(String(b.email || "")) ? String(b.email).trim().toLowerCase().slice(0, 254) : null }).select("id").single();
    if (error) console.log("insert", error.message);
    if (publier && row) {
      const lien = (x: string) => `${SELF}?a=${x}&type=q&id=${row.id}&j=${j}`;
      // 7 déc 2026 (Jeremy) : les questions des visiteurs sont publiées tout de suite ; l'e-mail sert à les retirer si besoin.
      await mailJeremy(`❓ Nouvelle question publiée : ${r.titre}`, `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#172033"><h2 style="font-size:18px">${esc(r.titre)}</h2><p><b>Question (anonymisée)</b><br>${esc(r.question).replace(/\n/g, "<br>")}</p><p><b>Réponse de l'IA</b><br>${esc(r.reponse).replace(/\n/g, "<br>")}</p><p>Liens : ${(r.liens || []).map(esc).join(", ") || "aucun"}</p><p><a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/questions/${slug}/" style="background:#17784A;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:700">Voir la question</a> &nbsp; <a href="${lien("refuser")}" style="color:#b42318">Retirer</a></p></div>`);
    }
    return out({ id: row?.id || 0, titre: r.titre, question: r.question, reponse: r.reponse, liens: r.liens || [], publication: publier ? "publiee" : (b.publier ? "non_publiable" : "privee") });
  }

  if (b.a === "moi_aussi") {
    const slug = String(b.slug || "").slice(0, 120);
    const { data: n } = await sb.rpc("dm_q_moi_aussi", { p_slug: slug });
    return out({ ok: true, n: n || 0 });
  }
  if (b.a === "temoigner") {
    const auteur = await lireJeton(b.s);
    if (!auteur) return out({ error: "connexion" }, 401);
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
    const { data: row } = await sb.from("dm_q_temoignages").insert({ question_id: q.id, texte: r.texte, jeton: j, ip_h: ipH, auteur_email: auteur, statut: "publiee", publie_le: new Date().toISOString() }).select("id").single();
    if (row) {
      await prevenirAuteur(q.id);
      const lien = (x: string) => `${SELF}?a=${x}&type=t&id=${row.id}&j=${j}`;
      await mailJeremy(`💬 Nouvelle réponse publiée (retirer si besoin) : ${q.titre}`, `<div style="font-family:system-ui,sans-serif;max-width:640px;color:#172033"><p>Sous la question <a href="https://jeremstyke.github.io/jdjweb/pdfdemarches/questions/${esc(slug)}/">${esc(q.titre)}</a> :</p><blockquote style="border-left:3px solid #1f4fd1;margin:0;padding:4px 14px">${esc(r.texte)}</blockquote><p>Publiée tout de suite (membre connecté, filtrée par l'IA). <a href="${lien("refuser")}" style="color:#b42318;font-weight:700">Retirer cette réponse</a></p></div>`);
    }
    return out({ ok: true, publiee: true });
  }
  return out({ error: "action" }, 400);
});
