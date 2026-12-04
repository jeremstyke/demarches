/* PDF Démarches - modifier, remplir et signer un PDF dans le navigateur. Rien n'est envoyé sur un serveur. */
(function () {
  'use strict';
  var root = document.querySelector('[data-editeur]');
  if (!root) return;

  var V = '/assets/vendor/';
  var loading = {};
  function load(src) {
    if (!loading[src]) loading[src] = new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { delete loading[src]; rej(new Error('Impossible de charger un composant. Vérifiez votre connexion et réessayez.')); }; document.head.appendChild(s); });
    return loading[src];
  }
  function pdfjs() { return load(V + 'pdf.min.js').then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = V + 'pdf.worker.min.js'; return window.pdfjsLib; }); }
  function pdfLib() { return load(V + 'pdf-lib.min.js').then(function () { return window.PDFLib; }); }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'modifier:' + t); } catch (e) {} }
  function el(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function today() { var d = new Date(); function p(n) { return (n < 10 ? '0' : '') + n; } return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear(); }

  var MODE0 = root.getAttribute('data-mode') || '';
  var bytes = null, fileName = 'document.pdf', pages = [], items = [], fields = [], tool = null, sel = null, sigPng = null;

  /* ---------- écran de départ ---------- */
  var input = el('input', { type: 'file', accept: 'application/pdf,.pdf', hidden: '' });
  var drop = el('div', { class: 'pe-drop' }, '<button type="button" class="go pe-pick">Choisir un PDF</button><p class="pe-aide">ou glissez-le ici. Le fichier reste sur votre appareil.</p>');
  root.innerHTML = ''; root.appendChild(drop); root.appendChild(input);
  drop.querySelector('.pe-pick').onclick = function () { input.click(); };
  input.onchange = function () { if (input.files[0]) open(input.files[0]); };
  drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('on'); });
  drop.addEventListener('dragleave', function () { drop.classList.remove('on'); });
  drop.addEventListener('drop', function (e) { e.preventDefault(); drop.classList.remove('on'); var f = e.dataTransfer.files[0]; if (f) open(f); });

  function fail(msg) { root.querySelector('.pe-msg') ? root.querySelector('.pe-msg').textContent = msg : root.insertBefore(el('p', { class: 'pe-msg err' }, msg), root.firstChild); }

  function open(f) {
    if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) { fail('Ce fichier n\'est pas un PDF. Pour une photo, utilisez l\'outil Photo en PDF de l\'accueil.'); return; }
    fileName = f.name.replace(/\.pdf$/i, '') + '-modifie.pdf';
    drop.innerHTML = '<p class="status">⏳ Ouverture du PDF...</p>';
    f.arrayBuffer().then(function (buf) {
      bytes = new Uint8Array(buf);
      return pdfjs().then(function (lib) { return lib.getDocument({ data: bytes.slice() }).promise; });
    }).then(function (doc) { hit('ouvert'); return build(doc); }).catch(function (e) {
      drop.innerHTML = '<button type="button" class="go pe-pick">Choisir un autre PDF</button>';
      drop.querySelector('.pe-pick').onclick = function () { input.value = ''; input.click(); };
      fail(/password/i.test(String(e && e.name || e)) ? 'Ce PDF est protégé par un mot de passe : il ne peut pas être modifié.' : 'Impossible d\'ouvrir ce PDF. Il est peut-être abîmé.');
    });
  }

  /* ---------- barre d'outils ---------- */
  var TOOLS = [
    ['texte', 'Texte', 'Touchez la page là où écrire.'],
    ['signature', 'Signature', 'Touchez la page là où placer votre signature.'],
    ['date', 'Date', 'Touchez la page là où mettre la date du jour.'],
    ['coche', '✓ Coche', 'Touchez une case pour la cocher.'],
    ['croix', '✗ Croix', 'Touchez une case pour y mettre une croix.'],
    ['cacher', 'Effacer', 'Touchez la zone à masquer : un rectangle blanc la cache.']
  ];
  var bar, hint, wrap;

  function build(doc) {
    root.innerHTML = '';
    bar = el('div', { class: 'pe-bar', role: 'toolbar', 'aria-label': 'Outils' });
    TOOLS.forEach(function (t) { var b = el('button', { type: 'button', class: 'pe-t', 'data-t': t[0] }, t[1]); b.onclick = function () { setTool(tool === t[0] ? null : t[0]); }; bar.appendChild(b); });
    hint = el('p', { class: 'pe-hint' }, '');
    wrap = el('div', { class: 'pe-pages' });
    root.appendChild(bar); root.appendChild(hint); root.appendChild(wrap);
    var fin = el('div', { class: 'pe-fin' });
    var go = el('button', { type: 'button', class: 'go' }, 'Enregistrer le PDF');
    var autre = el('button', { type: 'button', class: 'pe-lien' }, 'Ouvrir un autre PDF');
    var out = el('div', { class: 'results' });
    fin.appendChild(go); fin.appendChild(autre); fin.appendChild(out); root.appendChild(fin);
    autre.onclick = function () { location.reload(); };
    go.onclick = function () { save(go, out); };
    setTool(MODE0 === 'signer' ? 'signature' : null);

    var w = Math.min(wrap.clientWidth || root.clientWidth || 800, 900);
    var jobs = [];
    for (var i = 1; i <= doc.numPages; i++) jobs.push(doc.getPage(i));
    return Promise.all(jobs).then(function (ps) {
      var chain = Promise.resolve();
      ps.forEach(function (p, idx) {
        chain = chain.then(function () {
          var v1 = p.getViewport({ scale: 1 }), s = w / v1.width, vp = p.getViewport({ scale: s });
          var box = el('div', { class: 'pe-page' }); box.style.width = vp.width + 'px'; box.style.height = vp.height + 'px';
          var cv = el('canvas'); var dpr = Math.min(window.devicePixelRatio || 1, 2);
          cv.width = Math.round(vp.width * dpr); cv.height = Math.round(vp.height * dpr);
          box.appendChild(cv); wrap.appendChild(box);
          wrap.appendChild(el('p', { class: 'pe-num' }, 'Page ' + (idx + 1) + ' sur ' + ps.length));
          var pg = { i: idx, p: p, v1: v1, vp: vp, s: s, box: box };
          pages.push(pg);
          box.addEventListener('click', function (e) { if (e.target === cv || e.target === box) place(pg, e); });
          return p.render({ canvasContext: cv.getContext('2d'), viewport: p.getViewport({ scale: s * dpr }) }).promise
            .then(function () { return p.getAnnotations(); }).then(function (an) { formFields(pg, an); });
        });
      });
      return chain;
    }).then(function () {
      if (fields.length) { hint.innerHTML = '<b>Ce PDF contient ' + fields.length + ' champ' + (fields.length > 1 ? 's' : '') + ' à remplir</b> : écrivez directement dans les cases bleues, ou choisissez un outil pour ajouter du texte ailleurs.'; hit('formulaire'); }
    });
  }

  function setTool(t) {
    tool = t;
    Array.prototype.forEach.call(bar.querySelectorAll('.pe-t'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === t); });
    var d = TOOLS.filter(function (x) { return x[0] === t; })[0];
    hint.textContent = d ? d[2] : 'Choisissez un outil ci-dessus, puis touchez la page.';
    if (wrap) wrap.classList.toggle('pe-actif', !!t);
    if (t === 'signature' && !sigPng) signPad(function () { setTool('signature'); });
  }

  /* ---------- champs de formulaire du PDF (Cerfa, etc.) ---------- */
  function formFields(pg, an) {
    an.forEach(function (a) {
      if (a.subtype !== 'Widget' || !a.fieldName || a.readOnly) return;
      var isText = a.fieldType === 'Tx', isCheck = a.fieldType === 'Btn' && a.checkBox;
      if (!isText && !isCheck) return;
      var r = pg.vp.convertToViewportRectangle(a.rect);
      var x = Math.min(r[0], r[2]), y = Math.min(r[1], r[3]), w = Math.abs(r[2] - r[0]), h = Math.abs(r[3] - r[1]);
      var f;
      if (isText) {
        f = el(a.multiLine ? 'textarea' : 'input', a.multiLine ? { class: 'pe-f' } : { type: 'text', class: 'pe-f' });
        if (a.fieldValue) f.value = a.fieldValue;
        if (a.maxLen) f.maxLength = a.maxLen;
        f.style.fontSize = Math.max(9, Math.min(h * 0.7, 16)) + 'px';
      } else {
        f = el('input', { type: 'checkbox', class: 'pe-f pe-fc' });
        f.checked = !!a.fieldValue && a.fieldValue !== 'Off';
      }
      f.setAttribute('aria-label', a.alternativeText || a.fieldName);
      f.style.left = x + 'px'; f.style.top = y + 'px'; f.style.width = w + 'px'; f.style.height = h + 'px';
      pg.box.appendChild(f);
      fields.push({ name: a.fieldName, text: isText, node: f });
    });
  }

  /* ---------- éléments ajoutés ---------- */
  function place(pg, e) {
    if (!tool) { if (!fields.length) hint.innerHTML = '<b>Choisissez d\'abord un outil</b> (Texte, Signature, Date...), puis touchez la page.'; return; }
    if (tool === 'signature' && !sigPng) { signPad(function () { place(pg, e); }); return; }
    var r = pg.box.getBoundingClientRect(), x = (e.clientX - r.left) / pg.s, y = (e.clientY - r.top) / pg.s;
    var it = { pg: pg, kind: tool, x: x, y: y, fs: 12 };
    if (tool === 'texte' || tool === 'date') { it.y = y - it.fs * 0.6; it.text = tool === 'date' ? today() : ''; }
    else if (tool === 'signature') { it.w = 150; it.h = 150 * sigPng.h / sigPng.w; it.img = sigPng.url; it.x = x - it.w / 2; it.y = y - it.h / 2; }
    else if (tool === 'coche' || tool === 'croix') { it.w = it.h = 12; it.img = mark(tool); it.x = x - 6; it.y = y - 6; }
    else if (tool === 'cacher') { it.w = 120; it.h = 20; it.x = x - 60; it.y = y - 10; }
    items.push(it); draw(it); hit(tool);
    if (tool === 'coche' || tool === 'croix' || tool === 'cacher') return;
    setTool(null);
  }

  function mark(k) {
    var c = document.createElement('canvas'); c.width = c.height = 96; var x = c.getContext('2d');
    x.strokeStyle = '#000'; x.lineWidth = 11; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
    if (k === 'coche') { x.moveTo(14, 52); x.lineTo(38, 78); x.lineTo(84, 18); } else { x.moveTo(18, 18); x.lineTo(78, 78); x.moveTo(78, 18); x.lineTo(18, 78); }
    x.stroke(); return c.toDataURL('image/png');
  }

  function draw(it) {
    var s = it.pg.s, n = el('div', { class: 'pe-it pe-' + it.kind });
    it.node = n;
    function pos() { n.style.left = it.x * s + 'px'; n.style.top = it.y * s + 'px'; if (it.w) { n.style.width = it.w * s + 'px'; n.style.height = it.h * s + 'px'; } }
    pos();
    var body;
    if (it.text != null) {
      body = el('div', { class: 'pe-txt', contenteditable: 'true', spellcheck: 'true', 'aria-label': 'Texte ajouté' });
      body.textContent = it.text; body.style.fontSize = it.fs * s + 'px';
      body.addEventListener('input', function () { it.text = body.innerText.replace(/\n$/, ''); });
      body.addEventListener('focus', function () { select(it); });
      n.appendChild(body);
      setTimeout(function () { body.focus(); }, 30);
    } else if (it.img) { n.appendChild(el('img', { src: it.img, alt: '' })); }
    var ctl = el('div', { class: 'pe-ctl' });
    var mv = el('button', { type: 'button', class: 'pe-mv', 'aria-label': 'Déplacer', title: 'Déplacer' }, '✥');
    var del = el('button', { type: 'button', 'aria-label': 'Supprimer', title: 'Supprimer' }, '✕');
    ctl.appendChild(mv);
    if (it.text != null || it.w) {
      var mi = el('button', { type: 'button', 'aria-label': 'Plus petit', title: 'Plus petit' }, '−'), pl = el('button', { type: 'button', 'aria-label': 'Plus grand', title: 'Plus grand' }, '+');
      mi.onclick = function () { size(0.85); }; pl.onclick = function () { size(1.18); };
      ctl.appendChild(mi); ctl.appendChild(pl);
    }
    if (it.kind === 'cacher') { var lg = el('button', { type: 'button', 'aria-label': 'Plus large', title: 'Plus large' }, '↔'); lg.onclick = function () { it.w *= 1.25; pos(); }; ctl.appendChild(lg); }
    ctl.appendChild(del);
    n.appendChild(ctl);
    function size(f) {
      if (it.text != null) { it.fs = Math.max(6, Math.min(48, it.fs * f)); body.style.fontSize = it.fs * s + 'px'; }
      else if (it.kind === 'cacher') { it.h = Math.max(4, it.h * f); pos(); }
      else { it.w *= f; it.h *= f; pos(); }
    }
    del.onclick = function () { n.remove(); items.splice(items.indexOf(it), 1); sel = null; };
    n.addEventListener('pointerdown', function (e) { select(it); if (it.text != null && e.target !== mv) return; if (e.target.closest('.pe-ctl') && e.target !== mv) return; drag(e); });
    function drag(e) {
      e.preventDefault(); var sx = e.clientX, sy = e.clientY, ox = it.x, oy = it.y;
      function mvf(ev) { it.x = ox + (ev.clientX - sx) / s; it.y = oy + (ev.clientY - sy) / s; pos(); }
      function up() { document.removeEventListener('pointermove', mvf); document.removeEventListener('pointerup', up); }
      document.addEventListener('pointermove', mvf); document.addEventListener('pointerup', up);
    }
    it.pg.box.appendChild(n); select(it);
  }
  function select(it) { if (sel && sel.node) sel.node.classList.remove('on'); sel = it; if (it && it.node) it.node.classList.add('on'); }
  document.addEventListener('pointerdown', function (e) { if (sel && sel.node && !sel.node.contains(e.target)) { sel.node.classList.remove('on'); sel = null; } });

  /* ---------- signature ---------- */
  function signPad(done) {
    var ov = el('div', { class: 'pe-ov', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Votre signature' });
    var bx = el('div', { class: 'pe-ovb' }, '<p><b>Signez dans le cadre</b> avec le doigt ou la souris.</p>');
    var c = el('canvas', { class: 'pe-pad', width: '900', height: '360' });
    var row = el('div', { class: 'pe-row' });
    var clr = el('button', { type: 'button', class: 'pe-lien' }, 'Effacer'), no = el('button', { type: 'button', class: 'pe-lien' }, 'Annuler'), ok = el('button', { type: 'button', class: 'go' }, 'Utiliser cette signature');
    row.appendChild(clr); row.appendChild(no); row.appendChild(ok); bx.appendChild(c); bx.appendChild(row); ov.appendChild(bx); document.body.appendChild(ov);
    var x = c.getContext('2d'), on = false, has = false, minX = 9e9, minY = 9e9, maxX = 0, maxY = 0;
    x.lineWidth = 7; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#10204a';
    function pt(e) { var r = c.getBoundingClientRect(); var p = [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]); maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]); return p; }
    c.addEventListener('pointerdown', function (e) { on = has = true; c.setPointerCapture(e.pointerId); var p = pt(e); x.beginPath(); x.moveTo(p[0], p[1]); e.preventDefault(); });
    c.addEventListener('pointermove', function (e) { if (!on) return; var p = pt(e); x.lineTo(p[0], p[1]); x.stroke(); e.preventDefault(); });
    ['pointerup', 'pointercancel'].forEach(function (ev) { c.addEventListener(ev, function () { on = false; }); });
    clr.onclick = function () { x.clearRect(0, 0, c.width, c.height); has = false; minX = minY = 9e9; maxX = maxY = 0; };
    no.onclick = function () { ov.remove(); if (tool === 'signature') setTool(null); };
    ok.onclick = function () {
      if (!has) { bx.querySelector('p').innerHTML = '<b>Le cadre est vide</b> : signez avec le doigt ou la souris.'; return; }
      var m = 8, sx = Math.max(0, minX - m), sy = Math.max(0, minY - m), w = Math.min(c.width, maxX + m) - sx, h = Math.min(c.height, maxY + m) - sy;
      var t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').drawImage(c, sx, sy, w, h, 0, 0, w, h);
      sigPng = { url: t.toDataURL('image/png'), w: w, h: h };
      ov.remove(); done && done();
    };
  }

  /* ---------- enregistrement ---------- */
  function save(go, out) {
    var actifs = items.filter(function (it) { return it.kind === 'cacher' || it.img || (it.text && it.text.trim()); });
    var remplis = fields.filter(function (f) { return f.text ? f.node.value.trim() : f.node.checked; });
    if (!actifs.length && !remplis.length) { out.innerHTML = '<p class="err">Rien n\'a été ajouté au PDF. Choisissez un outil, touchez la page, puis enregistrez.</p>'; return; }
    go.disabled = true; out.innerHTML = '<p class="status">⏳ Création du PDF...</p>';
    pdfLib().then(function (L) {
      return L.PDFDocument.load(bytes, { ignoreEncryption: true }).then(function (doc) {
        return doc.embedFont(L.StandardFonts.Helvetica).then(function (font) {
          var imgs = {}, chain = Promise.resolve();
          actifs.forEach(function (it) { if (it.img && !imgs[it.img]) chain = chain.then(function () { return doc.embedPng(it.img).then(function (im) { imgs[it.img] = im; }); }); });
          return chain.then(function () {
            var dp = doc.getPages();
            // 1. champs du formulaire
            if (fields.length) {
              var form = doc.getForm();
              fields.forEach(function (f) {
                try {
                  if (f.text) { var tf = form.getTextField(f.name); tf.setText(clean(f.node.value, font)); }
                  else { var cb = form.getCheckBox(f.name); if (f.node.checked) cb.check(); else cb.uncheck(); }
                } catch (e) {}
              });
              try { form.updateFieldAppearances(font); } catch (e) {}
            }
            // 2. éléments ajoutés
            actifs.forEach(function (it) {
              var page = dp[it.pg.i], rot = (page.getRotation().angle || 0) % 360, v1 = it.pg.v1;
              function P(x, y) { return v1.convertToPdfPoint(x, y); }
              var deg = L.degrees(rot);
              if (it.kind === 'cacher') { var a = P(it.x, it.y + it.h); page.drawRectangle({ x: a[0], y: a[1], width: it.w, height: it.h, color: L.rgb(1, 1, 1), rotate: deg }); return; }
              if (it.img) { var b = P(it.x, it.y + it.h); page.drawImage(imgs[it.img], { x: b[0], y: b[1], width: it.w, height: it.h, rotate: deg }); return; }
              it.text.split('\n').forEach(function (line, k) {
                var o = P(it.x + 2 / it.pg.s, it.y + it.fs * (1.2 * k + 0.95));
                page.drawText(clean(line, font), { x: o[0], y: o[1], size: it.fs, font: font, color: L.rgb(0, 0, 0), rotate: deg });
              });
            });
            return doc.save();
          });
        });
      });
    }).then(function (pdf) {
      hit('enregistre' + (fields.length ? '-formulaire' : ''));
      var blob = new Blob([pdf], { type: 'application/pdf' });
      out.innerHTML = '';
      var box = el('div', { class: 'res ok' }, '<p class="badge">✅ Votre PDF est prêt</p>');
      var a = el('a', { class: 'dl', href: URL.createObjectURL(blob), download: fileName }, 'Télécharger le PDF');
      box.appendChild(a);
      box.appendChild(el('p', { class: 'pe-aide' }, 'Vous pouvez encore modifier la page ci-dessus et enregistrer de nouveau. Besoin de l\'envoyer ? <a href="/envoyer-des-documents/">Envoyez-le par lien sécurisé</a>.'));
      if (window.PDFDemDocs) { var kept = el('p', { class: 'kept' }, '⏳ Enregistrement dans Mes documents...'); box.appendChild(kept);
        window.PDFDemDocs.add(fileName, blob).then(function () { kept.innerHTML = '✓ Gardé dans <a href="/mes-documents/">Mes documents</a> et dans votre compte, chiffré avec votre clé secrète.'; }).catch(function (e) { if (e && e.compte) kept.innerHTML = window.PDFDemDocs.MSG; else kept.remove(); }); }
      out.appendChild(box); go.disabled = false;
    }).catch(function (e) {
      go.disabled = false; out.innerHTML = '<p class="err">Le PDF n\'a pas pu être créé. Il est peut-être protégé ou abîmé. ' + (e && e.message ? '(' + String(e.message).slice(0, 80) + ')' : '') + '</p>';
    });
  }
  // Retire les caractères que la police standard ne sait pas écrire (émojis, etc.)
  function clean(t, font) {
    var r = '';
    for (var ch of String(t).replace(/[\u2018\u2019]/g, '\'').replace(/[\u201c\u201d\u00ab\u00bb]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/[\u00a0\u202f]/g, ' ')) { try { font.encodeText(ch); r += ch; } catch (e) {} }
    return r;
  }
})();
