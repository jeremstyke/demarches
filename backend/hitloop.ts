// SurfSwap, ex HitLoop (11 déc 2026, Jeremy) : échange de trafic en anglais. On regarde les sites des autres membres
// (15 à 60 s + un petit défi), on gagne 1 crédit par 15 s ; chaque visite reçue coûte au propriétaire 1 crédit par 15 s (x2 en visites uniques).
// Page bonus tous les 10 sites vus dans la journée (+1, +2... +10), parrain +1 tous les 10 sites vus par son filleul.
// 27 déc 2026 : SurfSwap passe sur surfswap.net (ajouté aux origines autorisées).
// 28 déc 2026 : SurfSwap vit sur jdjweb.app/surfswap/ (copie de la fonction déployée, gardée ici dans le dépôt demarches).
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ORIG = ["https://jdjweb.app", "https://surfswap.net", "https://www.surfswap.net", "https://jeremstyke.github.io", "http://localhost:8794", "http://localhost:8765"];
const SECS = [15, 30, 45, 60];
const cost = (s: number, uq: boolean) => (s / 15) * (uq ? 2 : 1);
const MIN_SECONDS = 15, DAILY_CAP = 500, MAX_SITES = 3, START_CREDITS = 10;
// 11 déc 2026 (Jeremy) : offre de lancement, 100 crédits pour les 100 premiers inscrits (comptes de test exclus)
const LAUNCH_SPOTS = 100, LAUNCH_CREDITS = 100, STAR_PRICE = 100;
// Sites Star maison (liens affiliés de Jeremy), toujours dans le défilé avec ceux des membres
const HOUSE_STARS = [
  { id: "house-systeme", title: "Systeme.io: build your website, funnels and emails. Free plan", url: "https://systeme.io/?sa=saf63423d0e3bb82b406a7beae792cc107", house: true },
  { id: "house-nordvpn", title: "NordVPN: browse safely on public Wi-Fi", url: "https://go.nordvpn.net/aff_c?offer_id=15&aff_id=155375&source=surfswap", house: true },
];
async function spotsLeft() {
  const { count } = await sb.from("tx_users").select("id", { count: "exact", head: true }).not("email", "ilike", "%@example.com");
  return Math.max(0, LAUNCH_SPOTS - (count || 0));
}
const EMOJIS = ["🍎", "🚗", "🐶", "⭐", "🌙", "🎈", "🐟", "🍕", "⚽", "🌵", "🔑", "🎸"];
const PAGE_BASE = "https://jdjweb.app/surfswap/p.html?id=";
const BLOCK = /\b(porn|porno|xxx|sex|casino|betting|gambling|warez|torrent|crack|doubler)\b/i;

