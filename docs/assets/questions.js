// Rubrique « Questions sur vos démarches » (5 déc 2026) : pose d'une question (réponse de l'IA tout de suite)
// et ajout d'un témoignage sous une question publiée. Les deux passent par la fonction Supabase dm-questions.
(function () {
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-questions';
  function hit(n) { try { window.dmHit && window.dmHit('pdf', n); } catch (e) {} }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function texteHtml(t) {
    return String(t || '').split(/\n\s*\n/).map(function (bloc) {
      var l = bloc.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (l.length && l.every(function (x) { return /^- /.test(x); })) return '<ul>' + l.map(function (x) { return '<li>' + esc(x.slice(2)) + '</li>'; }).join('') + '</ul>';
      return l.map(function (x) { return /^- /.test(x) ? '<li>' + esc(x.slice(2)) + '</li>' : '<p>' + esc(x) + '</p>'; }).join('').replace(/(<li>.*?<\/li>)+/g, '<ul>$&</ul>');
    }).join('');
  }
  function nomLien(u) {
    var p = u.replace('https://pdfdemarches.fr/', '').replace(/\/$/, '').split('/');
    var n = p[p.length - 1].replace(/-/g, ' ');
    var t = p[0] === 'modeles' ? 'Modèle : ' : p[0] === 'guides' ? 'Guide : ' : '';
    n = n.replace(/\b(caf|mdph|apl|ants|cpam|urssaf|msa|rsa|aah|cerfa)\b/g, function (x) { return x.toUpperCase(); });
    return t + n.charAt(0).toUpperCase() + n.slice(1);
  }
  function post(corps) {
    return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) })
      .then(function (r) { return r.json().catch(function () { return { error: 'ia' }; }); })
      .catch(function () { return { error: 'reseau' }; });
  }
  var ERR = { court: 'Votre question est trop courte : décrivez un peu votre situation.', limite: 'Vous avez déjà posé 3 questions aujourd’hui. Revenez demain.', plein: 'Beaucoup de questions aujourd’hui : revenez demain.', reseau: 'Connexion impossible. Vérifiez votre réseau et réessayez.' };

  var f = document.getElementById('q-form');
  if (f) f.addEventListener('submit', function (e) {
    e.preventDefault();
    var ta = document.getElementById('q-texte'), st = document.getElementById('q-status'), btn = f.querySelector('button'), res = document.getElementById('q-res');
    var q = ta.value.trim();
    if (q.length < 15) { st.textContent = ERR.court; return; }
    btn.disabled = true; res.hidden = true;
    st.textContent = 'L’IA vérifie les règles sur les sites officiels. Cela prend environ 30 secondes...';
    hit('question:posee');
    post({ a: 'poser', question: q, publier: document.getElementById('q-publier').checked }).then(function (r) {
      btn.disabled = false;
      if (r.error) { st.textContent = ERR[r.error] || 'L’IA n’a pas pu répondre. Réessayez dans un instant.'; hit('question:erreur'); return; }
      st.textContent = '';
      if (r.hors_sujet) { res.innerHTML = '<div class="box">' + texteHtml(r.reponse) + '</div>'; res.hidden = false; return; }
      var pub = r.publication === 'attente' ? '<p class="note">Merci : votre question, rendue anonyme, sera relue puis publiée pour aider d’autres personnes.</p>' : '';
      var liens = (r.liens || []).length ? '<h3>Pour aller plus loin</h3><div class="grid">' + r.liens.map(function (u) { return '<a class="card" href="' + esc(u.replace('https://pdfdemarches.fr', '')) + '"><b>' + esc(nomLien(u)) + '</b></a>'; }).join('') + '</div>' : '';
      res.innerHTML = '<div class="content q-rep"><h2>' + esc(r.titre) + '</h2>' + texteHtml(r.reponse) + liens + '<p class="note">Réponse rédigée par l’IA à partir des sites officiels. Elle vous oriente mais ne remplace pas l’avis de l’organisme.</p>' + pub + '</div>';
      res.hidden = false;
      res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      hit('question:repondue');
      if (window.dmAvis) window.dmAvis(9000, 'Votre question a sa réponse');
    });
  });

  var t = document.getElementById('t-form');
  if (t) t.addEventListener('submit', function (e) {
    e.preventDefault();
    var ta = t.querySelector('textarea'), st = t.querySelector('.status'), btn = t.querySelector('button');
    if (ta.value.trim().length < 20) { st.textContent = 'Racontez un peu plus votre expérience (20 caractères au moins).'; return; }
    btn.disabled = true; st.textContent = 'Envoi...';
    post({ a: 'temoigner', slug: t.getAttribute('data-slug'), texte: ta.value.trim() }).then(function (r) {
      btn.disabled = false;
      if (r.ok) { ta.value = ''; st.textContent = 'Merci ! Votre témoignage, rendu anonyme, sera relu puis publié.'; hit('question:temoignage'); }
      else if (r.raison === 'refuse') st.textContent = 'Votre message n’a pas pu être accepté : racontez votre propre expérience sur cette démarche, sans lien ni publicité.';
      else st.textContent = ERR[r.error] || 'Envoi impossible pour le moment. Réessayez plus tard.';
    });
  });
})();
