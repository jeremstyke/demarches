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
    post({ a: 'poser', question: q, publier: document.getElementById('q-publier').checked, email: (document.getElementById('q-email') || {}).value || '' }).then(function (r) {
      btn.disabled = false;
      if (r.error) { st.textContent = ERR[r.error] || 'L’IA n’a pas pu répondre. Réessayez dans un instant.'; hit('question:erreur'); return; }
      st.textContent = '';
      if (r.hors_sujet) { res.innerHTML = '<div class="box">' + texteHtml(r.reponse) + '</div>'; res.hidden = false; return; }
      var pub = (r.publication === 'publiee' || r.publication === 'attente') ? '<p class="note">Merci : votre question, rendue anonyme, est publiée pour aider d’autres personnes. Elle apparaîtra dans la liste des questions d’ici une heure.</p>' : '';
      var liens = (r.liens || []).length ? '<h3>Pour aller plus loin</h3><div class="grid">' + r.liens.map(function (u) { return '<a class="card" href="' + esc(u.replace('https://pdfdemarches.fr', '')) + '"><b>' + esc(nomLien(u)) + '</b></a>'; }).join('') + '</div>' : '';
      res.innerHTML = '<div class="content q-rep"><h2>' + esc(r.titre) + '</h2>' + texteHtml(r.reponse) + liens + '<p class="note">Réponse rédigée par l’IA à partir des sites officiels. Elle vous oriente mais ne remplace pas l’avis de l’organisme.</p>' + pub + '</div>';
      res.hidden = false;
      res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      hit('question:repondue');
      if (window.dmAvis) window.dmAvis(9000, 'Votre question a sa réponse');
    });
  });

  // 7 déc 2026 (Jeremy) : pour répondre, il faut être connecté au compte (jeton dm_s).
  function jeton() { try { return localStorage.getItem('dm_s') || ''; } catch (e) { return ''; } }
  var t = document.getElementById('t-form');
  if (t && !jeton()) { var bt0 = t.querySelector('button'); bt0.textContent = 'Se connecter pour répondre'; }
  if (t) t.addEventListener('submit', function (e) {
    e.preventDefault();
    var ta = t.querySelector('textarea'), st = t.querySelector('.status'), btn = t.querySelector('button');
    if (!jeton()) { try { sessionStorage.setItem('dm_q_brouillon', ta.value); } catch (x) {} location.href = '/compte/?retour=' + encodeURIComponent(location.pathname + '#temoignages'); return; }
    if (ta.value.trim().length < 20) { st.textContent = 'Écrivez un peu plus (20 caractères au moins).'; return; }
    btn.disabled = true; st.textContent = 'Envoi...';
    post({ a: 'temoigner', slug: t.getAttribute('data-slug'), texte: ta.value.trim(), s: jeton() }).then(function (r) {
      btn.disabled = false;
      if (r.error === 'connexion') { st.innerHTML = 'Votre connexion a expiré. <a href="/compte/?retour=' + encodeURIComponent(location.pathname) + '">Reconnectez-vous</a>.'; return; }
      if (r.ok) { ta.value = ''; try { sessionStorage.removeItem('dm_q_brouillon'); } catch (x) {} st.textContent = 'Merci ! Votre réponse est publiée (sous « Un membre ») : elle apparaîtra sur la page dans l’heure.'; hit('question:temoignage'); }
      else if (r.raison === 'refuse') st.textContent = 'Votre message n’a pas pu être accepté : racontez votre propre expérience sur cette démarche, sans lien ni publicité.';
      else st.textContent = ERR[r.error] || 'Envoi impossible pour le moment. Réessayez plus tard.';
    });
  });

  // Brouillon gardé pendant la connexion
  if (t) { try { var br = sessionStorage.getItem('dm_q_brouillon'); if (br && jeton()) t.querySelector('textarea').value = br; } catch (x) {} }
  // « Ça m'arrive aussi »
  var moi = document.querySelector('.q-moi');
  if (moi) {
    var k = 'dm_q_moi_' + moi.getAttribute('data-slug'), deja = false; try { deja = !!localStorage.getItem(k); } catch (x) {}
    if (deja) moi.disabled = true;
    moi.addEventListener('click', function () {
      if (moi.disabled) return; moi.disabled = true; try { localStorage.setItem(k, '1'); } catch (x) {}
      post({ a: 'moi_aussi', slug: moi.getAttribute('data-slug') }).then(function (r) { if (r && r.n) moi.querySelector('.q-moi-n').textContent = r.n; hit('question:moi-aussi'); });
    });
  }
  // Réponse de l'IA pas encore dans la page statique : on la va chercher en direct.
  var rep = document.getElementById('reponse');
  if (rep && moi && rep.nextElementSibling && /prépare sa réponse/.test(rep.nextElementSibling.textContent)) {
    fetch(API + '?a=liste').then(function (r) { return r.json(); }).then(function (j) {
      var q = (j.questions || []).filter(function (x) { return x.slug === moi.getAttribute('data-slug'); })[0];
      if (q && q.reponse) rep.nextElementSibling.outerHTML = '<p class="actu-meta">Réponse de l’IA, à partir des sites officiels.</p>' + texteHtml(q.reponse);
    }).catch(function () {});
  }
})();
