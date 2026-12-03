/* PDF Démarches - Préparer mon dossier (28 nov 2026). Tout est préparé sur l'appareil, aucun fichier n'est envoyé.
   Gratuit depuis le 29 nov 2026. */
(function () {
  'use strict';
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack';
  var GUMROAD = 'https://jeremstyke.gumroad.com/l/tenqbu';
  var MO = 1000 * 1000;
  var PACKS = [
    { id: 'carte-grise', t: 'Used car registration (carte grise)', org: 'ANTS', file: 0.95 * MO, note: 'Under 1 MB per file, PDF, JPEG or PNG.', ou: 'immatriculation.ants.gouv.fr', guide: '/guides/documents-carte-grise/',
      pieces: [['carte-grise-barree', 'Old registration certificate, crossed out and signed', 1], ['piece-identite', 'ID document (front and back)', 1], ['justificatif-domicile', 'Proof of address less than 6 months old', 1], ['permis', 'Driving licence', 0], ['attestation-assurance', 'Insurance certificate', 0], ['controle-technique', 'Roadworthiness test (vehicle over 4 years old)', 0]] },
    { id: 'caf', t: 'CAF', org: 'CAF', total: 9.5 * MO, note: '10 MB in total per upload: each file is reduced so that everything fits.', ou: 'caf.fr, Mon Compte, Transmettre un document (send a document)', guide: '/guides/taille-max-fichier-caf/',
      pieces: [['piece-identite', 'ID document (front and back)', 1], ['justificatif-domicile', 'Proof of address or rent receipt', 0], ['avis-imposition', 'Tax notice, avis d\'imposition (all pages)', 0], ['justificatifs-ressources', 'Proof of income', 0], ['rib', 'RIB', 0], ['autre-document', 'Other requested document', 0]] },
    { id: 'mdph', t: 'MDPH', org: 'MDPH', file: 9.5 * MO, total: 19 * MO, note: '10 MB per file and 20 MB in total according to several MDPHs: the pack respects both.', ou: 'your MDPH website or MDPH en ligne', guide: '/guides/pieces-dossier-mdph/',
      pieces: [['formulaire-cerfa-15692', 'Application form (Cerfa 15692), dated and signed', 1], ['certificat-medical', 'Medical certificate less than 1 year old (Cerfa 15695)', 1], ['piece-identite', 'ID document (front and back)', 1], ['justificatif-domicile', 'Proof of address', 1], ['bilans-comptes-rendus', 'Medical reports and assessments', 0], ['autre-document', 'Other useful document', 0]] },
    { id: 'logement-social', t: 'Social housing', org: 'Social housing', file: 1.9 * MO, note: 'Files reduced under 2 MB, a size accepted by most websites.', ou: 'demande-logement-social.gouv.fr', guide: '/guides/pieces-demande-logement-social/',
      pieces: [['piece-identite', 'ID document or residence permit', 1], ['avis-imposition', 'Tax notice from 2 years ago (all pages)', 0], ['justificatifs-ressources', 'Recent proof of income', 0], ['situation-familiale', 'Family situation (family record book, court ruling...)', 0], ['logement-actuel', 'Current housing (lease, rent receipt, accommodation certificate)', 0]] },
    { id: 'france-travail', t: 'France Travail', org: 'France Travail', file: 4.7 * MO, note: 'One file per document, reduced under 5 MB.', ou: 'francetravail.fr, personal space', guide: '/guides/envoyer-document-france-travail/',
      pieces: [['attestation-employeur', 'Employer certificate (attestation employeur)', 0], ['piece-identite', 'ID document (front and back)', 0], ['arret-de-travail', 'Sick note (arrêt de travail)', 0], ['rib', 'RIB', 0], ['justificatif-formation', 'Proof of training', 0], ['autre-document', 'Other requested document', 0]] },
    { id: 'impots', t: 'Taxes (impots.gouv)', org: 'impots.gouv', file: 9.5 * MO, alnum: true, note: 'Under 10 MB, PDF, file names without hyphens or accents as impots.gouv requires.', ou: 'impots.gouv.fr, secure messaging', guide: '/guides/taille-max-fichier-impots/',
      pieces: [['justificatif', 'Main supporting document', 1], ['attestation', 'Certificate (childcare, donations, home help...)', 0], ['facture', 'Invoices or actual expenses', 0], ['autre', 'Other document', 0]] }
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
  var bar = el('div', { class: 'packs', role: 'group', 'aria-label': 'Your procedure' });
  var info = el('p', { class: 'preset' });
  var list = el('ul', { class: 'pieces' });
  var sum = el('p', { class: 'pack-sum' });
  var go = el('button', { type: 'button', class: 'go' }, 'Prepare my file');
  var price = el('p', { class: 'pack-price' }, 'Free, no sign-up. Your files stay on your device.');
  var out = el('div', { class: 'results' });
  root.innerHTML = '';
  [bar, info, list, sum, go, price, out].forEach(function (x) { root.appendChild(x); });
  root.appendChild(el('p', { class: 'privacy' }, '🔒 Your documents are processed on your device, nothing is uploaded during preparation.'));

  PACKS.forEach(function (p) {
    var b = el('button', { type: 'button' }, esc(p.t));
    b.onclick = function () { choose(p.id); };
    p.btn = b; bar.appendChild(b);
  });
  function choose(id) {
    var p = PACKS.filter(function (x) { return x.id === id; })[0] || PACKS[0];
    cur = p; files = {};
    PACKS.forEach(function (x) { x.btn.className = x === p ? 'on' : ''; });
    info.innerHTML = '<b>' + esc(p.org) + ' :</b> ' + esc(p.note) + ' <a href="' + p.guide + '">The guide (in French)</a>';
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
      var head = el('div', { class: 'ph' }, '<b>' + (fs.length ? '✓ ' : '') + esc(pc[1]) + '<small>' + (pc[2] ? 'Required' : 'If you have it or if it is requested') + '</small></b>');
      var lab = el('label', { class: 'add' }, fs.length ? '+ Add a page' : '+ Add');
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
    sum.textContent = n + ' document' + (n > 1 ? 's' : '') + ' added' + (req ? ', ' + okReq + ' of ' + req + ' required' : '') + '. Several files for one document (front and back, pages) are combined into a single PDF.';
    go.disabled = !n || busy;
  }

  /* ---------- paiement ---------- */
  function token() { var t = ls('dm_pack_t'); if (!t || !/^[A-Za-z0-9]{20,64}$/.test(t)) { t = rnd(); ls('dm_pack_t', t); } return t; }
  function check() {
    return fetch(API + '?t=' + encodeURIComponent(token()), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { paye: false }; });
  }
  // 29 nov 2026 (Jeremy) : le pack est gratuit (aucun coût pour lui), produit Gumroad dépublié. On mesure l'usage : pack:vue, pack:fait.
  go.onclick = function () { if (!busy) build(); };

  /* ---------- préparation ---------- */
  function build() {
    busy = true; go.disabled = true;
    out.innerHTML = '<p class="status">⏳ Preparing your file...</p>';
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
      var z = new Z(), lines = ['DOSSIER ' + cur.t.toUpperCase() + ' - prepared with PDF Démarches (pdfdemarches.fr/en/)', '', 'Where to upload it: ' + cur.ou, 'Rule applied: ' + cur.note, '', 'Documents:'];
      made.forEach(function (m) { z.file(m.name, m.bytes); lines.push('[x] ' + m.pc[1] + ' : ' + m.name + ' (' + C.fmt(m.bytes.length) + ')' + (m.ok ? '' : ' WARNING: still above the limit')); });
      cur.pieces.forEach(function (pc) { if (!(files[pc[0]] || []).length) lines.push('[ ] ' + pc[1] + (pc[2] ? ': MISSING (required)' : ': not provided')); });
      lines.push('', 'Check that each document is readable before sending it. The instructions shown by the organisation when you upload always take precedence.');
      z.file('LISEZMOI.txt', lines.join('\r\n'));
      return z.generateAsync({ type: 'blob' });
    }).then(function (blob) {
      busy = false; draw(); hit('fait:' + cur.id + ':' + made.length);
      var zipName = 'dossier-' + cur.id + '.zip';
      out.innerHTML = '';
      var box = el('div', { class: 'res ok' }, '<p class="badge">✅ Your file is ready</p>');
      var row = el('div', { class: 'row' });
      row.appendChild(el('input', { type: 'text', value: zipName, readonly: 'readonly', 'aria-label': 'File name' }));
      row.appendChild(el('a', { class: 'dl', href: URL.createObjectURL(blob), download: zipName }, 'Download the ZIP'));
      box.appendChild(row);
      if (cur.id === 'france-travail') box.appendChild(el('p', { class: 'note' }, 'Need to track this procedure and its deadline? <a href="/en/my-file/">Add it to My file</a>, with an email reminder.'));
      box.appendChild(el('p', { class: 'note' }, 'Need to give it to someone (social worker, landlord)? <a href="/en/send-documents/">Send the ZIP with a secure link</a>, encrypted, deleted after 7 days, with a download alert.'));
      var ul = el('ul', { class: 'pf' });
      made.forEach(function (m) {
        var b = new Blob([m.bytes], { type: 'application/pdf' });
        var li = el('li', null, (m.ok ? '✓ ' : '⚠️ ') + '<a href="' + URL.createObjectURL(b) + '" download="' + m.name + '">' + m.name + '</a> (' + C.fmt(m.bytes.length) + ')');
        ul.appendChild(li);
        if (window.PDFDemDocs) window.PDFDemDocs.add(m.name, b).catch(function () {});
      });
      box.appendChild(ul);
      box.appendChild(el('p', { class: 'note' }, 'With your free account, the PDFs are also kept in <a href="/mes-documents/">My documents</a> (French page). Does the website ask for files one by one? Use the links above. You can make a new file whenever you want.'));
      out.appendChild(box);
    }).catch(function (e) {
      console.error(e); busy = false; draw();
      out.innerHTML = '<p class="status">❌ The file could not be prepared. Check your files and try again.</p>';
    });
  }

  choose(q.get('d') || 'carte-grise');
})();
