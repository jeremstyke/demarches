// 10 déc 2026 (Jeremy) : envoi en recommandé avec AR, 12,99 € TTC (Gumroad). La lettre PDF est gardée ici avant le paiement.
// « Envoyé » avec un numéro de suivi : e-mail automatique au client avec le lien de suivi La Poste.
// 28 déc 2026 : le site vit sur jeremstyke.github.io/jdjweb/pdfdemarches/ (JDJWeb).
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIG = ["https://jdjweb.app", "https://jeremstyke.github.io", "https://pdfdemarches.fr", "http://localhost:8791"];
const SITE = "https://jdjweb.app/pdfdemarches/";
function cors(req: Request) { const o = req.headers.get("origin") || ""; return { "access-control-allow-origin": ORIG.includes(o) ? o : ORIG[0], "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS", "content-type": "application/json" }; }
async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s + "dmreco")); return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 24); }
async function cfg() { const { data } = await sb.from("tm_cfg").select("k,v").in("k", ["dm_reco_admin", "resend_cvlibre", "resend_qoaq"]); const c: Record<string, string> = {}; (data || []).forEach((r) => { c[r.k] = r.v; }); return c; }
function esc(s: string) { return String(s || "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" } as Record<string, string>)[c]); }
async function mail(c: Record<string, string>, to: string, sujet: string, html: string, text: string) {
  for (const [k, from] of [["resend_cvlibre", "PDF Démarches <nepasrepondre@cvlibre.com>"], ["resend_qoaq", "PDF Démarches <nepasrepondre@qui-offre-a-qui.fr>"]]) {
    if (!c[k]) continue;
    try { const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${c[k]}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [to], reply_to: "contact@pdfdemarches.fr", subject: sujet, html, text }) }); if (r.ok) return true; console.log("resend", (await r.text()).slice(0, 200)); } catch (_e) { /* suivant */ }
  }
  return false;
}
Deno.serve(async (req) => {
  const H = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  const R = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
  try {
    const b = await req.json();
    if (b.action === "creer") {
      const email = String(b.email || "").trim().slice(0, 200);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return R({ error: "email" }, 400);
      const pdf = String(b.pdf || "");
      if (!pdf || pdf.length > 4_000_000) return R({ error: "pdf" }, 400);
      const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "";
      const ip_h = await sha(ip);
      const { count } = await sb.from("dm_recommandes").select("id", { count: "exact", head: true }).eq("ip_h", ip_h).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
      if ((count || 0) >= 10) return R({ error: "trop" }, 429);
      const bytes = Uint8Array.from(atob(pdf), (ch) => ch.charCodeAt(0));
      if (String.fromCharCode(...bytes.slice(0, 4)) !== "%PDF") return R({ error: "pdf" }, 400);
      const id = crypto.randomUUID();
      const path = `${new Date().toISOString().slice(0, 10)}/${id}.pdf`;
      const up = await sb.storage.from("dm-recommandes").upload(path, bytes, { contentType: "application/pdf" });
      if (up.error) return R({ error: "stockage" }, 500);
      const ins = await sb.from("dm_recommandes").insert({ id, email, modele: String(b.modele || "").slice(0, 80), page: String(b.page || "").slice(0, 200), expediteur: String(b.exp || "").slice(0, 600), destinataire: String(b.dest || "").slice(0, 600), pdf_path: path, ip_h });
      if (ins.error) return R({ error: "base" }, 500);
      return R({ id });
    }
    const c = await cfg();
    if (!b.k || b.k !== c.dm_reco_admin) return R({ error: "cle" }, 403);
    if (b.action === "liste") {
      const { data } = await sb.from("dm_recommandes").select("*").order("created_at", { ascending: false }).limit(100);
      const rows = await Promise.all((data || []).map(async (r) => { const s = await sb.storage.from("dm-recommandes").createSignedUrl(r.pdf_path, 86400); return { ...r, ip_h: undefined, url: s.data?.signedUrl || null }; }));
      return R({ rows });
    }
    if (b.action === "statut") {
      const st = ["attente", "paye", "envoye", "annule"].includes(b.statut) ? b.statut : null;
      if (!st) return R({ error: "statut" }, 400);
      const note = b.note ? String(b.note).trim().slice(0, 300) : "";
      const { data: row } = await sb.from("dm_recommandes").update({ statut: st, ...(note ? { note } : {}) }).eq("id", b.id).select("email,destinataire").single();
      let mailOk = null;
      if (st === "envoye" && note && row?.email) {
        const code = note.replace(/\s+/g, "").toUpperCase();
        const lien = `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(code)}`;
        const dest = esc((row.destinataire || "").split("\n")[0]);
        mailOk = await mail(c, row.email, "Votre lettre recommandée est partie",
          `<p>Bonjour,</p><p>Votre lettre${dest ? " pour <b>" + dest + "</b>" : ""} vient d'être envoyée en <b>recommandé avec avis de réception</b>.</p><p>Numéro de suivi La Poste : <b>${esc(code)}</b><br><a href="${lien}">Suivre mon envoi sur laposte.fr</a></p><p>L'avis de réception reviendra à l'adresse de l'expéditeur indiquée dans votre lettre : gardez-le, c'est votre preuve.</p><p>Merci d'avoir utilisé PDF Démarches.<br>${SITE}</p>`,
          `Bonjour,\n\nVotre lettre vient d'être envoyée en recommandé avec avis de réception.\nNuméro de suivi La Poste : ${code}\nSuivi : ${lien}\n\nL'avis de réception reviendra à l'adresse de l'expéditeur indiquée dans votre lettre.\n\nPDF Démarches - ${SITE}`);
      }
      return R({ ok: true, mail: mailOk });
    }
    return R({ error: "action" }, 400);
  } catch (_e) { return R({ error: "serveur" }, 500); }
});
