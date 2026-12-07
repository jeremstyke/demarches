/* 7 déc 2026 (Jeremy : « le site devrait géolocaliser les gens pour les aider »).
   La position n'est demandée que si la personne clique sur « Me localiser » (ou elle tape son code postal).
   On garde seulement la commune et ses coordonnées sur son appareil (localStorage), rien chez nous.
   - #dm-loc (page /agences/ et pages d'avis) : agences les plus proches + aides locales.
   - window.dmLoc : utilisé par consent.js pour afficher « Votre Caf la plus proche » sur les pages. */
(function () {
  if (window.dmLoc) return;
  var API = "https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-proches", GEO = "https://geo.api.gouv.fr/communes";
  var K = "dm_loc", KD = "dm_loc_data";
  var TYPES = { caf: ["Caf", "avis-caf", "👨‍👩‍👧"], cpam: ["CPAM", "avis-cpam", "🩺"], "france-travail": ["France Travail", "avis-france-travail", "💼"], impots: ["Centre des impôts", "avis-centre-impots", "💶"], prefecture: ["Préfecture", "avis-prefecture", "🏛️"] };
  var JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  function lire(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function ecrire(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hit(t) { try { window.dmHit && window.dmHit("pdf", t); } catch (e) {} }
  function h(v) { if (!v) return ""; var p = v.split(":"); return +p[0] + "h" + (p[1] !== "00" ? p[1] : ""); }
  function aujourdhui(hor) {
    if (!hor || !hor.length) return "";
    var d = new Date().getDay(), out = null, com = "";
    hor.forEach(function (x) {
      var a = JOURS.indexOf(x.nom_jour_debut), b = JOURS.indexOf(x.nom_jour_fin || x.nom_jour_debut);
      if (a < 0) return; if (b < 0) b = a;
      if (a <= b ? (d >= a && d <= b) : (d >= a || d <= b)) {
        out = [x.valeur_heure_debut_1 && h(x.valeur_heure_debut_1) + "-" + h(x.valeur_heure_fin_1), x.valeur_heure_debut_2 && h(x.valeur_heure_debut_2) + "-" + h(x.valeur_heure_fin_2)].filter(Boolean).join(", ");
        if (/rendez-vous/i.test(x.commentaire || "")) com = " (sur rendez-vous)";
      }
    });
    return out ? "Aujourd'hui : " + out + com : "Fermé aujourd'hui";
  }
  function court(a) {
    var T = TYPES[a.type] || [a.type];
    if (a.type === "france-travail") return "France Travail " + (a.commune || "");
    if (a.type === "impots") return "Impôts " + (a.commune || "");
    if (a.type === "prefecture") return a.nom.replace(/^Préfecture - /, "Préfecture ").replace(/^Sous-préfecture - /, "Sous-préfecture ");
    return T[0] + " " + (a.commune || "");
  }
  function lienAgence(a) { var T = TYPES[a.type]; return T ? "/" + T[1] + "/" + a.slug + "/" : "#"; }

  function charger(loc, force) {
    var d = lire(KD);
    if (!force && d && d.insee === loc.insee && Date.now() - d.t < 7 * 864e5) return Promise.resolve(d);
    return fetch(API + "?lat=" + loc.lat + "&lng=" + loc.lng + "&insee=" + encodeURIComponent(loc.insee)).then(function (r) { return r.json(); }).then(function (r) {
      if (!r || !r.agences) throw 0;
      var v = { insee: loc.insee, t: Date.now(), agences: r.agences, local: r.local };
      ecrire(KD, v); return v;
    });
  }
  function choisir(c) {
    var loc = { insee: c.code, commune: c.nom, cp: (c.codesPostaux || [])[0] || "", lat: c.centre.coordinates[1], lng: c.centre.coordinates[0], t: Date.now() };
    ecrire(K, loc); ecrire(KD, null); return loc;
  }
  function parPosition() {
    return new Promise(function (ok, ko) {
      if (!navigator.geolocation) return ko("geo");
      navigator.geolocation.getCurrentPosition(function (p) {
        fetch(GEO + "?lat=" + p.coords.latitude + "&lon=" + p.coords.longitude + "&fields=nom,code,codesPostaux,centre&format=json").then(function (r) { return r.json(); }).then(function (l) {
          if (!l || !l[0]) return ko("hors");
          var loc = choisir(l[0]); loc.lat = p.coords.latitude; loc.lng = p.coords.longitude; ecrire(K, loc); ok(loc);
        }).catch(function () { ko("reseau"); });
      }, function () { ko("refus"); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
    });
  }
  function parCP(cp) {
    return fetch(GEO + "?codePostal=" + encodeURIComponent(cp) + "&fields=nom,code,codesPostaux,centre&format=json").then(function (r) { return r.json(); });
  }
  window.dmLoc = { get: function () { return lire(K); }, data: function () { return lire(KD); }, charger: charger, aujourdhui: aujourdhui, court: court, lien: lienAgence, TYPES: TYPES, oublier: function () { ecrire(K, null); ecrire(KD, null); } };

  // ---------- Bloc « Près de chez vous » ----------
  var st = document.createElement("style");
  st.textContent = "#dm-loc{margin:18px 0 26px;padding:16px 18px;border:1px solid #d9dfe8;border-radius:16px;background:#fff}" +
    "#dm-loc h2{margin:0 0 4px;font-size:1.15rem}#dm-loc .dl-f{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#dm-loc .dl-f[hidden]{display:none}" +
    "#dm-loc input{flex:1 1 140px;min-width:0;font:inherit;font-size:16px;padding:9px 12px;border:1px solid #c5ccd8;border-radius:10px}" +
    "#dm-loc button{font:inherit;font-weight:700;padding:9px 14px;border-radius:999px;cursor:pointer}" +
    "#dm-loc .dl-go{border:0;background:#17784A;color:#fff}#dm-loc .dl-ou{border:1px solid #c5ccd8;background:#fff;color:#172033}" +
    "#dm-loc .dl-st{margin:8px 0 0;color:#4f5a6e;font-size:14px}#dm-loc ul{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:8px}" +
    "#dm-loc li a{display:grid;grid-template-columns:2rem 1fr;column-gap:10px;padding:10px 12px;border:1px solid #e2e6ee;border-radius:12px;text-decoration:none;color:#172033}" +
    "#dm-loc li a:hover{border-color:#17784A}#dm-loc .dl-i{grid-row:span 3;font-size:1.4rem;line-height:1.2}#dm-loc li small{color:#4f5a6e;font-size:13px}" +
    "#dm-loc .dl-ok{color:#17784A;font-weight:600}#dm-loc h3{margin:16px 0 0;font-size:1rem}#dm-loc .dl-chg{background:none;border:0;padding:0;color:#17784A;text-decoration:underline;font-weight:600}";
  document.head.appendChild(st);

  function rendu(z, d, loc, filtre) {
    var ag = d.agences.filter(function (a) { return !filtre || a.type === filtre; });
    var vus = {}, lis = "";
    ag.forEach(function (a) {
      if (!filtre && vus[a.type]) return; vus[a.type] = 1;
      var T = TYPES[a.type] || ["", "", "📍"], auj = aujourdhui(a.horaires);
      lis += '<li><a href="' + lienAgence(a) + '"><span class="dl-i" aria-hidden="true">' + T[2] + '</span><b>' + esc(court(a)) + '</b><small>' + esc([a.adresse, a.commune].filter(Boolean).join(", ")) + ' · ' + String(a.km).replace(".", ",") + ' km</small>' +
        (auj ? '<small class="' + (/Fermé/.test(auj) ? "" : "dl-ok") + '">' + esc(auj) + '</small>' : "") + "</a></li>";
    });
    var L = d.local || {}, aides = "";
    function aide(x, i, quoi) {
      if (!x) return "";
      return '<li><a href="' + esc(x.site || ("tel:" + (x.tel || "").replace(/\s/g, ""))) + '"' + (x.site ? ' target="_blank" rel="noopener"' : "") + '><span class="dl-i" aria-hidden="true">' + i + '</span><b>' + esc(x.nom.replace(/ - /, " de ").replace(/^Centre communal d'action sociale \(CCAS\) de/, "CCAS de")) + '</b><small>' + esc(quoi) + '</small><small>' + esc([x.adresse, x.tel].filter(Boolean).join(" · ")) + "</small></a></li>";
    }
    if (!filtre) {
      aides = aide(L.ccas, "🤝", "Aides de la commune : secours, colis, aides au chauffage, accompagnement") + aide(L.mairie, "🏠", "Papiers, état civil, aides et services de la commune") +
        aide(L.cd, "🗺️", "RSA, APA, PCH, aides aux familles et au logement du département") + aide(L.cr, "🚆", "Transports, formation, aides aux jeunes de la région");
    }
    z.querySelector(".dl-r").innerHTML = '<p class="dl-st">Près de <b>' + esc(loc.commune) + "</b>" + (loc.cp ? " (" + esc(loc.cp) + ")" : "") + ' · <button type="button" class="dl-chg" data-a="chg">changer</button></p>' +
      (lis ? "<h3>" + (filtre ? "Les plus proches de chez vous" : "Vos agences les plus proches") + "</h3><ul>" + lis + "</ul>" : "") +
      (aides ? '<h3 id="aides">Les aides près de chez vous</h3><ul>' + aides + "</ul>" : "");
    z.querySelector(".dl-f").hidden = true;
  }
  function monter(z) {
    var filtre = z.getAttribute("data-type") || "";
    var T = TYPES[filtre];
    z.innerHTML = '<h2>' + (T ? "Votre " + T[0] + " la plus proche" : "Près de chez vous") + '</h2><p style="margin:0;color:#4f5a6e">' +
      (T ? "Trouvez l'accueil le plus proche, ses horaires du jour et les avis." : "Vos agences les plus proches (Caf, CPAM, France Travail, impôts, préfecture) et les aides de votre commune et de votre département.") + "</p>" +
      '<form class="dl-f"><input name="cp" inputmode="numeric" autocomplete="postal-code" pattern="[0-9]{5}" maxlength="5" placeholder="Code postal" aria-label="Code postal"><button class="dl-go">Voir</button><button type="button" class="dl-ou" data-a="geo">📍 Me localiser</button></form><div class="dl-r"></div>';
    var f = z.querySelector("form"), r = z.querySelector(".dl-r");
    function erreur(t) { r.innerHTML = '<p class="dl-st">' + t + "</p>"; f.hidden = false; }
    function afficher(loc) {
      r.innerHTML = '<p class="dl-st">Recherche autour de ' + esc(loc.commune) + "...</p>";
      charger(loc).then(function (d) { rendu(z, d, loc, filtre); }).catch(function () { erreur("La recherche n'a pas marché. Réessayez dans un instant."); });
    }
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var cp = f.cp.value.trim();
      if (!/^\d{5}$/.test(cp)) return erreur("Tapez un code postal à 5 chiffres.");
      hit("loc:cp"); r.innerHTML = '<p class="dl-st">Recherche...</p>';
      parCP(cp).then(function (l) {
        if (!l || !l.length) return erreur("Ce code postal n'existe pas.");
        if (l.length === 1) return afficher(choisir(l[0]));
        r.innerHTML = '<p class="dl-st">Quelle commune ?</p><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">' + l.map(function (c, i) { return '<button type="button" class="dl-ou" data-c="' + i + '">' + esc(c.nom) + "</button>"; }).join("") + "</div>";
        r.onclick = function (e) { var b = e.target.closest("[data-c]"); if (b) { r.onclick = null; afficher(choisir(l[+b.getAttribute("data-c")])); } };
      }).catch(function () { erreur("Pas de connexion, réessayez."); });
    });
    z.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-a]"); if (!b) return;
      if (b.getAttribute("data-a") === "chg") { window.dmLoc.oublier(); r.innerHTML = ""; f.hidden = false; f.cp.value = ""; f.cp.focus(); hit("loc:changer"); }
      if (b.getAttribute("data-a") === "geo") {
        hit("loc:geo"); r.innerHTML = '<p class="dl-st">Localisation...</p>';
        parPosition().then(afficher).catch(function (k) { erreur(k === "refus" ? "Localisation refusée. Tapez plutôt votre code postal." : k === "hors" ? "Position hors de France. Tapez votre code postal." : "La localisation n'a pas marché. Tapez votre code postal."); });
      }
      var a = e.target.closest && e.target.closest("a"); if (a) hit("loc:clic:" + (a.getAttribute("href") || "").slice(0, 60));
    });
    var loc = lire(K); if (loc) afficher(loc);
  }
  function go() {
    var z = document.getElementById("dm-loc");
    var m = location.pathname.match(/^\/(avis-caf|avis-cpam|avis-france-travail|avis-centre-impots|avis-prefecture)\/$/);
    if (!z && m) {
      var lead = document.querySelector("main .lead");
      if (lead) { z = document.createElement("div"); z.id = "dm-loc"; for (var t in TYPES) if (TYPES[t][1] === m[1]) z.setAttribute("data-type", t); lead.parentNode.insertBefore(z, lead.nextSibling); }
    }
    if (z) monter(z);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  try { window.dmAvisMaj && window.dmAvisMaj(); } catch (e) {}
})();
