/* 15 nov 2026 (Jeremy) : repris de CVLibre pour pdfdemarches.fr. 12 nov 2026 (Jeremy) : consentement aux cookies publicitaires (Google AdSense). Aucune pub n'est demandée avant le choix.
   Refus : annonces non personnalisées. Choix gardé 6 mois. Le lien « Cookies » en bas de page rouvre la fenêtre. */
(function () {
  try {
    // 29 nov 2026 : abonnés du compte PDF Démarches : pas de publicité (les demandes d'annonces restent en pause, pas de fenêtre cookies).
    var abo = false; try { var ab = JSON.parse(localStorage.getItem("dm_abo") || "null"); abo = !!(ab && ab.jusqu && Date.parse(ab.jusqu) > Date.now()); } catch (e) {}
    window.dmAbonne = abo;
    // 2 déc 2026 (Jeremy) : assistant de discussion (démarches et outils du site), sauf sur la page de récupération des documents envoyés.
    if (!window.dmNoAds) { var as = document.createElement("script"); as.src = "/assets/assistant.js?v=2"; as.defer = true; document.head.appendChild(as); }
    // Garde une copie chiffrée d'une lettre ou d'une explication IA dans le compte (chargé seulement si la personne est connectée).
    var dmcP = null;
    // Charge compte.js une seule fois, seulement si la personne est connectée avec sa clé (compte facultatif).
    window.dmLoadDMC = function () { try { if (!localStorage.getItem("dm_s") || !localStorage.getItem("dm_k")) return Promise.resolve(null); } catch (e) { return Promise.resolve(null); }
      if (window.DMC) return Promise.resolve(window.DMC);
      if (!dmcP) dmcP = new Promise(function (res) { var sc = document.createElement("script"); sc.src = "/assets/compte.js?v=14"; sc.onload = function () { res(window.DMC || null); }; sc.onerror = function () { dmcP = null; res(null); }; document.head.appendChild(sc); });
      return dmcP; };
    function dmc(f) { return window.dmLoadDMC().then(function (D) { return D ? f(D) : null; }); }
    window.dmGarder = function (kind, obj) { dmc(function (D) { return D.garder(kind, obj); }); };
    window.dmSyncDocs = function () { return dmc(function (D) { return D.sync(); }); };
    window.dmCloudDel = function (cid) { return dmc(function (D) { return D.retirerFichier(cid); }); };
    var K = "pdfdem.consent", c = null;
    try { var v = JSON.parse(localStorage.getItem(K) || "null"); if (v && v.t && Date.now() - v.t < 15552000000) c = v.v; } catch (e) {}
    var A = window.adsbygoogle = window.adsbygoogle || [];
    function apply(v) { try { A.requestNonPersonalizedAds = v === "yes" ? 0 : 1; A.pauseAdRequests = 0; } catch (e) {} }
    function hide() { var b = document.getElementById("cvl-ck"); if (b) b.parentNode.removeChild(b); }
    function show() {
      hide();
      var b = document.createElement("div"); b.id = "cvl-ck"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Cookies");
      b.innerHTML = '<style>#cvl-ck{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483646;max-width:620px;margin:0 auto;background:#fff;color:#1b1f27;border:1px solid #d5dbe6;border-radius:14px;padding:16px 18px;font:15px/1.5 "Source Sans 3",Arial,sans-serif;box-shadow:0 10px 40px rgba(16,24,40,.18)}#cvl-ck p{margin:0 0 12px}#cvl-ck a{color:#1f4fd8}#cvl-ck .r{display:flex;gap:10px;flex-wrap:wrap}#cvl-ck button{flex:1;min-width:130px;cursor:pointer;font:700 15px "Source Sans 3",Arial,sans-serif;padding:10px 14px;border-radius:10px;border:2px solid #1f4fd8;background:#fff;color:#1f4fd8}#cvl-ck button:focus-visible{outline:3px solid #1f4fd8;outline-offset:2px}@media print{#cvl-ck{display:none!important}}</style>'
        + '<p>PDF Démarches France est gratuit grâce à la publicité (Google AdSense). Acceptez-vous les cookies publicitaires pour des annonces personnalisées ? Si vous refusez, vous verrez des annonces non personnalisées. <a href="/confidentialite/">En savoir plus</a></p>'
        + '<div class="r"><button type="button" data-v="no">Tout refuser</button><button type="button" data-v="yes">Tout accepter</button></div>';
      b.addEventListener("click", function (e) {
        var v = e.target && e.target.getAttribute ? e.target.getAttribute("data-v") : null; if (!v) return;
        try { localStorage.setItem(K, JSON.stringify({ v: v, t: Date.now() })); } catch (x) {}
        hide();
        if (c && c !== v) { location.reload(); return; }
        c = v; apply(v);
      });
      document.body.appendChild(b);
    }
    window.cvlCookies = show;
    function foot() {
      // 29 nov 2026 : lien « Mon compte » à côté de « Cookies » ; pour un abonné, le lien Cookies disparaît (pas de pub).
      var ck = Array.prototype.filter.call(document.querySelectorAll("footer a"), function (x) { return /cvlCookies/.test(x.getAttribute("onclick") || ""); })[0];
      if (ck && !document.getElementById("dm-cpt")) { var mc = document.createElement("a"); mc.href = "/compte/"; mc.id = "dm-cpt"; mc.textContent = "Mon compte"; ck.parentNode.insertBefore(mc, ck); ck.parentNode.insertBefore(document.createTextNode(" "), ck); if (abo) ck.style.display = "none"; return; }
      var n = document.querySelector('.foot nav'); if (!n || document.getElementById("cvl-ckl")) return;
      var m = document.createElement("a"); m.href = "/compte/"; m.textContent = "Mon compte"; n.appendChild(m);
      if (abo) return;
      var a = document.createElement("a"); a.href = "#"; a.id = "cvl-ckl"; a.textContent = "Cookies";
      a.onclick = function (e) { e.preventDefault(); show(); }; n.appendChild(a);
    }
    function init() { try { foot(); } catch (e) {} if (abo || window.dmNoAds) return; if (c) apply(c); else show(); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  } catch (e) {}
})();
