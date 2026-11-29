/* PDF Démarches : « Comprendre un courrier reçu » (29 nov 2026). Même achat que le Courrier IA (Gumroad snwwwm, 1,99 € TTC, 3 utilisations pendant 24 h). */
(function () {
  'use strict';
  var API = 'https://cvlibre-ai-production.up.railway.app/comprendre', DM_API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack', GR = 'https://jeremstyke.gumroad.com/l/snwwwm';
  var SK = 'dm_ia_sit_comprendre', PK = 'dm_ia_pend_comprendre', RK = 'dm_cmp_res';
  var LIENS = { caf: 'contacter-la-caf', ameli: 'contacter-ameli', 'france-travail': 'contacter-france-travail', impots: 'contacter-les-impots', 'assurance-retraite': 'contacter-assurance-retraite', ants: 'contacter-ants', urssaf: 'contacter-urssaf', msa: 'contacter-la-msa', mdph: 'contacter-la-mdph' };
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lsGet(k) { try { var o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && Date.now() - o.at < 1728e5) return o.v; } catch (e) {} return null; }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), v: v })); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function tok() { var t = null; try { t = localStorage.getItem('dm_ia_t'); } catch (e) {} if (!t || !/^[A-Za-z0-9]{20,64}$/.test(t)) { var a = new Uint8Array(16); crypto.getRandomValues(a); t = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').replace(/[^a-z0-9]/g, 'x'); try { localStorage.setItem('dm_ia_t', t); } catch (e) {} } return t; }
  function check() { return fetch(DM_API + '?p=courrier&t=' + encodeURIComponent(tok()), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { paye: false }; }); }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'comprendre:' + t); } catch (e) {} }

  function mount(root) {
    var ta = el('textarea', { rows: '9', class: 'cmp-txt', 'aria-label': 'Texte du courrier reçu', placeholder: 'Collez ou recopiez ici le texte du courrier : l\'organisme, la date, les montants, les délais... Vous pouvez masquer votre nom et vos numéros.' });
    var q = el('input', { type: 'text', class: 'cmp-q', maxlength: '300', 'aria-label': 'Votre question', placeholder: 'Facultatif : votre question (exemple : est-ce que je peux contester ?)' });
    var btn = el('button', { type: 'button', class: 'go ia-go' }, 'Expliquer mon courrier');
    var pay = el('a', { href: GR + '?wanted=true&dm=' + encodeURIComponent(tok()) + '&pack=comprendre', class: 'go ia-go ia-pay off', target: '_blank', rel: 'noopener' }, 'Payer 1,99 € et comprendre mon courrier');
    var msg = el('p', { class: 'ia-m', role: 'status' }), out = el('div', { class: 'cmp-out', 'aria-live': 'polite' });
    root.innerHTML = '';
    root.appendChild(el('label', { class: 'ff' }, '<span>Le texte du courrier</span>')).appendChild(ta);
    root.appendChild(el('label', { class: 'ff' }, '<span>Votre question (facultatif)</span>')).appendChild(q);
    root.appendChild(btn); root.appendChild(pay); root.appendChild(msg);
    root.appendChild(el('p', { class: 'privacy' }, '🔒 Le texte est envoyé à notre service d\'IA uniquement pour l\'explication : il n\'est ni conservé ni revendu. 1,99 € TTC, jusqu\'à 3 explications ou lettres pendant 24 h sur cet appareil.'));
    root.appendChild(out);
    btn.style.display = 'none';
    var s0 = lsGet(SK); if (s0) { ta.value = s0.t || ''; q.value = s0.q || ''; }
    function save() { lsSet(SK, { t: ta.value, q: q.value }); }
    ta.addEventListener('input', function () { save(); pay.classList.toggle('off', !ok()); });
    q.addEventListener('input', save);
    function ok() { return ta.value.trim().length >= 80; }
    pay.classList.toggle('off', !ok());
    var paid = false, polling = false;
    function state(j) {
      paid = !!(j.paye && j.reste > 0);
      btn.style.display = paid ? '' : 'none'; pay.style.display = paid ? 'none' : '';
      if (j.paye && !j.reste) msg.textContent = 'Vous avez utilisé vos 3 utilisations. Un nouvel achat en redonne 3.';
      else if (paid) msg.textContent = 'Il vous reste ' + j.reste + ' utilisation' + (j.reste > 1 ? 's' : '') + '.';
    }
    function li(a) { return a && a.length ? '<ul>' + a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }
    function show(r) {
      if (r.hors_sujet) { out.innerHTML = '<p class="cmp-warn">' + esc(r.resume) + '</p>'; return; }
      var u = { forte: ['À traiter vite', 'cmp-u3'], moyenne: ['À traiter sans attendre', 'cmp-u2'], faible: ['Pour information', 'cmp-u1'] }[r.urgence] || ['', ''];
      var h = '<div class="cmp-card"><p class="cmp-badge ' + u[1] + '">' + u[0] + '</p><h2>' + esc(r.type || 'Votre courrier') + '</h2>' + (r.organisme ? '<p class="cmp-org">De : ' + esc(r.organisme) + '</p>' : '');
      h += '<p class="cmp-res">' + esc(r.resume) + '</p>';
      if (r.echeance) h += '<p class="cmp-date">📅 <b>' + esc(r.echeance) + '</b></p>';
      if (r.points && r.points.length) h += '<h3>Ce que dit le courrier</h3>' + li(r.points);
      if (r.a_faire && r.a_faire.length) h += '<h3>Ce que vous pouvez faire</h3><ol>' + r.a_faire.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
      if (r.a_verifier && r.a_verifier.length) h += '<h3>À vérifier</h3>' + li(r.a_verifier);
      if (LIENS[r.code]) h += '<p>👉 <a href="/guides/' + LIENS[r.code] + '/">Comment contacter ' + esc(r.organisme || 'cet organisme') + '</a></p>';
      h += '</div>';
      if (r.reponse) {
        var txt = (r.reponse.objet ? 'Objet : ' + r.reponse.objet + '\n\n' : '') + r.reponse.paragraphes.join('\n\n');
        h += '<div class="cmp-card"><h3>Une réponse prête à envoyer</h3><p>Relisez-la et complétez ce qui est entre crochets.</p><textarea class="cmp-rep" rows="14" aria-label="Réponse proposée">' + esc(txt) + '</textarea><button type="button" class="go cmp-copy">Copier la réponse</button></div>';
      }
      h += '<p class="calc-note">Explication générale rédigée par une IA à partir du texte fourni : elle peut se tromper et ne remplace pas l\'avis d\'un professionnel. En cas de doute, contactez l\'organisme ou un point-justice.</p>';
      out.innerHTML = h;
      var c = out.querySelector('.cmp-copy'); if (c) c.onclick = function () { var t = out.querySelector('.cmp-rep'); try { navigator.clipboard.writeText(t.value).then(function () { c.textContent = '✓ Copiée'; }); } catch (e) { t.select(); document.execCommand('copy'); c.textContent = '✓ Copiée'; } };
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    var r0 = lsGet(RK); if (r0) show(r0);
    function go() {
      if (!ok()) { msg.textContent = 'Collez le texte du courrier (au moins quelques lignes).'; ta.focus(); return; }
      btn.disabled = true; msg.textContent = '⏳ L\'IA lit votre courrier (environ 20 secondes)...'; hit('demande');
      fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: tok(), texte: ta.value, question: q.value }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          btn.disabled = false; lsDel(PK);
          if (j.resume) { lsSet(RK, j); show(j); hit(j.hors_sujet ? 'hors-sujet' : 'ok'); state({ paye: true, reste: j.reste }); if (j.hors_sujet) msg.textContent = 'Cette utilisation ne vous a pas été décomptée.'; return; }
          hit('erreur');
          msg.textContent = j.error === 'court' ? 'Collez le texte du courrier (au moins quelques lignes).' : j.error === 'epuise' ? 'Vous avez utilisé vos 3 utilisations. Un nouvel achat en redonne 3.' : j.error === 'paiement' ? 'Paiement non trouvé ou expiré (24 h).' : 'Le service est momentanément indisponible, réessayez dans une minute : rien n\'a été décompté.';
          check().then(state);
        }).catch(function () { btn.disabled = false; msg.textContent = 'Pas de connexion, réessayez.'; });
    }
    btn.onclick = go;
    function poll(n) {
      if (n > 225) { polling = false; lsDel(PK); msg.textContent = 'Paiement non reçu pour l\'instant. Si vous avez payé, rechargez la page.'; return; }
      check().then(function (j) { if (j.paye && j.reste > 0) { polling = false; state(j); hit('paye'); go(); } else setTimeout(function () { poll(n + 1); }, 4000); });
    }
    function quick() { if (polling && document.visibilityState !== 'hidden') check().then(function (j) { if (polling && j.paye && j.reste > 0) { polling = false; state(j); hit('paye'); go(); } }); }
    document.addEventListener('visibilitychange', quick); window.addEventListener('focus', quick);
    pay.addEventListener('click', function (e) {
      if (!ok()) { e.preventDefault(); msg.textContent = 'Collez d\'abord le texte du courrier.'; ta.focus(); return; }
      hit('paiement'); save(); lsSet(PK, 1); lsSet('dm_ia_last', location.pathname);
      msg.textContent = '💳 Réglez 1,99 € dans la fenêtre Gumroad, puis revenez sur cette page : l\'explication se lance toute seule dès que le paiement est reçu.';
      if (!polling) { polling = true; poll(0); }
    });
    check().then(function (j) {
      state(j);
      if (lsGet(PK) && j.paye && j.reste > 0 && ok()) { msg.textContent = '✓ Paiement reçu. L\'IA lit votre courrier...'; go(); }
      else if (lsGet(PK) && !(j.paye && j.reste > 0)) { msg.textContent = '⏳ Paiement en cours de vérification...'; if (!polling) { polling = true; poll(0); } }
    });
    hit('vue');
  }
  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-comprendre]'), mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
