/* 2 déc 2026 (Jeremy) : assistant de PDF Démarches, bulle de discussion en bas à droite.
   Répond seulement sur les démarches et le site. Orienter vers une page est toujours gratuit ;
   3 questions gratuites par jour ; illimité avec le compte complet (9,99 € pour 1 an).
   Pas d'assistant sur la page où l'on récupère des documents envoyés (window.dmNoAds). */
(function () {
  if (window.dmNoAds || window.dmAssistant) return;
  window.dmAssistant = 1;
  var API = "https://cvlibre-ai-production.up.railway.app/assist";
  var K = "dm_assist", st = { open: false, msgs: [], left: null, limite: false };
  try { var sv = JSON.parse(sessionStorage.getItem(K) || "null"); if (sv && Array.isArray(sv.msgs)) st = sv; } catch (e) {}
  function save() { try { st.msgs = st.msgs.slice(-20); sessionStorage.setItem(K, JSON.stringify(st)); } catch (e) {} }
  function hit(x) { try { window.dmHit && window.dmHit("pdf", "assistant:" + x); } catch (e) {} }
  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var noel = Date.now() < Date.parse("2027-01-01T00:00:00+01:00");

  var css = ".dma-btn{position:fixed;right:16px;bottom:16px;z-index:9000;display:flex;align-items:center;gap:8px;background:var(--brand,#2350B8);color:#fff;border:0;border-radius:999px;padding:12px 16px;font:600 15px/1 inherit;font-family:inherit;box-shadow:0 6px 20px rgba(23,32,51,.25);cursor:pointer}" +
    ".dma-btn:focus-visible,.dma-p button:focus-visible,.dma-p a:focus-visible,.dma-p textarea:focus-visible{outline:3px solid var(--kraft,#E8C77A);outline-offset:2px}" +
    ".dma-btn svg{width:20px;height:20px}" +
    "@media(max-width:600px){.dma-btn{padding:12px;right:12px;bottom:12px}.dma-btn span{display:none}}" +
    ".dma-p{position:fixed;right:16px;bottom:16px;z-index:9001;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 32px));background:#fff;border:1px solid var(--line,#D9DEE6);border-radius:16px;box-shadow:0 12px 40px rgba(23,32,51,.28);display:flex;flex-direction:column;overflow:hidden;font-size:15px;color:var(--ink,#172033)}" +
    "@media(max-width:600px){.dma-p{right:0;bottom:0;width:100vw;height:85vh;border-radius:16px 16px 0 0}}" +
    ".dma-h{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:var(--brand,#2350B8);color:#fff}" +
    ".dma-h b{font-size:15px}.dma-h small{display:block;opacity:.85;font-size:12px;margin-top:2px}" +
    ".dma-x{background:none;border:0;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:4px 8px}" +
    ".dma-l{flex:1;overflow-y:auto;padding:12px;background:var(--bg,#EEF1F4)}" +
    ".dma-m{max-width:88%;margin:0 0 10px;padding:10px 12px;border-radius:14px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}" +
    ".dma-m.a{background:#fff;border:1px solid var(--line,#D9DEE6);border-bottom-left-radius:4px}" +
    ".dma-m.u{background:var(--brand,#2350B8);color:#fff;margin-left:auto;border-bottom-right-radius:4px}" +
    ".dma-m a{color:var(--brand2,#183C8F);font-weight:600}" +
    ".dma-c{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px}" +
    ".dma-c button{background:#fff;border:1px solid var(--line,#D9DEE6);border-radius:999px;padding:7px 11px;font:inherit;font-size:14px;color:var(--ink,#172033);cursor:pointer}" +
    ".dma-o{background:var(--okbg,#E3F2EA);border:1px solid #b8dcc7;border-radius:12px;padding:10px 12px;margin:0 0 10px;line-height:1.45}" +
    ".dma-o a{display:inline-block;margin-top:8px;background:var(--ok,#17784A);color:#fff;text-decoration:none;font-weight:600;padding:8px 12px;border-radius:10px}" +
    ".dma-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#D9DEE6);background:#fff}" +
    ".dma-f textarea{flex:1;resize:none;border:1px solid var(--line,#D9DEE6);border-radius:12px;padding:9px 10px;font:inherit;font-size:16px;height:44px;max-height:110px}" +
    ".dma-f button{background:var(--brand,#2350B8);color:#fff;border:0;border-radius:12px;padding:0 14px;font:inherit;font-weight:600;cursor:pointer}" +
    ".dma-f button:disabled{opacity:.5}" +
    ".dma-n{font-size:12px;color:var(--muted,#4F5A6E);padding:0 12px 8px;background:#fff}" +
    ".dma-t{display:inline-block;letter-spacing:2px}" +
    ".dma-g{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 10px}" +
    ".dma-g a{display:flex;align-items:center;gap:7px;background:#fff;border:1px solid var(--line,#D9DEE6);border-radius:12px;padding:9px 10px;color:var(--ink,#172033);text-decoration:none;font-size:14px;font-weight:600;line-height:1.2}" +
    ".dma-g a:hover{border-color:var(--brand,#2350B8)}" +
    ".dma-g span{font-size:18px}" +
    ".dma-s{font-size:13px;font-weight:700;color:var(--muted,#4F5A6E);margin:2px 0 6px}" +
    ".dma-hb{display:flex;align-items:center;gap:4px}" +
    ".dma-tz{position:fixed;right:16px;bottom:74px;z-index:9000;max-width:240px;background:#fff;color:var(--ink,#172033);border:1px solid var(--line,#D9DEE6);border-radius:14px 14px 4px 14px;padding:10px 32px 10px 12px;box-shadow:0 6px 20px rgba(23,32,51,.18);font-size:15px;line-height:1.35;cursor:pointer}" +
    ".dma-tz button{position:absolute;top:4px;right:4px;background:none;border:0;font-size:18px;line-height:1;color:var(--muted,#4F5A6E);cursor:pointer;padding:4px 6px}" +
    "@media(max-width:600px){.dma-tz{right:12px;bottom:66px}}" +
    "@media(prefers-reduced-motion:no-preference){.dma-tz{animation:dmaIn .35s ease-out}@keyframes dmaIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}}" +
    ".dma-mn{background:rgba(255,255,255,.18);border:0;color:#fff;border-radius:999px;padding:6px 10px;font:inherit;font-size:13px;font-weight:600;cursor:pointer}";
  var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);

  var btn = document.createElement("button");
  btn.className = "dma-btn"; btn.type = "button"; btn.setAttribute("aria-label", "Poser une question à l'assistant");
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span>Besoin d\'aide ?</span>';
  var panel = null;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var OK = /^https:\/\/(www\.)?(pdfdemarches\.fr|[a-z0-9.-]*\.gouv\.fr|caf\.fr|ameli\.fr|francetravail\.fr|info-retraite\.fr|urssaf\.fr|lassuranceretraite\.fr|msa\.fr)(\/|$)/i;
  function fmt(t) {
    return esc(t).replace(/\[([^\]]{1,120})\]\((https:\/\/[^\s)]+)\)/g, function (m, txt, u) {
      u = u.replace(/&amp;/g, "&");
      if (!OK.test(u)) return txt;
      var own = /^https:\/\/(www\.)?pdfdemarches\.fr/i.test(u);
      return '<a href="' + esc(u) + '"' + (own ? "" : ' target="_blank" rel="noopener"') + ">" + txt + "</a>";
    });
  }
  function offre() {
    var d = document.createElement("div"); d.className = "dma-o";
    d.innerHTML = "Vous avez utilisé vos 3 questions gratuites du jour. Je peux toujours vous indiquer la bonne page du site." +
      "<br><b>Questions illimitées</b> avec le compte complet : 9,99 € pour 1 an, en un seul paiement, sans abonnement." +
      (noel ? "<br><b>Offre spéciale : 4,99 € pour 1 an</b> jusqu'au 31 décembre (au lieu de 9,99 €)." : "") +
      '<br><a href="/compte/">Voir le compte complet</a>';
    d.querySelector("a").addEventListener("click", function () { hit("offre-clic"); close(true); });
    return d;
  }
  // 2 déc 2026 (Jeremy) : toutes les rubriques du site dans la bulle (liens directs, gratuits, sans IA).
  var OUTILS = [["📄", "Réduire un PDF", "/"], ["🖼️", "Photo en PDF", "/photo-en-pdf/"], ["📎", "Fusionner des PDF", "/fusionner-pdf/"], ["📷", "Scanner un document", "/scanner-un-document/"],
    ["👔", "Créer mon CV", "/creer-un-cv/"], ["✍️", "Lettre de motivation", "/lettre-de-motivation/"], ["📬", "Comprendre un courrier", "/comprendre-un-courrier/"], ["📝", "Modèles de lettres", "/modeles/"],
    ["🗂️", "Préparer mon dossier", "/pack/"], ["🔒", "Envoyer des documents", "/envoyer-des-documents/"], ["📁", "Mes documents", "/mes-documents/"], ["👤", "Mon compte", "/compte/"],
    ["🧮", "Calculateurs", "/calculateurs/"], ["📚", "Guides", "/guides/"]];
  function grille() {
    var w = document.createElement("div");
    w.innerHTML = '<div class="dma-s">Tous les outils du site</div>';
    var g = document.createElement("div"); g.className = "dma-g";
    OUTILS.forEach(function (o) {
      var a = document.createElement("a"); a.href = o[2]; a.innerHTML = '<span aria-hidden="true">' + o[0] + "</span>" + esc(o[1]);
      a.addEventListener("click", function () { hit("menu:" + o[2]); st.menu = false; close(true); });
      g.appendChild(a);
    });
    w.appendChild(g); return w;
  }
  function render() {
    var l = panel.querySelector(".dma-l"); l.innerHTML = "";
    var w = document.createElement("div"); w.className = "dma-m a";
    w.innerHTML = "Bonjour 👋 Je vous aide pour vos démarches (CAF, impôts, ANTS, France Travail...) et je vous indique le bon outil du site.";
    l.appendChild(w);
    if (!st.msgs.length || st.menu) l.appendChild(grille());
    if (!st.msgs.length) {
      var q0 = document.createElement("div"); q0.className = "dma-s"; q0.textContent = "Ou posez une question"; l.appendChild(q0);
      var c = document.createElement("div"); c.className = "dma-c";
      ["Mon PDF est trop lourd pour la CAF", "Faire mon CV", "Je ne comprends pas un courrier", "Envoyer des documents à quelqu'un"].forEach(function (q) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = q; b.onclick = function () { send(q); }; c.appendChild(b);
      });
      l.appendChild(c);
    }
    st.msgs.forEach(function (m) {
      var d = document.createElement("div"); d.className = "dma-m " + (m.role === "user" ? "u" : "a");
      if (m.role === "user") d.textContent = m.content; else d.innerHTML = fmt(m.content);
      l.appendChild(d);
    });
    // 2 déc 2026 (Jeremy) : un clic sur un lien proposé réduit la discussion (elle reste en mémoire, on la rouvre avec la bulle).
    Array.prototype.forEach.call(l.querySelectorAll(".dma-m a"), function (x) { x.addEventListener("click", function () { hit("lien"); close(true); }); });
    if (st.limite) l.appendChild(offre());
    if (st.wait) { var t = document.createElement("div"); t.className = "dma-m a"; t.innerHTML = '<span class="dma-t" aria-label="L\'assistant écrit">...</span>'; l.appendChild(t); }
    l.scrollTop = (st.menu || !st.msgs.length) ? 0 : l.scrollHeight;
    var n = panel.querySelector(".dma-n");
    n.textContent = (st.left !== null && st.left !== undefined ? (st.left > 1 ? st.left + " questions gratuites restantes aujourd'hui. " : st.left === 1 ? "1 question gratuite restante aujourd'hui. " : "") : "") + "L'assistant peut se tromper : vérifiez sur le site officiel. N'écrivez pas de numéro personnel.";
    panel.querySelector(".dma-f button").disabled = !!st.wait;
  }
  function send(q) {
    q = String(q || "").trim(); if (!q || st.wait) return;
    st.msgs.push({ role: "user", content: q.slice(0, 800) }); st.wait = true; st.limite = false; st.menu = false; render(); save();
    hit("question");
    fetch(API, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: st.msgs.slice(-8), s: ls("dm_s") || "", page: location.pathname }) })
      .then(function (r) { return r.json().catch(function () { return { error: "server" }; }); })
      .then(function (j) {
        st.wait = false;
        if (j && j.text) {
          st.msgs.push({ role: "assistant", content: j.text });
          if (typeof j.left === "number") st.left = j.left; else if (j.abonne) st.left = null;
          if (j.limite) { st.limite = true; hit("limite"); }
        } else {
          st.msgs.pop();
          var e = j && j.error === "limit" ? "Vous avez posé beaucoup de questions aujourd'hui. Revenez demain, ou utilisez le menu du site." :
            j && j.error === "busy" ? "L'assistant est très demandé aujourd'hui. Revenez demain, ou utilisez le menu du site." :
            "Je n'ai pas pu répondre. Vérifiez votre connexion et réessayez.";
          st.msgs.push({ role: "assistant", content: e });
        }
        save(); render();
      })
      .catch(function () {
        st.wait = false; st.msgs.pop();
        st.msgs.push({ role: "assistant", content: "Je n'ai pas pu répondre. Vérifiez votre connexion et réessayez." });
        save(); render();
      });
  }
  function open() {
    if (!panel) {
      panel = document.createElement("div"); panel.className = "dma-p"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Assistant PDF Démarches");
      panel.innerHTML = '<div class="dma-h"><div><b>Assistant PDF Démarches</b><small>Démarches et outils du site</small></div><div class="dma-hb"><button class="dma-mn" type="button" aria-label="Voir tous les outils du site">Outils</button><button class="dma-x" type="button" aria-label="Fermer">×</button></div></div>' +
        '<div class="dma-l" aria-live="polite"></div><div class="dma-f"><textarea rows="1" maxlength="800" placeholder="Votre question sur une démarche..." aria-label="Votre question"></textarea><button type="button">Envoyer</button></div><div class="dma-n"></div>';
      document.body.appendChild(panel);
      var ta = panel.querySelector("textarea");
      panel.querySelector(".dma-x").onclick = function () { close(); };
      panel.querySelector(".dma-mn").onclick = function () { st.menu = !st.menu; hit("menu"); save(); render(); };
      panel.querySelector(".dma-f button").onclick = function () { var v = ta.value; ta.value = ""; send(v); };
      ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); var v = ta.value; ta.value = ""; send(v); } });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel && panel.style.display !== "none") close(); });
    }
    if (tz) { tz.remove(); tz = null; } st.tz = 1;
    panel.style.display = "flex"; btn.style.display = "none"; st.open = true; st.wait = false; save(); render();
    if (window.innerWidth > 600) panel.querySelector("textarea").focus();
  }
  function close(lien) { if (panel) panel.style.display = "none"; btn.style.display = "flex"; st.open = false; save(); if (!lien) btn.focus(); }
  btn.onclick = function () { hit("ouvert"); open(); };
  // 2 déc 2026 (Jeremy) : petite bulle d'accueil « Bonjour 👋 Besoin d'aide ? Je suis là 😁 », une fois par visite.
  var tz = null;
  function teaser() {
    // 8 déc 2026 : sur iPhone la page du CV se recharge souvent et la bulle revenait à chaque fois (10 fermetures pour une seule personne).
    // On retient la fermeture 7 jours sur l'appareil, et pas de bulle dans les outils où l'on remplit un formulaire.
    if (st.open || st.tz) return;
    var fz = +(ls("dma_tz_ferme") || 0); if (fz && Date.now() - fz < 7 * 864e5) return;
    if (/^\/(creer-un-cv|lettre-de-motivation|modifier-pdf|remplir-un-pdf|signer-un-pdf|scanner-un-document)\//.test(location.pathname)) return;
    tz = document.createElement("div"); tz.className = "dma-tz"; tz.setAttribute("role", "status");
    tz.innerHTML = "Bonjour 👋 Besoin d'aide ? Je suis là 😁" + '<button type="button" aria-label="Masquer">×</button>';
    tz.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); tz.remove(); tz = null; st.tz = 1; save(); try { localStorage.setItem("dma_tz_ferme", String(Date.now())); } catch (x) {} hit("accueil-ferme"); });
    tz.addEventListener("click", function () { hit("accueil-clic"); open(); });
    document.body.appendChild(tz);
  }
  function start() { document.body.appendChild(btn); if (st.open) open(); else setTimeout(teaser, 2500); }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
