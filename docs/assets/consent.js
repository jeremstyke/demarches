/* 15 nov 2026 (Jeremy) : repris de CVLibre pour pdfdemarches.fr. 12 nov 2026 (Jeremy) : consentement aux cookies publicitaires (Google AdSense). Aucune pub n'est demandée avant le choix.
   Refus : annonces non personnalisées. Choix gardé 6 mois. Le lien « Cookies » en bas de page rouvre la fenêtre. */
(function () {
  // 3 déc 2026 (Jeremy) : version anglaise du site (/en/) : textes en anglais.
  var EN = /^\/en(\/|$)/.test(location.pathname);
  try {
    // 29 nov 2026 : abonnés du compte PDF Démarches : pas de publicité (les demandes d'annonces restent en pause, pas de fenêtre cookies).
    var abo = false; try { var ab = JSON.parse(localStorage.getItem("dm_abo") || "null"); abo = !!(ab && ab.jusqu && Date.parse(ab.jusqu) > Date.now()); } catch (e) {}
    // 3 déc 2026 (Jeremy) : la pub revient (bannières AdSense), sauf pour les comptes complets.
    window.dmAbonne = abo;
    // 2 déc 2026 (Jeremy) : assistant de discussion (démarches et outils du site), sauf sur la page de récupération des documents envoyés.
    if (!EN) { var gj = document.createElement("script"); gj.src = "/assets/geo.js?v=1"; gj.defer = true; document.head.appendChild(gj); }
    // 10 déc 2026 : bulle d'assistant retirée (site recentré sur les modèles de lettres)
    // Garde une copie chiffrée d'une lettre ou d'une explication IA dans le compte (chargé seulement si la personne est connectée).
    var dmcP = null;
    // Charge compte.js une seule fois, seulement si la personne est connectée avec sa clé (compte facultatif).
    window.dmLoadDMC = function () { try { if (!localStorage.getItem("dm_s") || !localStorage.getItem("dm_k")) return Promise.resolve(null); } catch (e) { return Promise.resolve(null); }
      if (window.DMC) return Promise.resolve(window.DMC);
      if (!dmcP) dmcP = new Promise(function (res) { var sc = document.createElement("script"); sc.src = "/assets/compte.js?v=21"; sc.onload = function () { res(window.DMC || null); }; sc.onerror = function () { dmcP = null; res(null); }; document.head.appendChild(sc); });
      return dmcP; };
    function dmc(f) { return window.dmLoadDMC().then(function (D) { return D ? f(D) : null; }); }
    window.dmGarder = function (kind, obj) { dmc(function (D) { return D.garder(kind, obj); }); };
    window.dmSyncDocs = function () { return dmc(function (D) { return D.sync(); }); };
    window.dmSuivi = { lire: function () { return dmc(function (D) { return D.suiviLire ? D.suiviLire() : null; }); }, garder: function (o, a) { return dmc(function (D) { return D.suiviGarder ? D.suiviGarder(o, a) : null; }); } };
    window.dmEnvois = { moi: function () { return dmc(function (D) { return D.moi ? D.moi() : null; }); }, lire: function () { return dmc(function (D) { return D.envoisLire ? D.envoisLire() : []; }); }, garder: function (o) { return dmc(function (D) { return D.garder("envoi", o); }); }, retirer: function (cid) { return dmc(function (D) { return D.envoiRetirer ? D.envoiRetirer(cid) : null; }); } };
    // 3 déc 2026 (Jeremy) : bouton « Signaler le problème » à placer sous un message d'erreur (IA, outils). Prévient Jeremy par mail.
    window.dmBoutonSignaler = function (apres, outil, erreur) {
      try {
        if (!apres || !apres.parentNode) return;
        var old = apres.parentNode.querySelector(".dm-sig"); if (old) old.remove();
        var d = document.createElement("p"); d.className = "dm-sig"; d.style.cssText = "margin:8px 0 0";
        var b = document.createElement("button"); b.type = "button"; b.textContent = EN ? "🛠️ Report the problem" : "🛠️ Signaler le problème";
        b.style.cssText = "font:inherit;font-size:15px;padding:8px 14px;border-radius:10px;border:1px solid #c5ccd8;background:#fff;cursor:pointer;color:#172033";
        b.onclick = function () {
          b.disabled = true; b.textContent = EN ? "Sending..." : "Envoi...";
          fetch("https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-rappels", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "signaler", page: location.pathname, outil: String(outil || ""), erreur: String(erreur || "") }) })
            .then(function () { d.textContent = EN ? "✓ Thank you, it has been reported. We are looking into it as soon as possible." : "✓ Merci, c'est signalé. Nous regardons au plus vite."; })
            .catch(function () { d.textContent = EN ? "Could not send the report. Write to contact@pdfdemarches.fr." : "Le signalement n'est pas parti. Écrivez à contact@pdfdemarches.fr."; });
        };
        d.appendChild(b); apres.parentNode.insertBefore(d, apres.nextSibling);
      } catch (e) {}
    };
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
        + (EN ? '<p>PDF Démarches is free thanks to advertising (Google AdSense). Do you accept advertising cookies for personalised ads? If you decline, you will see non-personalised ads. <a href="/confidentialite/">Learn more (in French)</a></p>' : '<p>PDF Démarches France est gratuit grâce à la publicité (Google AdSense). Acceptez-vous les cookies publicitaires pour des annonces personnalisées ? Si vous refusez, vous verrez des annonces non personnalisées. <a href="/confidentialite/">En savoir plus</a></p>')
        + '<div class="r"><button type="button" data-v="no">' + (EN ? 'Decline all' : 'Tout refuser') + '</button><button type="button" data-v="yes">' + (EN ? 'Accept all' : 'Tout accepter') + '</button></div>';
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
      // 7 déc 2026 (Jeremy) : lien permanent pour laisser un avis Trustpilot, en bas de chaque page.
      if (ck && !document.getElementById("dm-avis-l")) { var av = document.createElement("a"); av.id = "dm-avis-l"; av.href = "https://fr.trustpilot.com/review/pdfdemarches.fr"; av.target = "_blank"; av.rel = "noopener"; av.textContent = EN ? "★ Leave a review" : "★ Donner mon avis"; av.onclick = function () { try { window.dmHit && window.dmHit("partage", "avis:pied"); } catch (x) {} }; ck.parentNode.insertBefore(av, ck); ck.parentNode.insertBefore(document.createTextNode(" "), ck); }
      if (ck && !document.getElementById("dm-cpt")) { var mc = document.createElement("a"); mc.href = "/compte/"; mc.id = "dm-cpt"; mc.textContent = EN ? "My account" : "Mon compte"; ck.parentNode.insertBefore(mc, ck); ck.parentNode.insertBefore(document.createTextNode(" "), ck); if (abo) ck.style.display = "none"; return; }
      var n = document.querySelector('.foot nav'); if (!n || document.getElementById("cvl-ckl")) return;
      var m = document.createElement("a"); m.href = "/compte/"; m.textContent = EN ? "My account" : "Mon compte"; n.appendChild(m);
      if (abo) return;
      var a = document.createElement("a"); a.href = "#"; a.id = "cvl-ckl"; a.textContent = "Cookies";
      a.onclick = function (e) { e.preventDefault(); show(); }; n.appendChild(a);
    }
    // 2 déc 2026 (Jeremy) : bannières AdSense placées à la main (« pdfdemarches display » sous les outils et les modèles, « In-article » dans les guides, « Recommandation » en fin de guide long).
    // Jamais pour les comptes complets ni sur la page de récupération des documents envoyés.
    var SLOT = "3363163845";
    window.dmAd = function (ref, apres, article) {
      try {
        if (abo || window.dmNoAds || /^\/recommande\//.test(location.pathname) || !ref || !ref.parentNode) return null;
        // 7 déc 2026 (Jeremy) : une seule bannière par page pour commencer (plus tard : rail latéral, interstitiel, ancre en haut),
        // pub gardée aussi sur les pages avec liens affiliés (Jeremy, 23h16).
        if (document.querySelector(".dm-pub")) return null;
        // 7 déc 2026 (Jeremy : « les bannières sont trop proches ») : au moins 1,3 écran de texte entre deux bannières.
        var y = function (el) { var r = el.getBoundingClientRect(); return r.top + (window.scrollY || 0) + (apres ? r.height : 0); }, ici = y(ref), ecart = Math.max(1500, (window.innerHeight || 700) * 2.2);
        if (Array.prototype.some.call(document.querySelectorAll(".dm-pub"), function (x) { var r = x.getBoundingClientRect(); return Math.abs(r.top + (window.scrollY || 0) - ici) < ecart; })) return null;
        // 3 déc 2026 : pas de trou ni d'étiquette « Publicité » tant qu'aucune annonce n'est servie (site en attente de validation AdSense).
        if (!document.getElementById("dm-pub-css")) { var st = document.createElement("style"); st.id = "dm-pub-css"; st.textContent = ".dm-pub>p{display:none!important}.dm-pub:has(ins[data-ad-status=filled])>p{display:block!important}.dm-pub:has(ins[data-ad-status=unfilled]){display:none!important}"; document.head.appendChild(st); }
        var w = document.createElement("div"); w.className = "dm-pub";
        w.innerHTML = '<p style="margin:0 0 4px;font-size:12px;color:#4F5A6E;text-align:center">' + (EN ? 'Advertisement' : 'Publicité') + '</p>' + (article === "feed" ? '<ins class="adsbygoogle" style="display:block" data-ad-format="fluid" data-ad-layout-key="-gw-3+1f-3d+2z" data-ad-client="ca-pub-8638687738606649" data-ad-slot="9205236204"></ins>' : article === "multiplex" ? '<ins class="adsbygoogle" style="display:block" data-ad-format="autorelaxed" data-ad-client="ca-pub-8638687738606649" data-ad-slot="9601269135"></ins>' : article ? '<ins class="adsbygoogle" style="display:block;text-align:center" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="ca-pub-8638687738606649" data-ad-slot="3714517632"></ins>' : '<ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-8638687738606649" data-ad-slot="' + SLOT + '" data-ad-format="horizontal" data-full-width-responsive="true"></ins>');
        w.style.cssText = "margin:40px 0;clear:both";
        if (apres) ref.parentNode.insertBefore(w, ref.nextSibling); else ref.parentNode.insertBefore(w, ref);
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        return w;
      } catch (e) { return null; }
    };
    function pubs() {
      if (abo || window.dmNoAds) return;
      var p = location.pathname, m = document.querySelector("main") || document.body;
      // 7 déc 2026 (Jeremy : « la première doit être plus vers le haut ») : la bannière du haut est posée en premier, les autres respectent l'écart.
      var exclu = /^\/(compte|mes-documents|recommande)\//.test(p);
      var outil = /^\/(creer-un-cv|lettre-de-motivation|scanner-un-document|comprendre-un-courrier|pack)\/$/.test(p) || /^\/modeles\/[^/]+\/$/.test(p);
      // 2 déc 2026 (Jeremy) : « les pubs en bas ne sont pas vues ». La bannière Display passe juste après l'introduction
      // (avant le premier titre de section, donc vue en début de lecture, sans passer devant l'outil).
      // Dans les outils (CV, scanner...), les titres sont dans le formulaire : elle reste sous l'outil.
      if (!exclu && p !== "/guides/") {
        var h1s = Array.prototype.filter.call(m.querySelectorAll("h2"), function (x) { return !x.closest(".mdhero,.bref,.envoi,.formbox"); }), premier = h1s[0], cible = h1s[Math.max(1, Math.floor(h1s.length / 3))];
        if (!outil && premier && h1s.length >= 2) window.dmAd(premier);
        else if (outil && !/^\/modeles\//.test(p) && m.lastElementChild) window.dmAd(m.lastElementChild, true);
      }
      // Guides : après le premier tiers du texte (avant le titre de section situé au tiers).
      if (/^\/guides\/[^/]+\/$/.test(p)) {
        var h = m.querySelectorAll("h2");
        if (h.length >= 3) window.dmAd(h[Math.max(1, Math.floor(h.length / 3))], false, true);
        // Recommandations (Multiplex) en fin de guide long.
        if (h.length >= 4 && m.lastElementChild) window.dmAd(m.lastElementChild, true, "multiplex");
      }
      // 5 déc 2026 (Jeremy) : Recommandations (Multiplex) en bas de chaque actu aussi.
      if (/^\/actus\/[^/]+\/$/.test(p) && m.lastElementChild) window.dmAd(m.lastElementChild, true, "multiplex");
      // Liste des guides : une annonce In-feed après la 6e carte, sur toute la largeur.
      if (p === "/guides/") {
        var g = m.querySelector(".grid"); var cs = g ? g.children : [];
        if (cs.length > 8) { var w = window.dmAd(cs[5], true, "feed"); if (w) { w.style.gridColumn = "1 / -1"; w.style.margin = "4px 0"; } }
      }
      // 2 déc 2026 (Jeremy) : « en mettre un peu plus sur plus de pages ».
      var guide = /^\/guides\/[^/]+\/$/.test(p);
      // Autres pages de contenu (organismes, calculateurs, outils avec explications...) : In-article au premier tiers.
      if (!guide && !exclu && !outil && p !== "/guides/") {
        var h2 = Array.prototype.filter.call(m.querySelectorAll("h2"), function (x) { return !x.closest(".mdhero"); });
        if (h2.length >= 3) window.dmAd(h2[Math.max(1, Math.floor(h2.length / 3))], false, true);
      }
      // Modèles de lettres : sous le formulaire.
      if (/^\/modeles\/[^/]+\/$/.test(p)) {
        var f = m.querySelector(".formbox"); if (f) window.dmAd(f, true);
      }
    }
    function init() { try { foot(); } catch (e) {} if (abo || window.dmNoAds) return; try { pubs(); } catch (e) {} if (c) apply(c); else show(); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  } catch (e) {}

  // 5 déc 2026 (Jeremy) : demande d'avis Trustpilot juste après une action réussie (téléchargement d'un PDF),
  // une fois par appareil au maximum tous les 60 jours, à tout le monde (règles Trustpilot : pas de tri des avis).
  try {
    // Appelable par les outils sans téléchargement (ex. Comprendre un courrier) : window.dmAvis(délai, titre).
    window.dmAvis = function (delai, titre) {
      if (/^\/en\//.test(location.pathname)) return;
      var K = "dm_avis", t = 0; try { t = +localStorage.getItem(K) || 0 } catch (x) {}
      if (document.getElementById("dm-avis")) return; // 10 déc 2026 : à chaque document
      try { localStorage.setItem(K, Date.now()) } catch (x) {}
      setTimeout(function () {
        var d = document.createElement("div"); d.id = "dm-avis"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Votre avis");
        d.style.cssText = "position:fixed;left:12px;right:12px;top:12px;margin:0 auto;max-width:420px;z-index:60;background:#fff;color:#10204a;border-radius:16px;padding:16px 16px 14px;box-shadow:0 10px 40px rgba(16,32,74,.28);font:15px/1.4 inherit;transform:translateY(-20px);opacity:0;transition:transform .25s,opacity .25s";
        var st = ""; for (var i = 0; i < 5; i++) st += '<span style="display:inline-grid;place-items:center;width:22px;height:22px;background:#00b67a;color:#fff;font-size:14px;border-radius:3px">★</span>';
        d.innerHTML = '<button type="button" aria-label="Fermer" style="position:absolute;top:6px;right:8px;border:0;background:none;font-size:22px;line-height:1;color:#4f5a6e;cursor:pointer;padding:6px">×</button>'
          + '<p style="margin:0 0 4px;font-weight:700;font-size:16px">' + (titre || 'C\'est prêt') + ' 🎉</p><p style="margin:0 0 12px;color:#4f5a6e">PDF Démarches est gratuit et fait par une seule personne. Un avis aide d\'autres gens à trouver le site.</p>'
          + '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><span aria-hidden="true" style="display:inline-flex;gap:3px">' + st + '</span>'
          + '<a href="https://fr.trustpilot.com/review/pdfdemarches.fr" target="_blank" rel="noopener" style="flex:1;text-align:center;background:#10204a;color:#fff;text-decoration:none;font-weight:700;padding:10px 14px;border-radius:999px">Donner mon avis</a></div>';
        // Sous la pub ancrée AdSense si elle est en haut de l'écran, pour ne pas être cachée.
        var top = 12; Array.prototype.forEach.call(document.querySelectorAll('ins.adsbygoogle[data-anchor-status], ins.adsbygoogle[data-anchor-shown], .adsbygoogle-noablate'), function (x) {
          var r = x.getBoundingClientRect(), cs = getComputedStyle(x); if (r.height > 0 && r.top < 5 && (cs.position === "fixed" || x.closest("[style*=fixed]"))) top = Math.max(top, r.bottom + 8); });
        d.style.top = top + "px";
        document.body.appendChild(d);
        requestAnimationFrame(function () { d.style.transform = "none"; d.style.opacity = "1"; });
        function close() { d.remove(); }
        d.querySelector("button").onclick = close;
        d.querySelector("a").onclick = function () { try { window.dmHit && window.dmHit("partage", "avis:clic"); } catch (x) {} setTimeout(close, 300); };
        try { window.dmHit && window.dmHit("partage", "avis:vu"); } catch (x) {}
      }, delai || 1500);
    };
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[download], a.dl"); if (a) window.dmAvis(1500);
    }, true);
  } catch (e) {}

  // 5 déc 2026 (Jeremy) : boutons de partage sur toutes les pages de contenu (guides, actus, modèles, outils, calculateurs).
  try {
    var P = location.pathname;
    if (!/^\/(en|compte|mon-dossier|mes-documents|envoyer-des-documents|recuperer|r|newsletter|pack)(\/|$)/.test(P)) {
      var _cs = document.querySelectorAll("main .content"); var zone = _cs[_cs.length - 1] || document.querySelector("main"); // 10 déc 2026 : la dernière zone de texte (bas de page)
      if (zone && !document.getElementById("dm-partage")) {
        var url = location.origin + P, titre = (document.querySelector("h1") || {}).textContent || document.title;
        var U = encodeURIComponent(url + "?utm_source=partage"), T = encodeURIComponent(titre.trim());
        var ic = {
          wa: '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.2-.8-2.7-1.1-4.4-3.9-4.5-4.1-.1-.2-1.1-1.4-1.1-2.7 0-1.3.7-1.9.9-2.2.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2 .9c.3.2.5.2.6.4 0 .1 0 .7-.4 1.4Z"/>',
          fb: '<path d="M14 8V6.3c0-.8.2-1.3 1.4-1.3H17V2.1A20 20 0 0 0 14.6 2C12.2 2 10.6 3.4 10.6 6v2H8v3.2h2.6V22H14V11.2h2.6L17 8h-3Z"/>',
          ms: '<path d="M12 2C6.4 2 2 6.1 2 11.5c0 2.9 1.4 5.4 3.6 7.1V22l3.3-1.8c1 .3 2 .4 3.1.4 5.6 0 10-4.1 10-9.5S17.6 2 12 2Zm1 12.8-2.6-2.7-5 2.7 5.5-5.8 2.6 2.7 5-2.7-5.5 5.8Z"/>',
          sms: '<path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2Zm3 7a1.3 1.3 0 1 0 0 .01Zm5 0a1.3 1.3 0 1 0 0 .01Zm5 0a1.3 1.3 0 1 0 0 .01Z"/>',
          mail: '<path d="M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm9 7.5L4 7.3V17h16V7.3l-8 5.2Zm0-2.3L19 6H5l7 4.2Z"/>',
          lien: '<path d="M10.6 13.4a1 1 0 0 1 0-1.4l3.5-3.5a3 3 0 1 1 4.2 4.2l-2 2a1 1 0 1 1-1.4-1.4l2-2a1 1 0 1 0-1.4-1.4l-3.5 3.5a1 1 0 0 1-1.4 0Zm2.8-2.8a1 1 0 0 1 0 1.4l-3.5 3.5a3 3 0 1 1-4.2-4.2l2-2a1 1 0 1 1 1.4 1.4l-2 2a1 1 0 1 0 1.4 1.4l3.5-3.5a1 1 0 0 1 1.4 0Z"/>'
        };
        var mob = /Android|iPhone|iPad/i.test(navigator.userAgent);
        var B = [
          ["wa", "WhatsApp", "#25D366", "https://wa.me/?text=" + T + "%20" + U],
          ["fb", "Facebook", "#1877F2", "https://www.facebook.com/sharer/sharer.php?u=" + U],
          mob ? ["ms", "Messenger", "#0084FF", "fb-messenger://share/?link=" + U] : null,
          mob ? ["sms", "SMS", "#5B6475", "sms:?&body=" + T + "%20" + U] : null,
          ["mail", "E-mail", "#5B6475", "mailto:?subject=" + T + "&body=" + T + "%0A%0A" + U],
          ["lien", "Copier le lien", "#10204a", "#"]
        ].filter(Boolean);
        // 7 déc 2026 (soir, Jeremy) : un petit bouton « Partager » au lieu du gros encart. Sur téléphone, il ouvre le partage du téléphone ;
        // ailleurs, il déplie les choix (WhatsApp, Facebook, e-mail, copier le lien).
        var d = document.createElement("div"); d.id = "dm-partage";
        d.style.cssText = "margin:22px 0 8px";
        var nat = !!(navigator.share && mob);
        var h = '<button type="button" data-n="' + (nat ? 'natif' : 'ouvrir') + '" style="display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid #c5ccd8;background:#fff;color:#172033;font:inherit;font-size:15px;font-weight:600;cursor:pointer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Partager</button>' +
          '<div data-z="choix" hidden style="margin-top:10px;display:none;flex-wrap:wrap;gap:6px">';
        B.forEach(function (b) {
          h += '<a data-n="' + b[0] + '" href="' + b[3] + '"' + (/^https/.test(b[3]) ? ' target="_blank" rel="noopener"' : '') + ' aria-label="Partager par ' + b[1] + '" style="display:inline-flex;align-items:center;gap:5px;padding:6px 10px;border-radius:999px;background:#f5f7fa;border:1px solid #dfe3ea;color:#172033;text-decoration:none;font-weight:600;font-size:13px"><svg width="15" height="15" viewBox="0 0 24 24" fill="' + b[2] + '" aria-hidden="true">' + ic[b[0]] + '</svg>' + b[1] + '</a>';
        });
        d.innerHTML = h + '</div>';
        var al = document.querySelector("main .alire");
        if (al) al.parentNode.insertBefore(d, al); else zone.appendChild(d);
        d.addEventListener("click", function (e) {
          var a = e.target.closest("[data-n]"); if (!a) return;
          var n = a.getAttribute("data-n");
          try { window.dmHit && window.dmHit("partage", "btn:" + n); } catch (x) {}
          if (n === "ouvrir") { var z = d.querySelector('[data-z="choix"]'); z.hidden = !z.hidden; z.style.display = z.hidden ? "none" : "flex"; return; }
          if (n === "natif") { e.preventDefault(); navigator.share({ title: titre.trim(), url: url + "?utm_source=partage" }).catch(function () {}); }
          if (n === "lien") {
            e.preventDefault();
            var ok = function () { var t = a.lastChild; t.textContent = "Lien copié ✓"; setTimeout(function () { t.textContent = "Copier le lien"; }, 2000); };
            if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok, function () { prompt("Copiez le lien :", url); });
            else prompt("Copiez le lien :", url);
          }
        });
      }
    }
  } catch (e) {}

  // 7 déc 2026 (Jeremy) : « sur chaque page un truc pour avertir d'un bug, et quand c'est réussi, demande d'avis ».
  // 1) Encart « Un problème sur cette page ? » en bas de chaque page (message facultatif, e-mail facultatif), envoyé à Jeremy par mail.
  try {
    var EN2 = /^\/en(\/|$)/.test(location.pathname);
    var poserBug = function () {
      // 10 déc 2026 (Jeremy) : gardé, mais en simple petite ligne discrète (plus d'encadré « Besoin d'aide ? »)
      if (document.getElementById("dm-bug")) return;
      var zone = document.querySelector("main") || document.body; if (!zone) return;
      var d = document.createElement("div"); d.id = "dm-bug";
      d.style.cssText = "margin:22px auto 6px;max-width:760px;font-size:14px;color:#5b6475";
      // 7 déc 2026 (soir) : un seul bloc « Besoin d'aide ? » en bas de page (question, agence, problème), au lieu de 3 encadrés empilés.
      d.innerHTML = '<ul id="dm-aide-l" style="list-style:none;margin:0;padding:0;line-height:1.5"></ul>' +
        '<p style="margin:0"><button type="button" data-b="ouvrir" style="font:inherit;font-weight:400;padding:0;border:0;background:none;color:#5b6475;text-decoration:underline;cursor:pointer">'  + (EN2 ? "Something not working on this page? Tell us" : "Un problème sur cette page ? Signalez-le") + '</button></p>' +
        '<div data-b="form" hidden style="margin-top:10px"><label style="display:block;font-weight:600;margin-bottom:4px" for="dm-bug-t">' + (EN2 ? "What happened? (optional)" : "Qu'est-ce qui s'est passé ? (facultatif)") + '</label>' +
        '<textarea id="dm-bug-t" rows="3" maxlength="500" style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:8px 10px;border:1px solid #c5ccd8;border-radius:10px" placeholder="' + (EN2 ? "e.g. the download button does nothing" : "Ex. : le bouton Télécharger ne fait rien") + '"></textarea>' +
        '<label style="display:block;font-weight:600;margin:8px 0 4px" for="dm-bug-m">' + (EN2 ? "Your e-mail, to be told when it is fixed (optional)" : "Votre e-mail pour être prévenu quand c'est réparé (facultatif)") + '</label>' +
        '<input id="dm-bug-m" type="email" autocomplete="email" style="width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:8px 10px;border:1px solid #c5ccd8;border-radius:10px">' +
        '<button type="button" data-b="envoyer" style="margin-top:10px;font:inherit;font-weight:700;padding:9px 18px;border-radius:999px;border:0;background:#172033;color:#fff;cursor:pointer">' + (EN2 ? "Send" : "Envoyer") + '</button></div>';
      var _zs = document.querySelectorAll("main .content"), zc = _zs[_zs.length - 1]; if (zc) zone = zc;
      var part = document.getElementById("dm-partage");
      if (part && part.parentNode) part.parentNode.insertBefore(d, part); else zone.appendChild(d);
      d.addEventListener("click", function (e) {
        var b = e.target.closest && e.target.closest("[data-b]"); if (!b) return;
        var k = b.getAttribute("data-b");
        if (k === "ouvrir") { var f = d.querySelector('[data-b="form"]'); f.hidden = !f.hidden; if (!f.hidden) d.querySelector("textarea").focus(); try { window.dmHit && window.dmHit("partage", "bug:ouvert"); } catch (x) {} }
        if (k === "envoyer") {
          b.disabled = true; b.textContent = EN2 ? "Sending..." : "Envoi...";
          fetch("https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-rappels", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "signaler", page: location.pathname, outil: "bouton-bug", erreur: "", message: d.querySelector("textarea").value, contact: d.querySelector("input").value }) })
            .then(function () { var fz = d.querySelector('[data-b="form"]'); fz.innerHTML = EN2 ? "✓ Thank you! It has been reported, we are looking into it." : "✓ Merci ! C'est signalé, nous regardons au plus vite."; })
            .catch(function () { b.disabled = false; b.textContent = EN2 ? "Send" : "Envoyer"; d.insertAdjacentHTML("beforeend", '<p style="margin:8px 0 0">' + (EN2 ? "Could not send. Write to contact@pdfdemarches.fr." : "L'envoi n'est pas parti. Écrivez à contact@pdfdemarches.fr.") + "</p>"); });
          try { window.dmHit && window.dmHit("partage", "bug:envoye"); } catch (x) {}
        }
      });
    };
    // 2) Demande d'avis après chaque réussite (PDF téléchargé, lettre, modèle, courrier IA, scan, envoi, dossier, calcul...).
    // window.dmAvis garde sa limite : une fois tous les 60 jours par appareil.
    var REUSSI = /^(cv:telecharge|lettre:telecharge|telecharge:|courrier-ia:(pdf|ok)|comprendre:ok|scan:pdf|envoi:cree|pack:fait|modele:|modifier:telecharge|sauvegarde:)/; // pas les calculateurs : le résultat s'affiche pendant la saisie, une fenêtre gênerait
    // 3) 7 déc 2026 (Jeremy) : faire revenir les gens. Après une réussite, si la demande d'avis a déjà été faite, on propose une fois par mois
    // la lettre des démarches (2 e-mails par mois), dans une petite carte en bas d'écran qui ne bloque rien.
    var revenir = function () {
      if (EN2 || document.getElementById("dm-rev")) return;
      try { if (localStorage.getItem("dm_nl_ok") || Date.now() - (+localStorage.getItem("dm_rev") || 0) < 30 * 864e5) return; localStorage.setItem("dm_rev", Date.now()); } catch (x) { return; }
      setTimeout(function () {
        if (document.querySelector("dialog[open]") || document.getElementById("dm-avis")) return; // pas deux fenêtres à la fois (le CV a déjà la sienne)
        var d = document.createElement("div"); d.id = "dm-rev"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "La lettre des démarches");
        d.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;margin:0 auto;max-width:440px;z-index:2147483000;background:#fff;color:#10204a;border-radius:16px;padding:16px;box-shadow:0 10px 40px rgba(16,32,74,.28);font-size:15px;line-height:1.4";
        d.innerHTML = '<button type="button" aria-label="Fermer" data-r="x" style="position:absolute;top:6px;right:8px;border:0;background:none;font-size:22px;color:#4f5a6e;cursor:pointer;padding:6px">×</button>' +
          '<p style="margin:0 0 4px;font-weight:700;font-size:16px">C\'est fait ✓ Une autre démarche bientôt ?</p><p style="margin:0 0 10px;color:#4f5a6e">Recevez <b>la lettre des démarches</b> : aides, dates à ne pas rater et astuces pour vos dossiers. 2 e-mails par mois au plus, désinscription en un clic.</p>' +
          '<form style="display:flex;gap:8px;flex-wrap:wrap"><input type="email" required autocomplete="email" placeholder="Votre e-mail" aria-label="Votre e-mail" style="flex:1 1 180px;font:inherit;font-size:16px;padding:9px 10px;border:1px solid #c5ccd8;border-radius:10px"><button type="submit" style="font:inherit;font-weight:700;padding:9px 16px;border-radius:999px;border:0;background:#17784A;color:#fff;cursor:pointer">Je m\'inscris</button></form><p data-r="m" style="margin:8px 0 0;font-size:14px"></p>';
        document.body.appendChild(d);
        try { window.dmHit && window.dmHit("lead", "revenir:vu"); } catch (x) {}
        d.querySelector('[data-r="x"]').onclick = function () { d.remove(); };
        d.querySelector("form").addEventListener("submit", function (e) {
          e.preventDefault(); var i = d.querySelector("input"), m = d.querySelector('[data-r="m"]'); m.textContent = "Envoi...";
          fetch("https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "nl_inscrire", email: i.value, src: ("apres:" + location.pathname).slice(0, 60) }) })
            .then(function (r) { return r.json(); }).then(function (j) {
              m.textContent = j.deja ? "Vous êtes déjà inscrit, merci !" : j.ok ? "Presque fini : cliquez sur le lien reçu par e-mail pour confirmer." : j.raison === "email" ? "Cette adresse e-mail ne semble pas valide." : "Oups, réessayez dans un instant.";
              if (j.ok || j.deja) { try { localStorage.setItem("dm_nl_ok", "1"); window.dmHit && window.dmHit("lead", "newsletter"); } catch (x) {} setTimeout(function () { d.remove(); }, 4000); }
            }).catch(function () { m.textContent = "Pas de connexion, réessayez."; });
        });
      }, 2500);
    };
    // 10 déc 2026 (Jeremy) : après le téléchargement d'un CV, une fois par semaine, on présente QR Code Gratuit (son autre site)
    var qrPromo = function () { return false; /* 16 déc 2026 : QR Code Gratuit fermé */
      if (EN2 || document.getElementById("dm-qr")) return false;
      try { if (Date.now() - (+localStorage.getItem("dm_qr") || 0) < 7 * 864e5) return false; localStorage.setItem("dm_qr", Date.now()); } catch (x) { return false; }
      setTimeout(function () {
        if (document.querySelector("dialog[open]") || document.getElementById("dm-avis") || document.getElementById("dm-rev")) return;
        var o = document.createElement("div"); o.id = "dm-qr"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "QR Code Gratuit");
        o.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(16,32,74,.55);display:flex;align-items:center;justify-content:center;padding:16px";
        var u = "https://qrcodegratuit.org/?src=pdfdemarches-cv";
        o.innerHTML = '<div style="position:relative;background:#fff;color:#10204a;border-radius:18px;max-width:400px;width:100%;padding:22px 20px 20px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.3);font-size:15px;line-height:1.45">' +
          '<button type="button" data-q="x" aria-label="Fermer" style="position:absolute;top:6px;right:8px;border:0;background:none;font-size:26px;color:#4f5a6e;cursor:pointer;padding:6px 10px">×</button>' +
          '<img src="/assets/qrcodegratuit-panda.png" alt="" width="88" height="88" style="border-radius:20px;display:block;margin:0 auto 10px">' +
          '<p style="margin:0 0 6px;font-weight:800;font-size:19px">Votre CV est prêt ✓</p>' +
          '<p style="margin:0 0 14px;color:#4f5a6e">Ajoutez-y un <b>QR code</b> vers votre LinkedIn ou votre portfolio : le recruteur le scanne et voit tout de suite votre profil. Gratuit, sans inscription, et il ne s\'arrête jamais.</p>' +
          '<a data-q="go" href="' + u + '" target="_blank" rel="noopener" style="display:block;background:#2f45e0;color:#fff;text-decoration:none;font-weight:700;border-radius:12px;padding:13px">Créer mon QR code gratuit</a>' +
          '<button type="button" data-q="x" style="margin-top:10px;border:0;background:none;color:#4f5a6e;font:inherit;cursor:pointer;text-decoration:underline">Non merci</button>' +
          '<p style="margin:8px 0 0;font-size:12px;color:#8a93a5">QR Code Gratuit, un autre site de l\'équipe PDF Démarches</p></div>';
        document.body.appendChild(o);
        try { window.dmHit && window.dmHit("partage", "qr-promo:vu"); } catch (x) {}
        var fermer = function () { o.remove(); document.removeEventListener("keydown", esc); };
        var esc = function (e) { if (e.key === "Escape") fermer(); };
        document.addEventListener("keydown", esc);
        o.addEventListener("click", function (e) { if (e.target === o) fermer(); });
        [].forEach.call(o.querySelectorAll('[data-q="x"]'), function (b) { b.onclick = fermer; });
        o.querySelector('[data-q="go"]').addEventListener("click", function () { try { window.dmHit && window.dmHit("partage", "qr-promo:clic"); } catch (x) {} setTimeout(fermer, 200); });
        o.querySelector('[data-q="go"]').focus();
      }, 2500);
      return true;
    };
    var brancher = function () {
      if (!window.dmHit || window.dmHit.__avis) return !!window.dmHit;
      var h = window.dmHit;
      window.dmHit = function (kind, target) { var r = h.apply(this, arguments); try { if (kind === "pdf" && REUSSI.test(String(target || ""))) { var dejaAvis = 0; try { dejaAvis = +localStorage.getItem("dm_avis") || 0; } catch (x) {} if (window.dmAvis) window.dmAvis(2500); else if (!(/^cv:telecharge/.test(String(target || "")) && qrPromo())) revenir(); } } catch (x) {} return r; };
      window.dmHit.__avis = true; return true;
    };
    // 4) 7 déc 2026 (Jeremy) : la rubrique Questions doit se voir partout (communauté).
    var ligne = function (html, id) {
      var l = document.getElementById("dm-aide-l"); if (!l || document.getElementById(id)) return;
      var li = document.createElement("li"); li.id = id; li.style.margin = "0 0 6px"; li.innerHTML = html; l.appendChild(li);
      li.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a"); if (a) { try { window.dmHit && window.dmHit("pdf", "aide:" + id + ":" + (a.getAttribute("href") || "")); } catch (x) {} } });
    };
    window.dmAvisMaj = function () { var e = document.getElementById("dm-av"); if (!e) return; var nx = e.nextSibling, l = e.parentNode; l.removeChild(e); try { poserAvis(); } catch (x) {} var n = document.getElementById("dm-av"); if (n && nx) l.insertBefore(n, nx); };
    var poserAidesLoc = function () {
      if (EN2) return; var ld = null; try { ld = JSON.parse(localStorage.getItem("dm_loc") || "null"); } catch (x) {}
      if (ld && ld.commune) ligne('🤝 <a href="/agences/#aides" style="font-weight:700;color:#172033">Les aides près de chez vous</a> : mairie, CCAS et département (' + String(ld.commune).replace(/</g, "&lt;") + ')', "dm-al");
    };
    var poserQuestion = function () {
      var P = location.pathname;
      if (EN2 || /^\/(questions|compte|mon-dossier|mes-documents|envoyer-des-documents|recuperer|r|newsletter|pack|en)(\/|$)/.test(P)) return;
      ligne('💬 <a href="/questions/#q-form" style="font-weight:700;color:#17784A">Posez votre question</a> : l\'IA vous répond tout de suite, les membres partagent leur expérience.', "dm-q");
    };
    // 5) 7 déc 2026 : lien vers les avis et adresses des accueils, sur les pages et guides de chaque administration.
    var poserAvis = function () {
      var P = location.pathname, M = [[/^\/(caf\/|guides\/[^/]*caf)/, "avis-caf", "Votre Caf : adresse, horaires et avis"], [/^\/(ameli\/|guides\/[^/]*(ameli|cpam))/, "avis-cpam", "Votre CPAM : adresse, horaires et avis"], [/^\/(france-travail\/|guides\/[^/]*france-travail)/, "avis-france-travail", "Votre agence France Travail : adresse, horaires et avis"], [/^\/(impots\/|guides\/[^/]*impot)/, "avis-centre-impots", "Votre centre des impôts : adresse, horaires et avis"], [/^\/(ants\/|anef-titre-de-sejour\/|guides\/[^/]*(ants|prefecture|titre-de-sejour))/, "avis-prefecture", "Votre préfecture : adresse, horaires et avis"]];
      if (EN2) return;
      for (var i = 0; i < M.length; i++) if (M[i][0].test(P)) {
        // 7 déc 2026 (soir) : si la personne a donné sa ville (page Agences), on affiche directement son accueil le plus proche.
        var DT = { "avis-caf": "caf", "avis-cpam": "cpam", "avis-france-travail": "france-travail", "avis-centre-impots": "impots", "avis-prefecture": "prefecture" }, ld = null;
        try { ld = JSON.parse(localStorage.getItem("dm_loc_data") || "null"); } catch (x) {}
        var ag = ld && ld.agences && ld.agences.filter(function (a) { return a.type === DT[M[i][1]]; })[0];
        if (ag && window.dmLoc) {
          var auj = window.dmLoc.aujourdhui(ag.horaires);
          ligne('📍 ' + M[i][2].split(" :")[0].replace(/^Votre /, "Votre ").replace(/(Caf|CPAM|agence France Travail)$/, "$1") + ' la plus proche : <a href="' + window.dmLoc.lien(ag) + '" style="font-weight:700;color:#172033">' + window.dmLoc.court(ag).replace(/</g, "&lt;") + '</a>, ' + String(ag.km).replace(".", ",") + ' km' + (auj ? '. ' + auj : ''), "dm-av");
        } else {
          ligne('📍 <a href="/' + M[i][1] + '/" style="font-weight:700;color:#172033">' + M[i][2] + '</a>' + (ld ? '' : ' (<a href="/agences/#dm-loc" style="color:#17784A">trouver la plus proche de chez moi</a>)'), "dm-av");
        }
        return;
      }
    };
    var go = function () { try { poserBug(); } catch (x) {} /* 10 déc 2026 : questions, avis des agences et aides locales retirés */ if (!brancher()) { var n = 0, t = setInterval(function () { if (brancher() || ++n > 40) clearInterval(t); }, 250); } };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  } catch (e) {}

  // 10 déc 2026 (Jeremy) : compteur public des lettres et CV créés (vrais chiffres, fonction dm_compteur)
  try {
    var cpt = function () {
      var c = document.getElementById("dm-compteur"); if (!c) return;
      fetch("https://txvrlvcxfnylnrpdrxtt.supabase.co/rest/v1/rpc/dm_compteur", { method: "POST", headers: { "content-type": "application/json", apikey: "sb_publishable_7aA-njoU5fU2ialO0ExwQQ_REHjAEIe" }, body: "{}" })
        .then(function (r) { return r.json(); }).then(function (j) {
          var l = +j.lettres || 0, v = +j.cv || 0; if (l + v < 1) return;
          var f = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f"); };
          c.innerHTML = "✓ <b>" + f(l + v) + "</b> documents déjà créés sur PDF Démarches"; /* 11 déc 2026 (Jeremy) : un seul total, sans le détail lettres / CV */
          c.hidden = false;
        }).catch(function () {});
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", cpt); else cpt();
  } catch (e) {}
})();
