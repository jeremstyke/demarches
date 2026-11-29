/* PDF Démarches - Pack dossier (28 nov 2026). Tout est préparé sur l'appareil, aucun fichier n'est envoyé.
   Paiement à l'acte sur Gumroad (2,99 € TTC). Le jeton aléatoire passé à Gumroad (?dm=) est vérifié par la fonction dm-pack. */
(function () {
  'use strict';
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack';
  var GUMROAD = 'https://jeremstyke.gumroad.com/l/tenqbu';
  var MO = 1000 * 1000;
  var PACKS = [
    { id: 'carte-grise', t: 'Carte grise d\'occasion', org: 'ANTS', file: 0.95 * MO, note: 'Moins de 1 Mo par fichier, PDF, JPEG ou PNG.', ou: 'immatriculation.ants.gouv.fr', guide: '../guides/documents-carte-grise/',
      pieces: [['carte-grise-barree', 'Ancienne carte grise barrée et signée', 1], ['piece-identite', 'Pièce d\'identité (recto et verso)', 1], ['justificatif-domicile', 'Justificatif de domicile de moins de 6 mois', 1], ['permis', 'Permis de conduire', 0], ['attestation-assurance', 'Attestation d\'assurance', 0], ['controle-technique', 'Contrôle technique (véhicule de plus de 4 ans)', 0]] },
    { id: 'caf', t: 'CAF', org: 'CAF', total: 9.5 * MO, note: '10 Mo au total par envoi : chaque fichier est réduit pour que l\'ensemble passe.', ou: 'caf.fr, Mon Compte, Transmettre un document', guide: '../guides/taille-max-fichier-caf/',
      pieces: [['piece-identite', 'Pièce d\'identité (recto et verso)', 1], ['justificatif-domicile', 'Justificatif de domicile ou quittance de loyer', 0], ['avis-imposition', 'Avis d\'imposition (toutes les pages)', 0], ['justificatifs-ressources', 'Justificatifs de ressources', 0], ['rib', 'RIB', 0], ['autre-document', 'Autre document demandé', 0]] },
    { id: 'mdph', t: 'MDPH', org: 'MDPH', file: 9.5 * MO, total: 19 * MO, note: '10 Mo par fichier et 20 Mo au total d\'après plusieurs MDPH : le pack respecte les deux.', ou: 'le site de votre MDPH ou MDPH en ligne', guide: '../guides/pieces-dossier-mdph/',
      pieces: [['formulaire-cerfa-15692', 'Formulaire de demande (Cerfa 15692), daté et signé', 1], ['certificat-medical', 'Certificat médical de moins d\'un an (Cerfa 15695)', 1], ['piece-identite', 'Pièce d\'identité (recto et verso)', 1], ['justificatif-domicile', 'Justificatif de domicile', 1], ['bilans-comptes-rendus', 'Bilans et comptes rendus médicaux', 0], ['autre-document', 'Autre document utile', 0]] },
    { id: 'logement-social', t: 'Logement social', org: 'Logement social', file: 1.9 * MO, note: 'Fichiers réduits sous 2 Mo, une taille qui passe sur la plupart des sites.', ou: 'demande-logement-social.gouv.fr', guide: '../guides/pieces-demande-logement-social/',
      pieces: [['piece-identite', 'Pièce d\'identité ou titre de séjour', 1], ['avis-imposition', 'Avis d\'imposition N-2 (toutes les pages)', 0], ['justificatifs-ressources', 'Justificatifs de ressources récents', 0], ['situation-familiale', 'Situation familiale (livret de famille, jugement...)', 0], ['logement-actuel', 'Logement actuel (bail, quittance, attestation d\'hébergement)', 0]] },
    { id: 'france-travail', t: 'France Travail', org: 'France Travail', file: 4.7 * MO, note: 'Un fichier par document, réduit sous 5 Mo.', ou: 'francetravail.fr, espace personnel', guide: '../guides/envoyer-document-france-travail/',
      pieces: [['attestation-employeur', 'Attestation employeur', 0], ['piece-identite', 'Pièce d\'identité (recto et verso)', 0], ['arret-de-travail', 'Arrêt de travail', 0], ['rib', 'RIB', 0], ['justificatif-formation', 'Justificatif de formation', 0], ['autre-document', 'Autre document demandé', 0]] },
    { id: 'impots', t: 'Impôts', org: 'impots.gouv', file: 9.5 * MO, alnum: true, note: 'Moins de 10 Mo, PDF, noms de fichiers sans tiret ni accent comme le demande impots.gouv.', ou: 'impots.gouv.fr, messagerie sécurisée', guide: '../guides/taille-max-fichier-impots/',
      pieces: [['justificatif', 'Justificatif principal', 1], ['attestation', 'Attestation (garde d\'enfant, dons, emploi à domicile...)', 0], ['facture', 'Factures ou frais réels', 0], ['autre', 'Autre document', 0]] }
  ];
  var root = document.querySelector('[data-pack]');
  if (!root) return;
  var C = window.PDFDemCore;
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'pack:' + t); } catch (e) {} }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function rnd() { var a = new Uint8Array(16); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').replace(/[^a-z0-9]/gi, '').slice(0, 28); }

  var cur = null, files = {}, busy = false;
  var q = new URLSearchParams(location.search);
  var bar = el('div', { class: 'packs', role: 'group', 'aria-label': 'Votre démarche' });
  var info = el('p', { class: 'preset' });
  var list = el('ul', { class: 'pieces' });
  var sum = el('p', { class: 'pack-sum' });
  var go = el('button', { type: 'button', class: 'go' }, 'Préparer mon dossier');
  var price = el('p', { class: 'pack-price' }, 'Paiement unique de 2,99 € TTC par carte sur Gumroad. Le pack reste ouvert 24 h sur cet appareil.');
  var out = el('div', { class: 'results' });
  root.innerHTML = '';
  [bar, info, list, sum, go, price, out].forEach(function (x) { root.appendChild(x); });
  root.appendChild(el('p', { class: 'privacy' }, '🔒 Vos documents ne quittent jamais votre appareil : seul le paiement passe par Gumroad.'));

  PACKS.forEach(function (p) {
    var b = el('button', { type: 'button' }, esc(p.t));
    b.onclick = function () { choose(p.id); };
    p.btn = b; bar.appendChild(b);
  });
  function choose(id) {
    var p = PACKS.filter(function (x) { return x.id === id; })[0] || PACKS[0];
    cur = p; files = {};
    PACKS.forEach(function (x) { x.btn.className = x === p ? 'on' : ''; });
    info.innerHTML = '<b>' + esc(p.org) + ' :</b> ' + esc(p.note) + ' <a href="' + p.guide + '">Le guide</a>';
    draw(); hit('vue:' + p.id);
    try { history.replaceState(null, '', '?d=' + p.id); } catch (e) {}
  }
  function draw() {
    list.innerHTML = '';
    var n = 0, req = 0, okReq = 0;
    cur.pieces.forEach(function (pc) {
      var fs = files[pc[0]] || [];
      if (fs.length) n++;
      if (pc[2]) { req++; if (fs.length) okReq++; }
      var li = el('li', { class: fs.length ? 'ok' : '' });
      var head = el('div', { class: 'ph' }, '<b>' + (fs.length ? '✓ ' : '') + esc(pc[1]) + '<small>' + (pc[2] ? 'Obligatoire' : 'Si vous l\'avez ou si on vous la demande') + '</small></b>');
      var lab = el('label', { class: 'add' }, fs.length ? '+ Ajouter une page' : '+ Ajouter');
      var inp = el('input', { type: 'file', multiple: 'multiple', accept: 'application/pdf,image/*,.heic,.heif' });
      inp.onchange = function () { files[pc[0]] = (files[pc[0]] || []).concat(Array.prototype.slice.call(inp.files)); inp.value = ''; draw(); };
      lab.appendChild(inp); head.appendChild(lab); li.appendChild(head);
      if (fs.length) {
        var ul = el('ul', { class: 'pf' });
        fs.forEach(function (f, i) {
          var r = el('li', null, '<span>' + esc(f.name) + ' (' + C.fmt(f.size) + ')</span>');
          var x = el('button', { type: 'button', 'aria-label': 'Retirer ' + f.name }, 'retirer');
          x.onclick = function () { fs.splice(i, 1); draw(); };
          r.appendChild(x); ul.appendChild(r);
        });
        li.appendChild(ul);
      }
      list.appendChild(li);
    });
    sum.textContent = n + ' pièce' + (n > 1 ? 's' : '') + ' ajoutée' + (n > 1 ? 's' : '') + (req ? ', ' + okReq + ' sur ' + req + ' obligatoire' + (req > 1 ? 's' : '') : '') + '. Plusieurs fichiers pour une même pièce (recto et verso, pages) sont réunis dans un seul PDF.';
    go.disabled = !n || busy;
    if (typeof payA !== 'undefined') { payA.href = payUrl(); payA.classList.toggle('off', !n); }
  }

  /* ---------- paiement ---------- */
  function token() { var t = ls('dm_pack_t'); if (!t || !/^[A-Za-z0-9]{20,64}$/.test(t)) { t = rnd(); ls('dm_pack_t', t); } return t; }
  function check() {
    return fetch(API + '?t=' + encodeURIComponent(token()), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { paye: false }; });
  }
  // 29 nov 2026 : le paiement s'ouvre directement au clic (lien Gumroad), sinon Safari sur iPhone bloque la fenêtre.
  if (!window.__grLoaded) { window.__grLoaded = 1; var sc = document.createElement('script'); sc.src = 'https://gumroad.com/js/gumroad.js'; document.head.appendChild(sc); }
  var paid = false, polling = false;
  var payA = el('a', { class: 'go pack-pay gumroad-button off', target: '_blank', rel: 'noopener', href: GUMROAD }, 'Payer 2,99 € et préparer mon dossier');
  root.insertBefore(payA, price);
  function payUrl() { return GUMROAD + '?wanted=true&dm=' + encodeURIComponent(token()) + '&pack=' + cur.id; }
  function state(j) { paid = !!j.paye; go.style.display = paid ? '' : 'none'; payA.style.display = paid ? 'none' : ''; }
  function poll(n) {
    if (n > 225) { polling = false; return; }
    check().then(function (j) { if (j.paye) { polling = false; state(j); hit('paye:' + cur.id); build(); } else setTimeout(function () { poll(n + 1); }, 4000); });
  }
  payA.addEventListener('click', function (e) {
    if (payA.classList.contains('off')) { e.preventDefault(); out.innerHTML = '<p class="status">Ajoutez d\'abord au moins une pièce.</p>'; return; }
    hit('paiement:' + cur.id);
    out.innerHTML = '<div class="res warn"><p class="badge">💳 Paiement en cours</p><p class="note">Réglez 2,99 € dans la fenêtre Gumroad, puis revenez sur cette page : votre dossier se prépare tout seul dès que le paiement est reçu.</p></div>';
    if (!polling) { polling = true; poll(0); }
  });
  go.onclick = function () { if (!busy && paid) build(); };
  check().then(state);

  /* ---------- préparation ---------- */
  function build() {
    busy = true; go.disabled = true;
    out.innerHTML = '<p class="status">⏳ Préparation du dossier...</p>';
    var st = out.querySelector('.status');
    var todo = cur.pieces.filter(function (pc) { return (files[pc[0]] || []).length; });
    var per = cur.file || Infinity;
    if (cur.total) per = Math.min(per, Math.floor(cur.total / Math.max(1, todo.length)));
    var made = [], k = 0;
    function next() {
      if (k >= todo.length) return Promise.resolve();
      var pc = todo[k++], num = ('0' + k).slice(-2);
      var name = cur.alnum ? (num + pc[0].replace(/[^a-z0-9]/g, '') + '.pdf') : (num + '-' + pc[0] + '.pdf');
      st.textContent = '⏳ ' + pc[1] + ' (' + k + ' sur ' + todo.length + ')';
      return C.mergeFiles(files[pc[0]], per, function (m) { st.textContent = '⏳ ' + pc[1] + ' : ' + m; }).then(function (r) {
        made.push({ pc: pc, name: name, bytes: r.bytes, ok: r.ok });
        return next();
      });
    }
    next().then(function () { return C.getZip(); }).then(function (Z) {
      var z = new Z(), lines = ['DOSSIER ' + cur.t.toUpperCase() + ' - préparé avec PDF Démarches (demarches.cvlibre.com)', '', 'Où le déposer : ' + cur.ou, 'Règle appliquée : ' + cur.note, '', 'Pièces :'];
      made.forEach(function (m) { z.file(m.name, m.bytes); lines.push('[x] ' + m.pc[1] + ' : ' + m.name + ' (' + C.fmt(m.bytes.length) + ')' + (m.ok ? '' : ' ATTENTION : encore au-dessus de la limite')); });
      cur.pieces.forEach(function (pc) { if (!(files[pc[0]] || []).length) lines.push('[ ] ' + pc[1] + (pc[2] ? ' : MANQUANTE (obligatoire)' : ' : non fournie')); });
      lines.push('', 'Vérifiez que chaque document est lisible avant de l\'envoyer. La consigne affichée par l\'organisme au moment de l\'envoi fait foi.');
      z.file('LISEZMOI.txt', lines.join('\r\n'));
      return z.generateAsync({ type: 'blob' });
    }).then(function (blob) {
      busy = false; draw(); hit('fait:' + cur.id + ':' + made.length);
      var zipName = 'dossier-' + cur.id + '.zip';
      out.innerHTML = '';
      var box = el('div', { class: 'res ok' }, '<p class="badge">✅ Votre dossier est prêt</p>');
      var row = el('div', { class: 'row' });
      row.appendChild(el('input', { type: 'text', value: zipName, readonly: 'readonly', 'aria-label': 'Nom du fichier' }));
      row.appendChild(el('a', { class: 'dl', href: URL.createObjectURL(blob), download: zipName }, 'Télécharger le ZIP'));
      box.appendChild(row);
      var ul = el('ul', { class: 'pf' });
      made.forEach(function (m) {
        var b = new Blob([m.bytes], { type: 'application/pdf' });
        var li = el('li', null, (m.ok ? '✓ ' : '⚠️ ') + '<a href="' + URL.createObjectURL(b) + '" download="' + m.name + '">' + m.name + '</a> (' + C.fmt(m.bytes.length) + ')');
        ul.appendChild(li);
        if (window.PDFDemDocs) window.PDFDemDocs.add(m.name, b).catch(function () {});
      });
      box.appendChild(ul);
      box.appendChild(el('p', { class: 'note' }, 'Les PDF sont aussi gardés dans <a href="../mes-documents/">Mes documents</a> sur cet appareil. Le site vous demande les fichiers un par un ? Utilisez les liens ci-dessus. Vous pouvez refaire un dossier pendant 24 h sans payer de nouveau.'));
      out.appendChild(box);
    }).catch(function (e) {
      console.error(e); busy = false; draw();
      out.innerHTML = '<p class="status">❌ Le dossier n\'a pas pu être préparé. Vérifiez vos fichiers et réessayez : vous ne payerez pas une deuxième fois.</p>';
    });
  }

  choose(q.get('d') || 'carte-grise');
  if (ls('dm_pack_t')) check().then(function (j) { if (j.paye) price.textContent = '✓ Pack déjà payé sur cet appareil, ouvert jusqu\'au ' + new Date(j.jusqu).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.'; });
})();
