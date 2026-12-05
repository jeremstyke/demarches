/* PDF Démarches : « Comprendre un courrier reçu » (29 nov 2026). Produit Gumroad zgaamy (1,99 € TTC, 3 explications pendant 24 h). */
(function () {
  'use strict';
  var API = 'https://cvlibre-ai-production.up.railway.app/comprendre', DM_API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack', GR = 'https://jeremstyke.gumroad.com/l/zgaamy';
  var PROMO = Date.now() < Date.parse('2027-01-01T00:00:00+01:00'), PRIX = PROMO ? '1 €' : '1,99 €'; // code LANCEMENT (-50 %) jusqu'au 31 décembre 2026
  var SK = 'dm_ia_sit_comprendre', PK = 'dm_ia_pend_comprendre', RK = 'dm_cmp_res';
  var LIENS = { caf: 'contacter-la-caf', ameli: 'contacter-ameli', 'france-travail': 'contacter-france-travail', impots: 'contacter-les-impots', 'assurance-retraite': 'contacter-assurance-retraite', ants: 'contacter-ants', urssaf: 'contacter-urssaf', msa: 'contacter-la-msa', mdph: 'contacter-la-mdph' };
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lsGet(k) { try { var o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && Date.now() - o.at < 1728e5) return o.v; } catch (e) {} return null; }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), v: v })); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function abo() { try { var o = JSON.parse(localStorage.getItem('dm_abo') || 'null'); if (o && o.ia_tok && Date.parse(o.jusqu) > Date.now()) return o.ia_tok; } catch (e) {} return null; }
  function tok() { var ab = abo(); if (ab) return ab; var t = null; try { t = localStorage.getItem('dm_ia_t'); } catch (e) {} if (!t || !/^[A-Za-z0-9]{20,64}$/.test(t)) { var a = new Uint8Array(16); crypto.getRandomValues(a); t = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').replace(/[^a-z0-9]/g, 'x'); try { localStorage.setItem('dm_ia_t', t); } catch (e) {} } return t; }
  function check() { return fetch(DM_API + '?p=courrier&t=' + encodeURIComponent(tok()), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { paye: false }; }); }
  // Pièces jointes gardées sur l'appareil (IndexedDB) pour survivre au passage par Gumroad.
  function idb() { return new Promise(function (res, rej) { try { var r = indexedDB.open('dm_cmp', 1); r.onupgradeneeded = function () { r.result.createObjectStore('f'); }; r.onsuccess = function () { res(r.result); }; r.onerror = rej; } catch (e) { rej(e); } }); }
  function fSave(v) { return idb().then(function (db) { return new Promise(function (res) { var tx = db.transaction('f', 'readwrite'); tx.objectStore('f').put({ at: Date.now(), v: v }, 'x'); tx.oncomplete = res; tx.onerror = res; }); }).catch(function () {}); }
  function fLoad() { return idb().then(function (db) { return new Promise(function (res) { var q = db.transaction('f').objectStore('f').get('x'); q.onsuccess = function () { var o = q.result; res(o && Date.now() - o.at < 1728e5 ? o.v : null); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function b64(buf) { var s = '', a = new Uint8Array(buf), n = 0x8000; for (var i = 0; i < a.length; i += n) s += String.fromCharCode.apply(null, a.subarray(i, i + n)); return btoa(s); }
  // Photo réduite à 1600 px et recompressée en JPEG : lisible par l'IA, légère à envoyer.
  function shrink(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res({ type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] }); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('image')); }; im.src = u; }); }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'comprendre:' + t); } catch (e) {} }

  function mount(root) {
    var ta = el('textarea', { rows: '9', class: 'cmp-txt', 'aria-label': 'Texte du courrier reçu', placeholder: 'Collez ou recopiez ici le texte du courrier : l\'organisme, la date, les montants, les délais... Vous pouvez masquer votre nom et vos numéros.' });
    var fi = el('input', { type: 'file', accept: 'image/*,application/pdf', multiple: 'multiple', class: 'cmp-file', 'aria-label': 'Photo ou PDF du courrier' }), fl = el('p', { class: 'cmp-files' }), pj = { images: [], pdf: null };
    var q = el('input', { type: 'text', class: 'cmp-q', maxlength: '300', 'aria-label': 'Votre question', placeholder: 'Facultatif : votre question (exemple : est-ce que je peux contester ?)' });
    var btn = el('button', { type: 'button', class: 'go ia-go' }, 'Expliquer mon courrier');
    var msg = el('p', { class: 'ia-m', role: 'status' }), out = el('div', { class: 'cmp-out', 'aria-live': 'polite' });
    root.innerHTML = '';
    var up = el('label', { class: 'cmp-up' }, '<b>📷 Prendre en photo ou choisir le courrier</b><span>Photo de chaque page (5 au plus) ou un PDF</span>'); up.appendChild(fi);
    // 30 nov 2026 (Jeremy, option A) : l'IA est gratuite, 2 rédactions offertes par jour et par appareil, sans limite avec le compte.
    var prixTxt = '🎁 <b>Gratuit</b> : 2 explications ou lettres offertes par jour. Sans limite et sans pub avec <a href="/compte/">le compte</a>.';
    var prix = el('p', { class: 'cmp-prix', style: 'background:#fff7e0;border:1px solid #ecd38a;border-radius:10px;padding:10px 12px;margin:0 0 14px;font-size:1rem' }, prixTxt);
    root.appendChild(prix);
    root.appendChild(up); root.appendChild(fl);
    root.appendChild(el('label', { class: 'ff' }, '<span>Ou collez le texte du courrier</span>')).appendChild(ta);
    root.appendChild(el('label', { class: 'ff' }, '<span>Votre question (facultatif)</span>')).appendChild(q);
    root.appendChild(btn); root.appendChild(msg);
    root.appendChild(el('p', { class: 'privacy' }, '🔒 Le courrier est envoyé à notre service d\'IA uniquement pour l\'explication : il n\'est ni conservé ni revendu. Vous pouvez cacher votre nom et vos numéros avec le doigt sur la photo.'));
    root.appendChild(out);
    btn.style.display = 'none';
    var s0 = lsGet(SK); if (s0) { ta.value = s0.t || ''; q.value = s0.q || ''; }
    function save() { lsSet(SK, { t: ta.value, q: q.value }); }
    ta.addEventListener('input', save);
    q.addEventListener('input', save);
    function ok() { return ta.value.trim().length >= 80 || pj.images.length > 0 || !!pj.pdf; }
    function liste() { var n = pj.images.length; fl.innerHTML = pj.pdf ? '✓ PDF ajouté <button type="button" class="cmp-x">Retirer</button>' : n ? '✓ ' + n + ' photo' + (n > 1 ? 's' : '') + ' ajoutée' + (n > 1 ? 's' : '') + ' <button type="button" class="cmp-x">Retirer</button>' : ''; var x = fl.querySelector('.cmp-x'); if (x) x.onclick = function () { pj = { images: [], pdf: null }; fSave(pj); liste(); pay.classList.toggle('off', !ok()); }; pay.classList.toggle('off', !ok()); }
    fi.addEventListener('change', function () {
      var files = Array.prototype.slice.call(fi.files || []); fi.value = ''; if (!files.length) return;
      var p = files.filter(function (f) { return f.type === 'application/pdf'; })[0];
      if (p) { if (p.size > 4e6) { msg.textContent = 'Ce PDF est trop lourd (4 Mo au plus). Réduisez-le avec notre outil Compresser un PDF, ou prenez les pages en photo.'; return; } msg.textContent = '⏳ Ajout du PDF...'; p.arrayBuffer().then(function (buf) { pj = { images: [], pdf: { data: b64(buf) } }; fSave(pj); liste(); msg.textContent = ''; hit('pdf'); }); return; }
      var im = files.filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name); }).slice(0, 5 - pj.images.length);
      if (!im.length) { msg.textContent = pj.images.length >= 5 ? '5 photos au plus.' : 'Choisissez une photo ou un PDF.'; return; }
      msg.textContent = '⏳ Préparation des photos...';
      Promise.all(im.map(shrink)).then(function (l) { pj = { images: pj.images.concat(l).slice(0, 5), pdf: null }; fSave(pj); liste(); msg.textContent = ''; hit('photo'); }).catch(function () { msg.textContent = 'Cette photo n\'a pas pu être lue. Essayez en JPEG, ou collez le texte.'; });
    });
    fLoad().then(function (v) { if (v && (v.pdf || (v.images && v.images.length))) { pj = v; liste(); } });
    var paid = false;
    function state(j, apres) {
      paid = !!j.abonne || !!(j.paye && j.reste > 0) || !!j.gratuit;
      btn.style.display = paid ? '' : 'none';
      if (j.abonne || abo()) prix.innerHTML = '✓ <b>Inclus dans votre compte</b> : explications sans limite.';
      else if (j.gratuit) prix.innerHTML = '🎁 <b>Gratuit</b> : ' + (j.gratuit_reste != null ? j.gratuit_reste + ' rédaction' + (j.gratuit_reste > 1 ? 's' : '') + ' offerte' + (j.gratuit_reste > 1 ? 's' : '') + ' aujourd\'hui sur cet appareil' : '2 rédactions offertes par jour') + '. Sans limite et sans pub avec <a href="/compte/">le compte</a>.';
      else if (!(j.paye && j.reste > 0)) prix.innerHTML = (j.plein ? 'Les explications offertes du jour sont toutes utilisées sur le site.' : 'Vos 2 rédactions offertes du jour sont utilisées sur cet appareil.') + ' Revenez demain, ou passez au <a href="/compte/">compte PDF Démarches</a> pour l\'IA sans limite (9,99 € pour 1 an, sans abonnement).';
    }
    var MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
  function dateDe(t) {
    if (!t) return ''; var s = String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), y, m, d, a;
    if ((a = /(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/.exec(s))) { d = +a[1]; m = +a[2]; y = +a[3]; if (y < 100) y += 2000; }
    else if ((a = new RegExp('(\\d{1,2})(?:er)?\\s+(' + MOIS.join('|') + ')(?:\\s+(\\d{4}))?').exec(s))) { d = +a[1]; m = MOIS.indexOf(a[2]) + 1; y = a[3] ? +a[3] : new Date().getFullYear(); if (!a[3] && new Date(y, m - 1, d) < new Date(Date.now() - 864e5)) y++; }
    else return '';
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return '';
    return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
  }
  function orgDe(o) {
    var s = String(o || '').toLowerCase(), T = [[/caf|allocations familiales/, 'CAF'], [/imp[oô]t|dgfip|finances publiques|sip\b/, 'Impôts'], [/france travail|p[oô]le emploi/, 'France Travail'], [/cpam|ameli|assurance maladie/, 'Assurance maladie (CPAM)'], [/carsat|assurance retraite|cnav/, 'Assurance retraite'], [/\bmsa\b|mutualit[eé] sociale/, 'MSA'], [/mdph|maison d[eé]partementale des personnes/, 'MDPH'], [/urssaf/, 'URSSAF'], [/ants|titres s[eé]curis[eé]s/, 'ANTS'], [/pr[eé]fecture|anef/, 'Préfecture, ANEF'], [/bailleur|hlm|office public|habitat|logement|agence immobili/, 'Bailleur, logement'], [/banque|assurance|cr[eé]dit|mutuelle/, 'Banque, assurance'], [/cnieg/, 'CNIEG'], [/camieg/, 'Camieg']];
    for (var i = 0; i < T.length; i++) if (T[i][0].test(s)) return T[i][1];
    return 'Autre';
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
      h += '<div class="cmp-card cmp-suivi"><h3>📌 Suivre ce courrier</h3><p>Ajoutez-le à <a href="/mon-dossier/">Mon dossier</a> avec sa date limite et ce qu\'il faut faire : rappel dans votre agenda ou par e-mail.</p><p style="display:flex;flex-wrap:wrap;gap:10px;align-items:end"><label style="display:flex;flex-direction:column;gap:4px;font-weight:600;font-size:14px">Date limite<input type="date" class="cmp-dl" value="' + esc(dateDe(r.echeance)) + '" style="font:inherit;padding:9px;border:1px solid #c5ccd8;border-radius:10px"></label><button type="button" class="go cmp-suiv">Ajouter à Mon dossier</button></p></div>';
      h += '<p class="calc-note">Explication générale rédigée par une IA à partir du texte fourni : elle peut se tromper et ne remplace pas l\'avis d\'un professionnel. En cas de doute, contactez l\'organisme ou un point-justice.</p>';
      out.innerHTML = h;
      var sv = out.querySelector('.cmp-suiv'); if (sv) sv.onclick = function () {
        var L = []; try { L = JSON.parse(localStorage.getItem('dm_demarches') || '[]'); } catch (e) {}
        var t = Date.now(), x = { p: 'Moi', u: t, o: orgDe(r.organisme), t: (r.type || 'Courrier reçu').slice(0, 80), dl: out.querySelector('.cmp-dl').value || '', s: 'afaire', c: t, id: t.toString(36) + 'c', open: true, ck: (r.a_faire || []).slice(0, 8).map(function (a) { return { x: String(a).slice(0, 200), u: '', f: false }; }) };
        if (r.organisme && x.o === 'Autre') x.t = (x.t + ' (' + r.organisme + ')').slice(0, 80);
        L.push(x); try { localStorage.setItem('dm_demarches', JSON.stringify(L)); } catch (e) {}
        hit('suivi'); sv.outerHTML = '<a class="go" href="/mon-dossier/#d-' + x.id + '">✓ Ajouté : voir Mon dossier</a>';
      };
      var c = out.querySelector('.cmp-copy'); if (c) c.onclick = function () { var t = out.querySelector('.cmp-rep'); try { navigator.clipboard.writeText(t.value).then(function () { c.textContent = '✓ Copiée'; }); } catch (e) { t.select(); document.execCommand('copy'); c.textContent = '✓ Copiée'; } };
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    var r0 = lsGet(RK); if (r0) show(r0);
    function go() {
      if (!ok()) { msg.textContent = 'Ajoutez une photo du courrier ou collez son texte.'; return; }
      btn.disabled = true; msg.textContent = '⏳ L\'IA lit votre courrier (20 à 40 secondes)...'; hit(abo() ? 'demande' : 'demande-gratuite');
      fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: tok(), texte: ta.value, question: q.value, images: pj.images, pdf: pj.pdf }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          btn.disabled = false; lsDel(PK);
          if (j.resume) { lsSet(RK, j); show(j); if (!j.hors_sujet) try { window.dmGarder && window.dmGarder('explication', j); } catch (e) {} hit(j.hors_sujet ? 'hors-sujet' : 'ok'); if (!j.hors_sujet) try { window.dmAvis && window.dmAvis(8000, 'Votre courrier est expliqué'); } catch (e) {} check().then(state); if (j.hors_sujet) msg.textContent = 'Cette utilisation ne vous a pas été décomptée.'; return; }
          hit('erreur');
          msg.textContent = j.error === 'court' ? 'Ajoutez une photo du courrier ou collez son texte.' : j.error === 'gratuit_fini' || j.error === 'plein' ? 'Plus de rédaction offerte aujourd\'hui. Revenez demain, ou passez au compte pour l\'IA sans limite.' : j.error === 'epuise' ? 'Limite atteinte pour ce mois.' : 'Le service est momentanément indisponible, réessayez dans une minute : rien n\'a été décompté.';
          if (!/^(court|gratuit_fini|plein|epuise|paiement)$/.test(j.error || '') && window.dmBoutonSignaler) window.dmBoutonSignaler(msg, 'comprendre-courrier', j.error || 'inconnue'); // 3 déc 2026 : bouton Signaler le problème
          check().then(state);
        }).catch(function () { btn.disabled = false; msg.textContent = 'Pas de connexion, réessayez.'; if (window.dmBoutonSignaler) window.dmBoutonSignaler(msg, 'comprendre-courrier', 'reseau'); });
    }
    btn.onclick = go;
    check().then(function (j) { state(j); });
    hit('vue');
  }
  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-comprendre]'), mount); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
