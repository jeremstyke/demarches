/* Avis sur les accueils Caf (7 déc 2026). Pour publier un avis, il faut être connecté au compte (jeton dm_s). */
(function () {
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-questions';
  var st = document.createElement('style');
  st.textContent = '.av-et{color:#E8A317;letter-spacing:1px}.av-moy{font-size:1.15rem;margin:.4rem 0 1rem}.av-autres{columns:2 220px;padding-left:1.1rem}.av-autres li{margin:.2rem 0;break-inside:avoid}.av-autres small{color:#4f5a6e}.av-dep[hidden]{display:none}#av-form select{display:block;width:100%;font:inherit;font-size:16px;padding:8px;border:1px solid #c5ccd8;border-radius:10px;margin-top:4px}';
  document.head.appendChild(st);
  function hit(t) { try { window.dmHit && window.dmHit('pdf', t); } catch (e) {} }
  function jeton() { try { return localStorage.getItem('dm_s') || ''; } catch (e) { return ''; } }

  // Recherche sur la page /avis-caf/
  var q = document.getElementById('av-cherche');
  if (q) q.addEventListener('input', function () {
    var v = q.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    [].forEach.call(document.querySelectorAll('.av-dep'), function (s) {
      var dep = (s.getAttribute('data-dep') || '').normalize('NFD').replace(/[̀-ͯ]/g, ''), any = false;
      [].forEach.call(s.querySelectorAll('li'), function (li) {
        var ok = !v || dep.indexOf(v) >= 0 || li.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').indexOf(v) >= 0;
        li.hidden = !ok; if (ok) any = true;
      });
      s.hidden = !any;
    });
  });

  var f = document.getElementById('av-form');
  if (!f) return;
  var btn = f.querySelector('button'), msg = f.querySelector('.status'), slug = f.getAttribute('data-slug'), typ = f.getAttribute('data-type') || 'caf', dir = f.getAttribute('data-dir') || 'avis-caf';
  if (!jeton()) btn.textContent = 'Se connecter pour donner mon avis';
  try { var br = JSON.parse(sessionStorage.getItem('dm_av_brouillon') || 'null'); if (br && br.slug === slug && jeton()) { Object.keys(br.v).forEach(function (k) { if (f.elements[k]) f.elements[k].value = br.v[k]; }); } } catch (e) {}
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = {}; ['note_globale', 'note_accueil', 'note_telephone', 'delai', 'texte'].forEach(function (k) { v[k] = f.elements[k] ? f.elements[k].value : ''; });
    if (!jeton()) {
      try { sessionStorage.setItem('dm_av_brouillon', JSON.stringify({ slug: slug, v: v })); } catch (x) {}
      location.href = '/compte/?retour=' + encodeURIComponent('/' + dir + '/' + slug + '/#avis'); return;
    }
    if (!v.note_globale) { msg.textContent = 'Choisissez au moins une note globale.'; return; }
    if (v.texte.trim() && v.texte.trim().length < 20) { msg.textContent = 'Écrivez un peu plus (20 caractères au moins), ou laissez le texte vide.'; return; }
    btn.disabled = true; msg.textContent = v.texte.trim() ? 'Envoi... (l\'IA vérifie qu\'il n\'y a ni nom ni numéro)' : 'Envoi...';
    v.a = 'avis_agence'; v.slug = slug; v.type = typ; v.s = jeton();
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(v) }).then(function (r) { return r.json(); }).then(function (r) {
      btn.disabled = false;
      if (r.error === 'connexion') { msg.innerHTML = 'Votre connexion a expiré. <a href="/compte/?retour=' + encodeURIComponent('/' + dir + '/' + slug + '/') + '">Reconnectez-vous</a>.'; return; }
      if (r.error === 'deja') { msg.textContent = 'Vous avez déjà donné votre avis sur cet accueil. Merci !'; return; }
      if (r.error === 'limite') { msg.textContent = 'Trop d\'avis envoyés aujourd\'hui depuis cette connexion. Réessayez demain.'; return; }
      if (r.ok === false) { msg.textContent = 'Votre texte n\'a pas pu être publié (insultes, publicité ou informations personnelles). Reformulez-le.'; return; }
      if (!r.ok) { msg.textContent = 'Oups, l\'envoi n\'a pas marché. Réessayez dans un instant.'; return; }
      try { sessionStorage.removeItem('dm_av_brouillon'); } catch (x) {}
      f.reset(); msg.textContent = 'Merci ! Votre avis est publié sous « Un membre ». Il apparaîtra sur la page dans l\'heure.';
      hit('avis-agence:' + typ);
    }).catch(function () { btn.disabled = false; msg.textContent = 'Pas de connexion, réessayez.'; });
  });
})();