function cors(req: Request) {
  const o = req.headers.get("origin") || "";
  return { "access-control-allow-origin": ORIG.includes(o) ? o : ORIG[0], "access-control-allow-headers": "content-type", "access-control-allow-methods": "POST, OPTIONS", "content-type": "application/json" };
}
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, "0")).join("");
async function sha(s: string) { return hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s + "hitloop"))); }
function rnd(n = 24) { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a.buffer); }
async function userFrom(t: unknown) {
  if (typeof t !== "string" || t.length < 20) return null;
  const h = await sha(t);
  const { data } = await sb.from("tx_sessions").select("user_id").eq("token_hash", h).maybeSingle();
  if (!data) return null;
  const { data: u } = await sb.from("tx_users").select("*").eq("id", data.user_id).maybeSingle();
  if (!u || u.banned) return null;
  sb.from("tx_sessions").update({ last_at: new Date().toISOString() }).eq("token_hash", h).then(() => {});
  return u;
}
async function newSession(uid: string) { const t = rnd(); await sb.from("tx_sessions").insert({ token_hash: await sha(t), user_id: uid }); return t; }
function cleanUrl(u: string) {
  try { const x = new URL(String(u).trim()); if (x.protocol !== "https:") return null; if (/^(localhost|127\.|10\.|192\.168\.)/.test(x.hostname)) return null; return x.toString().slice(0, 500); } catch { return null; }
}
async function frameable(url: string) {
  try {
    const r = await fetch(url, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (SurfSwap site check)" }, signal: AbortSignal.timeout(8000) });
    if (r.status >= 400) return "The site did not answer (error " + r.status + ").";
    const xfo = (r.headers.get("x-frame-options") || "").toLowerCase();
    if (xfo.includes("deny") || xfo.includes("sameorigin")) return "This site refuses to be shown inside other pages (X-Frame-Options), so members could not see it.";
    const csp = (r.headers.get("content-security-policy") || "").toLowerCase();
    const fa = csp.match(/frame-ancestors([^;]*)/);
    if (fa && !fa[1].includes("*") && !fa[1].includes("jeremstyke.github.io") && !fa[1].includes("surfswap.net") && !fa[1].includes("jdjweb.app")) return "This site refuses to be shown inside other pages (frame-ancestors), so members could not see it.";
    const html = (await r.text()).slice(0, 200000);
    const title = (html.match(/<title[^>]*>([^<]{1,120})/i) || [])[1] || "";
    return { title: title.trim() };
  } catch { return "We could not reach this site. Check the address and try again."; }
}

Deno.serve(async (req) => {
  const H = cors(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  const R = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: H });
  try {
    const b = await req.json();
    const a = String(b.action || "");
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "";

    // 11 déc 2026 (Jeremy) : connexion sans mot de passe, par code à 6 chiffres envoyé par mail (Resend, adresse CVLibre).
    // Le compte n'est créé qu'avec le bon code, pour qu'une adresse inventée ne crée rien.
    if (a === "send_code") {
      const email = String(b.email || "").trim().toLowerCase().slice(0, 200);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return R({ error: "Enter a valid email address." }, 400);
      const { data: u } = await sb.from("tx_users").select("id,banned").eq("email", email).maybeSingle();
      if (u?.banned) return R({ ok: true });
      const { count } = await sb.from("tx_resets").select("token_hash", { count: "exact", head: true }).eq("email", email).gte("created_at", new Date(Date.now() - 3600_000).toISOString());
      if ((count || 0) >= 5) return R({ error: "Too many codes asked for this email. Wait an hour, or use the last code you received." }, 429);
      let ref = null;
      if (!u && typeof b.ref === "string" && /^[0-9a-f-]{36}$/.test(b.ref)) ref = b.ref;
      const n = new Uint32Array(1); crypto.getRandomValues(n);
      const code = String(n[0] % 1000000).padStart(6, "0");
      await sb.from("tx_resets").update({ used: true }).eq("email", email).eq("used", false);
      await sb.from("tx_resets").insert({ token_hash: await sha(email + ":" + code), user_id: u?.id || null, email, ref });
      const { data: c } = await sb.from("tm_cfg").select("v").eq("k", "resend_cvlibre").maybeSingle();
      const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + c?.v, "content-type": "application/json" }, body: JSON.stringify({
        from: "SurfSwap <noreply@cvlibre.com>", to: [email], subject: code + " is your SurfSwap code",
        text: "Hi,\n\nYour SurfSwap code is: " + code + "\n\nType it on SurfSwap to " + (u ? "log in" : "create your account") + ". It works for 15 minutes.\n\nIf you did not ask for this, ignore this email.\n\nSurfSwap",
        html: '<p>Hi,</p><p>Your SurfSwap code is:</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:10px 0">' + code + '</p><p>Type it on SurfSwap to ' + (u ? "log in" : "create your account") + '. It works for 15 minutes.</p><p>If you did not ask for this, ignore this email.</p><p>SurfSwap</p>',
      }) }).catch(() => null);
      if (!r || !r.ok) return R({ error: "We could not send the email. Try again in a minute." }, 502);
      return R({ ok: true });
    }
    if (a === "use_code") {
      const email = String(b.email || "").trim().toLowerCase();
      const code = String(b.code || "").replace(/\D/g, "");
      const { data: r } = await sb.from("tx_resets").select("id,token_hash,user_id,email,ref,created_at,used,attempts").eq("email", email).eq("used", false).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!r || Date.now() - new Date(r.created_at).getTime() > 900_000) return R({ error: "This code has expired. Ask for a new one." }, 400);
      if (r.attempts >= 5) { await sb.from("tx_resets").update({ used: true }).eq("id", r.id); return R({ error: "Too many wrong tries. Ask for a new code." }, 400); }
      if (r.token_hash !== (await sha(email + ":" + code))) {
        await sb.from("tx_resets").update({ attempts: r.attempts + 1 }).eq("id", r.id);
        return R({ error: "Wrong code. Check the email and try again." }, 400);
      }
      await sb.from("tx_resets").update({ used: true }).eq("id", r.id);
      let uid = r.user_id;
      if (!uid) {
        const { data: ex } = await sb.from("tx_users").select("id,banned").eq("email", r.email).maybeSingle();
        if (ex?.banned) return R({ error: "This account is closed." }, 403);
        if (ex) uid = ex.id;
        else {
          const ip_hash = await sha(ip);
          const { count } = await sb.from("tx_signups").select("ip_hash", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("at", new Date(Date.now() - 86400_000).toISOString());
          if ((count || 0) >= 3) return R({ error: "Too many accounts created from this connection today. Try again tomorrow." }, 429);
          let ref = null;
          if (r.ref) { const { data: x } = await sb.from("tx_users").select("id").eq("id", r.ref).maybeSingle(); ref = x?.id || null; }
          const start = (await spotsLeft()) > 0 ? LAUNCH_CREDITS : START_CREDITS;
          const { data: u, error } = await sb.from("tx_users").insert({ email: r.email, ip_hash, credits: start, ref }).select("id").single();
          if (error || !u) return R({ error: "Could not create your account. Try again." }, 500);
          await sb.from("tx_signups").insert({ ip_hash });
          uid = u.id;
        }
      }
      const { data: u } = await sb.from("tx_users").select("banned").eq("id", uid).maybeSingle();
      if (!u || u.banned) return R({ error: "This account is closed." }, 403);
      return R({ token: await newSession(uid) });
    }

    if (a === "spots") return R({ left: await spotsLeft(), total: LAUNCH_SPOTS, credits: LAUNCH_CREDITS });

    // 11 déc 2026 (Jeremy) : Site Star (comme le blog star de Netvisiteurs), affiché sur l'accueil, le tableau de bord et la visionneuse
    if (a === "star") {
      const now = new Date().toISOString();
      const { data: cur } = await sb.from("tx_star").select("id,ends_at,site_id").lte("starts_at", now).gt("ends_at", now).limit(10);
      const ids = (cur || []).map((x: any) => x.site_id);
      const { data: ss } = ids.length ? await sb.from("tx_sites").select("id,title,url,status").in("id", ids) : { data: [] };
      const by: Record<string, any> = {}; (ss || []).forEach((x: any) => { by[x.id] = x; });
      const stars = (cur || []).filter((x: any) => by[x.site_id] && by[x.site_id].status !== "banned")
        .map((x: any) => ({ id: x.id, title: by[x.site_id].title, url: by[x.site_id].url, ends_at: x.ends_at })).sort(() => Math.random() - 0.5);
      const all = [...stars, ...HOUSE_STARS];
      return R({ stars: all, star: all[0], free: 10 - (cur || []).length, price: STAR_PRICE });
    }
    if (a === "star_click") {
      const { data: x } = await sb.from("tx_star").select("clicks").eq("id", String(b.id || "")).maybeSingle();
      if (x) await sb.from("tx_star").update({ clicks: x.clicks + 1 }).eq("id", b.id);
      return R({ ok: true });
    }

    // 11 déc 2026 (Jeremy) : pages d'offre créées par les membres (avec l'IA si besoin), validées par Jeremy dans l'admin
    if (a === "page") {
      const { data: p } = await sb.from("tx_sites").select("headline,body,btn_text,btn_url,status,kind").eq("id", String(b.id || "")).maybeSingle();
      if (!p || p.kind !== "page" || !["active", "paused"].includes(p.status)) return R({ error: "This page is not available." }, 404);
      return R({ headline: p.headline, body: p.body, btn_text: p.btn_text, btn_url: p.btn_url });
    }

    if (a === "admin") {
      const { data: c } = await sb.from("tm_cfg").select("v").eq("k", "hitloop_admin").maybeSingle();
      if (!b.k || b.k !== c?.v) return R({ error: "key" }, 403);
      if (b.op === "list") {
        const { data: sites } = await sb.from("tx_sites").select("id,url,title,status,house,views_received,reports,seconds,unique_only,created_at,user_id,kind,headline,body,btn_text,btn_url").order("created_at", { ascending: false }).limit(300);
        const { count: users } = await sb.from("tx_users").select("id", { count: "exact", head: true });
        const { count: views } = await sb.from("tx_views").select("id", { count: "exact", head: true }).not("done_at", "is", null).gte("started_at", new Date(Date.now() - 86400_000).toISOString());
        const { data: flagged } = await sb.from("tx_users").select("id,email,flag_reason,total_views,banned").eq("flagged", true).limit(100);
        const { data: all } = await sb.from("tx_users").select("id,email,last_ip_hash,banned").not("last_ip_hash", "is", null).limit(2000);
        const g: Record<string, string[]> = {};
        (all || []).forEach((x: any) => { (g[x.last_ip_hash] ||= []).push(x.email); });
        const shared = Object.values(g).filter((l) => l.length > 1);
        return R({ sites, users, views24h: views, flagged, shared });
      }
      if (b.op === "site" && ["active", "paused", "banned"].includes(b.status)) { await sb.from("tx_sites").update({ status: b.status }).eq("id", b.id); return R({ ok: true }); }
      if (b.op === "ban_user") { await sb.from("tx_users").update({ banned: true }).eq("id", b.id); await sb.from("tx_sites").update({ status: "banned" }).eq("user_id", b.id); await sb.from("tx_sessions").delete().eq("user_id", b.id); return R({ ok: true }); }
      if (b.op === "unflag") { await sb.from("tx_users").update({ flagged: false, flag_reason: null }).eq("id", b.id); return R({ ok: true }); }
      return R({ error: "op" }, 400);
    }

    const u = await userFrom(b.t);
    if (!u) return R({ error: "Please log in again.", relogin: true }, 401);

    if (a === "me") {
      const { data: sites } = await sb.from("tx_sites").select("id,url,title,status,views_received,reports,seconds,unique_only,kind,headline,body,btn_text,btn_url").eq("user_id", u.id).order("created_at");
      const today = u.views_day === new Date().toISOString().slice(0, 10) ? u.views_today : 0;
      const { count: refs } = await sb.from("tx_users").select("id", { count: "exact", head: true }).eq("ref", u.id);
      const { data: st } = await sb.rpc("tx_site_stats", { p_user: u.id });
      const stats: Record<string, Record<string, number>> = {};
      (st || []).forEach((x: any) => { (stats[x.site_id] ||= {})[x.day] = Number(x.n); });
      const { data: mystar } = await sb.from("tx_star").select("site_id,starts_at,ends_at,clicks").eq("user_id", u.id).order("ends_at", { ascending: false }).limit(1).maybeSingle();
      return R({ mystar, star_price: STAR_PRICE, stats, id: u.id, email: u.email, credits: Number(u.credits), views_today: today, total_views: u.total_views, cap: DAILY_CAP, sites, referrals: refs || 0, bonus: u.bonus_pending || 0, ref_earned: u.ref_earned || 0,
        daily: u.daily_last !== new Date().toISOString().slice(0, 10), daily_next: Math.min((u.daily_last === new Date(Date.now() - 86400_000).toISOString().slice(0, 10) ? u.daily_streak : 0) + 1, 7), streak: u.daily_streak || 0 });
    }
    if (a === "logout") { await sb.from("tx_sessions").delete().eq("token_hash", await sha(b.t)); return R({ ok: true }); }

    if (a === "add_site") {
      const url = cleanUrl(b.url);
      if (!url) return R({ error: "Enter a full address starting with https://" }, 400);
      if (BLOCK.test(url)) return R({ error: "This kind of site is not allowed on SurfSwap." }, 400);
      const { count } = await sb.from("tx_sites").select("id", { count: "exact", head: true }).eq("user_id", u.id).neq("status", "banned");
      if ((count || 0) >= MAX_SITES) return R({ error: `You can add up to ${MAX_SITES} sites.` }, 400);
      const chk = await frameable(url);
      if (typeof chk === "string") return R({ error: chk }, 400);
      const title = String(b.title || chk.title || new URL(url).hostname).trim().slice(0, 80);
      if (BLOCK.test(title)) return R({ error: "This kind of site is not allowed on SurfSwap." }, 400);
      const seconds = SECS.includes(Number(b.seconds)) ? Number(b.seconds) : 15;
      const { error } = await sb.from("tx_sites").insert({ user_id: u.id, url, title, seconds, unique_only: !!b.unique });
      if (error) return R({ error: "Could not add the site." }, 500);
      return R({ ok: true });
    }
    if (a === "edit_site") {
      const url = cleanUrl(b.url);
      if (!url) return R({ error: "Enter a full address starting with https://" }, 400);
      if (BLOCK.test(url)) return R({ error: "This kind of site is not allowed on SurfSwap." }, 400);
      const { data: own } = await sb.from("tx_sites").select("id,status,kind").eq("id", b.id).eq("user_id", u.id).maybeSingle();
      if (!own || own.status === "banned" || own.kind === "page") return R({ error: "This site cannot be changed." }, 400);
      const chk = await frameable(url);
      if (typeof chk === "string") return R({ error: chk }, 400);
      const title = String(chk.title || new URL(url).hostname).trim().slice(0, 80);
      if (BLOCK.test(title)) return R({ error: "This kind of site is not allowed on SurfSwap." }, 400);
      await sb.from("tx_sites").update({ url, title }).eq("id", b.id).eq("user_id", u.id);
      return R({ ok: true });
    }
    if (a === "ai_page") {
      const day = new Date().toISOString().slice(0, 10);
      const used = u.ai_day === day ? u.ai_count : 0;
      if (used >= 3) return R({ error: "You used the AI writer 3 times today. Write it yourself or come back tomorrow." }, 429);
      const about = String(b.about || "").trim().slice(0, 600);
      const link = cleanUrl(b.link);
      if (about.length < 10) return R({ error: "Describe your offer in a sentence or two." }, 400);
      if (BLOCK.test(about) || (link && BLOCK.test(link))) return R({ error: "This kind of offer is not allowed on SurfSwap." }, 400);
      const key = Deno.env.get("ANTHROPIC_API_KEY");
      if (!key) return R({ error: "The AI writer is not available right now." }, 503);
      await sb.from("tx_users").update({ ai_day: day, ai_count: used + 1 }).eq("id", u.id);
      const prompt = "Write a short promotional page in English for this offer, to be shown to people on a traffic exchange.\n" +
        "Offer description from the owner: " + about + "\n" + (link ? "Link: " + link + "\n" : "") +
        "Rules: plain words, no hype, no invented facts, no prices, numbers, earnings promises or guarantees that the owner did not give, no emoji. " +
        "Answer with JSON only: {\"headline\": max 70 characters, \"body\": 2 to 4 short sentences, max 400 characters, \"button\": max 28 characters, an action like 'Try it free'}.";
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens: 400, messages: [{ role: "user", content: prompt }] }) }).catch(() => null);
      if (!r || !r.ok) return R({ error: "The AI writer did not answer. Try again." }, 502);
      const j = await r.json();
      const txt = String(j?.content?.[0]?.text || "");
      try {
        const o = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
        return R({ headline: String(o.headline || "").slice(0, 80), body: String(o.body || "").slice(0, 600), button: String(o.button || "").slice(0, 32), left: 2 - used });
      } catch { return R({ error: "The AI writer gave a strange answer. Try again." }, 502); }
    }
    if (a === "add_page" || a === "edit_page") {
      const link = cleanUrl(b.link);
      const headline = String(b.headline || "").trim().slice(0, 80), body = String(b.body || "").trim().slice(0, 600), btn = String(b.btn_text || "").trim().slice(0, 32) || "Learn more";
      if (!link) return R({ error: "Enter the link of your offer, starting with https://" }, 400);
      if (headline.length < 5 || body.length < 20) return R({ error: "Write a headline and a few sentences about your offer." }, 400);
      if ([link, headline, body, btn].some((x) => BLOCK.test(x))) return R({ error: "This kind of offer is not allowed on SurfSwap." }, 400);
      const fields = { headline, body, btn_text: btn, btn_url: link, title: headline, status: "pending" };
      let id = b.id;
      if (a === "add_page") {
        const { count } = await sb.from("tx_sites").select("id", { count: "exact", head: true }).eq("user_id", u.id).neq("status", "banned");
        if ((count || 0) >= MAX_SITES) return R({ error: `You can add up to ${MAX_SITES} sites.` }, 400);
        const seconds = SECS.includes(Number(b.seconds)) ? Number(b.seconds) : 15;
        const { data: ins, error } = await sb.from("tx_sites").insert({ user_id: u.id, url: "about:blank", kind: "page", seconds, unique_only: !!b.unique, ...fields }).select("id").single();
        if (error || !ins) return R({ error: "Could not save your page." }, 500);
        id = ins.id;
        await sb.from("tx_sites").update({ url: PAGE_BASE + id }).eq("id", id);
      } else {
        const { data: own } = await sb.from("tx_sites").select("status,kind").eq("id", id).eq("user_id", u.id).maybeSingle();
        if (!own || own.kind !== "page" || own.status === "banned") return R({ error: "This page cannot be changed." }, 400);
        await sb.from("tx_sites").update(fields).eq("id", id).eq("user_id", u.id);
      }
      const { data: c } = await sb.from("tm_cfg").select("v").eq("k", "resend_cvlibre").maybeSingle();
      await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: "Bearer " + c?.v, "content-type": "application/json" }, body: JSON.stringify({
        from: "SurfSwap <noreply@cvlibre.com>", to: ["juryjeremy@gmail.com"], subject: "SurfSwap : page d'offre à valider",
        text: "Nouvelle page d'offre à valider sur SurfSwap :\n\n" + headline + "\n\n" + body + "\n\nBouton : " + btn + " -> " + link + "\n\nValide-la dans ton admin SurfSwap.",
      }) }).catch(() => {});
      return R({ ok: true });
    }
    if (a === "site_status") {
      const st = b.status === "paused" ? "paused" : "active";
      await sb.from("tx_sites").update({ status: st }).eq("id", b.id).eq("user_id", u.id).neq("status", "banned").neq("status", "pending");
      return R({ ok: true });
    }
    if (a === "site_options") {
      const seconds = SECS.includes(Number(b.seconds)) ? Number(b.seconds) : 15;
      await sb.from("tx_sites").update({ seconds, unique_only: !!b.unique }).eq("id", b.id).eq("user_id", u.id);
      return R({ ok: true });
    }
    if (a === "delete_site") { await sb.from("tx_sites").delete().eq("id", b.id).eq("user_id", u.id); return R({ ok: true }); }

    if (a === "next") {
      const today = u.views_day === new Date().toISOString().slice(0, 10) ? u.views_today : 0;
      if (today >= DAILY_CAP) return R({ error: `You reached today's limit of ${DAILY_CAP} views. Come back tomorrow.`, cap: true }, 429);
      const { data: s } = await sb.rpc("tx_pick_site", { p_viewer: u.id });
      const site = Array.isArray(s) ? s[0] : s;
      if (!site) return R({ error: "No site to show right now. Try again in a minute." }, 503);
      const pool = [...EMOJIS].sort(() => Math.random() - 0.5).slice(0, 4);
      const answer = pool[Math.floor(Math.random() * 4)];
      const secs = SECS.includes(site.seconds) ? site.seconds : 15;
      const { data: v } = await sb.from("tx_views").insert({ viewer_id: u.id, site_id: site.id, answer, seconds: secs, reward: secs / 15, cost: site.house ? 0 : cost(secs, !!site.unique_only) }).select("id").single();
      return R({ view: v?.id, url: site.url, title: site.title, site: site.id, choices: pool, target: answer, seconds: secs, reward: secs / 15 });
    }
    if (a === "done") {
      const { data, error } = await sb.rpc("tx_finish_view", { p_view: b.view, p_viewer: u.id, p_answer: String(b.pick || ""), p_min_seconds: MIN_SECONDS, p_ip: await sha(ip) });
      if (error) return R({ error: "Could not record this view." }, 500);
      return R(data);
    }
    // 11 déc 2026 (Jeremy) : bonus de connexion quotidienne (+1 à +7 selon la série de jours)
    if (a === "daily") {
      const { data, error } = await sb.rpc("tx_daily", { p_user: u.id });
      if (error) return R({ error: "Could not claim the daily bonus." }, 500);
      return R(data);
    }
    if (a === "buy_star") {
      const { data, error } = await sb.rpc("tx_buy_star", { p_user: u.id, p_site: String(b.site || ""), p_price: STAR_PRICE });
      if (error) return R({ error: "Could not book the Star slot." }, 500);
      return R(data);
    }
    if (a === "claim_bonus") {
      const { data, error } = await sb.rpc("tx_claim_bonus", { p_user: u.id });
      if (error) return R({ error: "Could not claim the bonus." }, 500);
      return R(data);
    }
    if (a === "report") {
      const { data: s } = await sb.from("tx_sites").select("reports,house").eq("id", b.site).maybeSingle();
      if (s && !s.house) { const n = s.reports + 1; await sb.from("tx_sites").update({ reports: n, ...(n >= 3 ? { status: "paused" } : {}) }).eq("id", b.site); }
      return R({ ok: true });
    }
    if (a === "delete_account") {
      if (b.confirm !== "DELETE") return R({ error: "Type DELETE to confirm." }, 400);
      await sb.from("tx_users").delete().eq("id", u.id);
      return R({ ok: true });
    }
    return R({ error: "Unknown action." }, 400);
  } catch (_e) { return R({ error: "Server error. Try again." }, 500); }
});
