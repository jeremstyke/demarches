/* PDF Démarches - outils PDF 100 % dans le navigateur. Aucun fichier n'est envoyé sur un serveur. */
(function () {
  'use strict';

  var ASSETS = (document.currentScript && document.currentScript.src || '').replace(/app\.js(\?.*)?$/, '');
  var V = ASSETS + 'vendor/';
  var LIBS = {
    pdfjs: V + 'pdf.min.js',
    worker: V + 'pdf.worker.min.js',
    pdflib: V + 'pdf-lib.min.js',
    heic: V + 'heic2any.min.js',
    jszip: V + 'jszip.min.js'
  };

  var loading = {};
  function load(src) {
    if (!loading[src]) {
      loading[src] = new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = src;
        s.onload = res;
        s.onerror = function () { delete loading[src]; rej(new Error('Impossible de charger un composant. Vérifiez votre connexion et réessayez.')); };
        document.head.appendChild(s);
      });
    }
    return loading[src];
  }
  function getPdfjs() { return load(LIBS.pdfjs).then(function () { window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIBS.worker; return window.pdfjsLib; }); }
  function getPdfLib() { return load(LIBS.pdflib).then(function () { return window.PDFLib; }); }
  function getHeic() { return load(LIBS.heic).then(function () { return window.heic2any; }); }
  function getZip() { return load(LIBS.jszip).then(function () { return window.JSZip; }); }

  /* ---------- utilitaires ---------- */
  var MAX_SIDE = 2400; // px, résolution max de rendu (environ 200 dpi en A4)

  function fmt(bytes) {
    if (bytes < 1000) return bytes + ' o';
    if (bytes < 1000 * 1000) return (bytes / 1000).toFixed(bytes < 10000 ? 1 : 0).replace('.', ',') + ' Ko';
    return (bytes / 1000 / 1000).toFixed(2).replace('.', ',') + ' Mo';
  }
  function cleanName(name, ext) {
    var base = String(name || 'document').replace(/\.[a-z0-9]{2,5}$/i, '');
    base = base.normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
    if (!base) base = 'document';
    if (base.length > 40) base = base.slice(0, 40).replace(/-+$/, '');
    return base + '.' + ext;
  }
  function isPdf(f) { return /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name); }
  function isHeic(f) { return /hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name); }
  function isImage(f) { return /^image\//i.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|hei[cf])$/i.test(f.name); }
  function readBuf(blob) { return blob.arrayBuffer ? blob.arrayBuffer() : new Response(blob).arrayBuffer(); }
  function toBlob(canvas, q) {
    return new Promise(function (res) { canvas.toBlob(function (b) { res(b); }, 'image/jpeg', q); });
  }
  function scaled(src, f) {
    var w = Math.max(1, Math.round(src.width * f)), h = Math.max(1, Math.round(src.height * f));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, w, h);
    return c;
  }

  /* ---------- Mes documents : stockage uniquement sur l'appareil (IndexedDB) ---------- */
  var HOME = ASSETS.replace(/assets\/$/, '');
  var dbp = null;
  function db() {
    if (!dbp) {
      dbp = new Promise(function (res, rej) {
        if (!window.indexedDB) return rej(new Error('noidb'));
        var r = indexedDB.open('pdf-demarches', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('docs', { keyPath: 'id' }); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error); };
      });
      dbp.catch(function () { dbp = null; });
    }
    return dbp;
  }
  function store(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('docs', mode), req = fn(t.objectStore('docs'));
        t.oncomplete = function () { res(req ? req.result : undefined); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error); };
      });
    });
  }
  // 29 nov 2026 (Jeremy) : classement des documents par catégories, pour tout le monde (sur l'appareil). Catégorie devinée d'après le nom et la page, modifiable.
  var CATS = [['identite', '🪪 Identité'], ['logement', '🏠 Logement'], ['caf', '👨‍👩‍👧 CAF'], ['mdph', '♿ MDPH'], ['impots', '💶 Impôts'], ['travail', '💼 Travail'], ['sante', '🩺 Santé'], ['vehicule', '🚗 Véhicule'], ['envoye', '📤 Envoyés'], ['autre', '📁 Autres']];
  var CATN = {}; CATS.forEach(function (c) { CATN[c[0]] = c[1]; });
  function devinerCat(name) {
    var n = (String(name || '') + ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), p = location.pathname;
    var R = [['vehicule', /carte.?grise|immatricul|certificat.?de.?cession|vehicule|controle.?technique|assurance.?auto/], ['identite', /identite|\bcni\b|passeport|titre.?de.?sejour|livret.?de.?famille|acte.?de.?naissance|permis/],
      ['caf', /\bcaf\b|allocation|\bapl\b|\brsa\b|prime.?d.?activite/], ['mdph', /mdph|handicap|\baah\b|\bpch\b|\brqth\b|certificat.?medical/], ['impots', /impot|imposition|fiscal|\btaxe\b|dgfip/],
      ['travail', /paie|salaire|bulletin|contrat.?de.?travail|france.?travail|pole.?emploi|attestation.?employeur|\bcv\b|demission/], ['sante', /ameli|vitale|mutuelle|ordonnance|\bcpam\b|sante|medical/],
      ['logement', /domicile|quittance|loyer|\bbail\b|edf|engie|electricite|\bgaz\b|internet|facture|logement|hebergement|proprietaire/]];
    for (var i = 0; i < R.length; i++) if (R[i][1].test(n)) return R[i][0];
    var P = [['caf', /^\/caf\//], ['mdph', /^\/mdph\//], ['impots', /^\/impots\//], ['travail', /^\/france-travail\//], ['sante', /^\/ameli\//], ['vehicule', /carte-grise|permis-de-conduire/], ['identite', /^\/ants\/|anef/], ['logement', /logement-social|maprimerenov/]];
    for (var j = 0; j < P.length; j++) if (P[j][1].test(p)) return P[j][0];
    return 'autre';
  }
  var Docs = {
    list: function () {
      return store('readonly', function (s) { return s.getAll(); }).then(function (a) {
        return (a || []).sort(function (x, y) { return y.date - x.date; });
      });
    },
    // 1 dec 2026 (Jeremy) : on ne garde les documents que si la personne est connectée à son compte (chiffré avec sa clé secrète)
    connecte: function () { try { return !!(localStorage.getItem('dm_s') && localStorage.getItem('dm_k')); } catch (e) { return false; } },
    MSG: '🔒 <b>Gardez vos documents dans votre compte gratuit.</b> Ils sont chiffrés sur votre appareil avec votre <b>clé secrète</b>, que vous êtes seul à avoir : personne d\'autre ne peut les ouvrir, pas même nous. <a href="/compte/?src=garder"><b>Créer mon compte gratuit</b></a>',
    add: function (name, blob, cat) {
      if (!Docs.connecte()) { var er = new Error('compte'); er.compte = 1; return Promise.reject(er); }
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
      return readBuf(blob).then(function (buf) {
        var id = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
        return store('readwrite', function (s) {
          return s.put({ id: id, name: name, type: blob.type || 'application/pdf', size: blob.size, date: Date.now(), buf: buf, cat: cat || devinerCat(name) });
        }).then(function () { try { window.dmSyncDocs && window.dmSyncDocs(); } catch (e) {} return id; });
      });
    },
    // Si le fichier a une copie dans le compte (facultatif), on la retire aussi.
    del: function (id) {
      return store('readonly', function (s) { return s.get(id); }).then(function (d) {
        if (d && d.cloud) try { window.dmCloudDel && window.dmCloudDel(d.cloud); } catch (e) {}
        return store('readwrite', function (s) { return s.delete(id); });
      });
    },
    rename: function (id, name) {
      return store('readwrite', function (s) {
        var g = s.get(id);
        g.onsuccess = function () { var d = g.result; if (d) { d.name = name; s.put(d); } };
        return g;
      });
    },
    put: function (d) { return store('readwrite', function (s) { return s.put(d); }); },
    clear: function () {
      return Docs.list().then(function (a) {
        a.forEach(function (d) { if (d.cloud) try { window.dmCloudDel && window.dmCloudDel(d.cloud); } catch (e) {} });
        return store('readwrite', function (s) { return s.clear(); });
      });
    },
    blob: function (d) { return new Blob([d.buf], { type: d.type }); }
  };
  Docs.cats = CATS; Docs.devinerCat = devinerCat;
  window.PDFDemDocs = Docs;

  /* ---------- lecture des sources en images de page ---------- */
  function imageFileToCanvas(file) {
    var p = isHeic(file)
      ? getHeic().then(function (h) { return h({ blob: file, toType: 'image/jpeg', quality: 0.92 }); }).then(function (r) { return Array.isArray(r) ? r[0] : r; })
      : Promise.resolve(file);
    return p.then(function (blob) {
      var bm = window.createImageBitmap
        ? createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function () { return createImageBitmap(blob); })
        : Promise.reject();
      return bm.catch(function () {
        return new Promise(function (res, rej) {
          var img = new Image();
          img.onload = function () { res(img); };
          img.onerror = function () { rej(new Error('Image illisible : ' + file.name)); };
          img.src = URL.createObjectURL(blob);
        });
      });
    }).then(function (img) {
      var w = img.width, h = img.height, f = Math.min(1, MAX_SIDE / Math.max(w, h));
      return scaled(img, f);
    });
  }

  function pdfToPages(buf, onStep) {
    return getPdfjs().then(function (lib) {
      return lib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
    }).then(function (doc) {
      var out = [], i = 1;
      function next() {
        if (i > doc.numPages) return Promise.resolve(out);
        return doc.getPage(i).then(function (page) {
          var vp1 = page.getViewport({ scale: 1 });
          var s = Math.min(3, MAX_SIDE / Math.max(vp1.width, vp1.height));
          var vp = page.getViewport({ scale: s });
          var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          return page.render({ canvasContext: x, viewport: vp }).promise.then(function () {
            out.push({ canvas: c, w: vp1.width, h: vp1.height });
            if (onStep) onStep('Lecture de la page ' + i + ' sur ' + doc.numPages);
            i++; return next();
          });
        });
      }
      return next();
    });
  }

  function imagePage(canvas) {
    // page au format "scan" : grand côté = hauteur A4 (842 pt)
    var r = 842 / Math.max(canvas.width, canvas.height);
    return { canvas: canvas, w: canvas.width * r, h: canvas.height * r };
  }

  function filesToPages(files, onStep) {
    var pages = [], i = 0;
    function next() {
      if (i >= files.length) return Promise.resolve(pages);
      var f = files[i++];
      if (onStep) onStep('Préparation de ' + f.name);
      var p = isPdf(f)
        ? readBuf(f).then(function (b) { return pdfToPages(b, onStep); })
        : imageFileToCanvas(f).then(function (c) { return [imagePage(c)]; });
      return p.then(function (arr) { pages = pages.concat(arr); return next(); });
    }
    return next();
  }

  /* ---------- reconstruction compressée ---------- */
  var LADDER = [[1, 0.85], [1, 0.75], [0.85, 0.7], [0.75, 0.62], [0.65, 0.56], [0.56, 0.5], [0.48, 0.45], [0.4, 0.4], [0.33, 0.36], [0.27, 0.32], [0.22, 0.28]];

  function buildPdf(pages, f, q) {
    return getPdfLib().then(function (L) {
      return L.PDFDocument.create().then(function (doc) {
        var i = 0;
        function next() {
          if (i >= pages.length) return doc.save({ useObjectStreams: true });
          var p = pages[i++];
          return toBlob(scaled(p.canvas, f), q).then(readBuf).then(function (buf) {
            return doc.embedJpg(buf);
          }).then(function (img) {
            var page = doc.addPage([p.w, p.h]);
            page.drawImage(img, { x: 0, y: 0, width: p.w, height: p.h });
            return next();
          });
        }
        return next();
      });
    });
  }

  function rasterToTarget(pages, target, onStep) {
    var k = 0, last = null;
    function next() {
      if (k >= LADDER.length) return Promise.resolve({ bytes: last, ok: false });
      var st = LADDER[k++];
      if (onStep) onStep('Compression, essai ' + k + ' sur ' + LADDER.length);
      return buildPdf(pages, st[0], st[1]).then(function (bytes) {
        last = bytes;
        if (!target || bytes.length <= target) return { bytes: bytes, ok: true };
        return next();
      });
    }
    return next();
  }

  /* ---------- actions ---------- */
  function compressPdf(file, target, onStep) {
    return readBuf(file).then(function (buf) {
      if (target && buf.byteLength <= target) return { bytes: new Uint8Array(buf), ok: true, kept: true };
      // 1) essai sans perte (garde le texte sélectionnable)
      return getPdfLib().then(function (L) {
        return L.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (d) { return d.save({ useObjectStreams: true }); })
          .catch(function () { return null; });
      }).then(function (lossless) {
        if (lossless && target && lossless.length <= target) return { bytes: lossless, ok: true, kept: true };
        // 2) reconstruction en images compressées
        return pdfToPages(buf, onStep).then(function (pages) { return rasterToTarget(pages, target, onStep); });
      });
    });
  }

  function mergeFiles(files, target, onStep) {
    return getPdfLib().then(function (L) {
      return L.PDFDocument.create().then(function (doc) {
        var i = 0;
        function next() {
          if (i >= files.length) return doc.save({ useObjectStreams: true });
          var f = files[i++];
          if (onStep) onStep('Ajout de ' + f.name);
          if (isPdf(f)) {
            return readBuf(f).then(function (b) { return L.PDFDocument.load(b, { ignoreEncryption: true }); })
              .then(function (src) { return doc.copyPages(src, src.getPageIndices()); })
              .then(function (ps) { ps.forEach(function (p) { doc.addPage(p); }); return next(); });
          }
          return imageFileToCanvas(f).then(function (c) {
            var pg = imagePage(c);
            return toBlob(c, 0.85).then(readBuf).then(function (buf) { return doc.embedJpg(buf); }).then(function (img) {
              var page = doc.addPage([pg.w, pg.h]);
              page.drawImage(img, { x: 0, y: 0, width: pg.w, height: pg.h });
              return next();
            });
          });
        }
        return next();
      });
    }).then(function (bytes) {
      if (!target || bytes.length <= target) return { bytes: bytes, ok: true };
      return filesToPages(files, onStep).then(function (pages) { return rasterToTarget(pages, target, onStep); });
    });
  }

  function splitPdf(file, onStep) {
    return readBuf(file).then(function (buf) {
      return getPdfLib().then(function (L) {
        return L.PDFDocument.load(buf, { ignoreEncryption: true }).then(function (src) {
          var n = src.getPageCount(), outs = [], i = 0;
          function next() {
            if (i >= n) return outs;
            var idx = i++;
            if (onStep) onStep('Page ' + (idx + 1) + ' sur ' + n);
            return L.PDFDocument.create().then(function (d) {
              return d.copyPages(src, [idx]).then(function (ps) { d.addPage(ps[0]); return d.save(); });
            }).then(function (b) { outs.push(b); return next(); });
          }
          return next();
        });
      });
    });
  }

  function imageToJpg(file, target, min, onStep) {
    return imageFileToCanvas(file).then(function (c) {
      var k = 0, last = null, firstOk = null;
      var steps = [[1, 0.92]].concat(LADDER);
      function next() {
        if (k >= steps.length) return { blob: firstOk || last, ok: !!firstOk };
        var st = steps[k++];
        if (onStep) onStep('Compression, essai ' + k);
        return toBlob(scaled(c, st[0]), st[1]).then(function (b) {
          last = b;
          if ((!target || b.size <= target) && (!min || b.size >= min)) return { blob: b, ok: true };
          if (target && b.size <= target && min && b.size < min) return { blob: b, ok: false, tooSmall: true };
          return next();
        });
      }
      return next();
    });
  }

  /* ---------- interface ---------- */
  var MODES = {
    compress: { label: 'Réduire un PDF', accept: 'application/pdf,.pdf', multi: true, hint: 'Déposez un ou plusieurs PDF.' },
    topdf: { label: 'Photos en PDF', accept: 'image/*,.heic,.heif', multi: true, hint: 'Déposez vos photos (JPG, PNG, HEIC d\'iPhone). Elles seront réunies dans un seul PDF, dans l\'ordre.' },
    merge: { label: 'Fusionner', accept: 'application/pdf,.pdf,image/*,.heic,.heif', multi: true, hint: 'Déposez plusieurs PDF ou photos (recto puis verso, par exemple). Vous obtenez un seul PDF.' },
    image: { label: 'Réduire une photo', accept: 'image/*,.heic,.heif', multi: true, hint: 'Déposez une ou plusieurs photos. Vous obtenez des JPG légers, HEIC compris.' },
    split: { label: 'Séparer les pages', accept: 'application/pdf,.pdf', multi: false, hint: 'Déposez un PDF : chaque page devient un fichier séparé.' }
  };
  var ORGS = [['1m', 'CAF'], ['2m', 'MDPH'], ['2m', 'France Travail'], ['5m', 'Impôts'], ['1m', 'ANTS (carte grise)'], ['5m', 'ANEF (titre de séjour)'], ['2m', 'Ameli (photo carte Vitale)'], ['4m', 'Assurance retraite'], ['3m', 'MSA'], ['2m', 'URSSAF'], ['5m', "MaPrimeRénov'"], ['1m', 'Logement social'], ['2m', 'Dossier social étudiant'], ['2m', 'Inscription université'], ['1m', 'Association']];
  var SIZES = [['', 'Le plus léger possible'], ['100k', '100 Ko'], ['200k', '200 Ko'], ['300k', '300 Ko'], ['500k', '500 Ko'], ['1m', '1 Mo'], ['2m', '2 Mo'], ['3m', '3 Mo'], ['4m', '4 Mo'], ['5m', '5 Mo'], ['10m', '10 Mo']];
  function sizeBytes(code) {
    if (!code) return 0;
    var n = parseFloat(code), u = code.slice(-1);
    // marge de 3 % pour passer sous la limite quelle que soit la façon de compter
    return Math.floor(n * (u === 'm' ? 1000000 : 1000) * 0.97);
  }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }

  function mount(root) {
    var mode = root.getAttribute('data-mode') || 'compress';
    var size = root.getAttribute('data-size') || '1m';
    var min = parseInt(root.getAttribute('data-min') || '0', 10) || 0;
    var label = root.getAttribute('data-label') || '';
    var files = [];

    root.innerHTML = '';
    var tabs = el('div', { class: 'tool-tabs', role: 'tablist' });
    Object.keys(MODES).forEach(function (m) {
      var b = el('button', { type: 'button', role: 'tab', 'data-m': m, class: 'tab' + (m === mode ? ' on' : '') }, MODES[m].label);
      b.onclick = function () { mode = m; files = []; render(); };
      tabs.appendChild(b);
    });
    var drop = el('label', { class: 'drop' });
    var input = el('input', { type: 'file', class: 'sr' });
    var dropText = el('span', { class: 'drop-text' });
    drop.appendChild(input); drop.appendChild(dropText);
    var pick = el('div', { class: 'pick' });
    var pickBtn = el('button', { type: 'button', class: 'pick-btn' }, '📁 Prendre dans Mes documents');
    var pickList = el('div', { class: 'pick-list' });
    pick.appendChild(pickBtn); pick.appendChild(pickList); pick.style.display = 'none';
    function refreshPick() {
      Docs.list().then(function (a) { pick.style.display = a.length ? '' : 'none'; pickBtn.textContent = '📁 Prendre dans Mes documents (' + a.length + ')'; }).catch(function () {});
    }
    pickBtn.onclick = function () {
      if (pickList.innerHTML) { pickList.innerHTML = ''; return; }
      Docs.list().then(function (a) {
        a.forEach(function (d) {
          var b = el('button', { type: 'button', class: 'pick-item' }, '+ ' + d.name.replace(/</g, '&lt;') + ' <em>' + fmt(d.size) + '</em>');
          b.onclick = function () { add([new File([Docs.blob(d)], d.name, { type: d.type })]); b.disabled = true; };
          pickList.appendChild(b);
        });
      });
    };
    var list = el('ul', { class: 'files' });
    var opts = el('div', { class: 'opts' });
    var sel = el('select', { 'aria-label': 'Taille maximale' });
    // 15 nov 2026 (Jeremy) : choisir directement l'organisme, sa limite est appliquée (mêmes limites que les pages de chaque organisme)
    var g1 = el('optgroup', { label: 'Pour un organisme' }), g2 = el('optgroup', { label: 'Taille exacte' });
    ORGS.forEach(function (s) { g1.appendChild(el('option', { value: s[0] }, s[1] + ' (' + s[0].replace('k', ' Ko').replace('m', ' Mo') + ' max)')); });
    SIZES.forEach(function (s) { var o = el('option', { value: s[0] }, s[1]); if (s[0] === size) o.selected = true; g2.appendChild(o); });
    sel.appendChild(g1); sel.appendChild(g2);
    var optLabel = el('label', { class: 'opt' }, '<span>Taille maximale par fichier</span>');
    optLabel.appendChild(sel);
    opts.appendChild(optLabel);
    if (label) opts.appendChild(el('p', { class: 'preset' }, 'Réglage conseillé pour ' + label + ' : <b>' + sel.options[sel.selectedIndex].text + '</b>' + (min ? ' (minimum ' + fmt(min) + ')' : '')));
    var go = el('button', { type: 'button', class: 'go' }, 'Lancer');
    var status = el('p', { class: 'status', 'aria-live': 'polite' });
    var results = el('div', { class: 'results' });
    var priv = el('p', { class: 'privacy' }, '🔒 Vos fichiers restent sur votre appareil : rien n\'est envoyé sur Internet.');
    [tabs, drop, pick, list, opts, go, status, results, priv].forEach(function (n) { root.appendChild(n); });
    refreshPick();

    function render() {
      tabs.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === mode); });
      input.accept = MODES[mode].accept; input.multiple = MODES[mode].multi; input.value = '';
      dropText.innerHTML = '<b>Choisir des fichiers</b> ou les glisser ici<small>' + MODES[mode].hint + '</small>';
      opts.style.display = mode === 'split' ? 'none' : '';
      go.textContent = { compress: 'Réduire la taille', topdf: 'Créer le PDF', merge: 'Fusionner en un PDF', image: 'Réduire les photos', split: 'Séparer les pages' }[mode];
      list.innerHTML = ''; results.innerHTML = ''; status.textContent = '';
      files.forEach(function (f, i) {
        var li = el('li', null, '<span>' + f.name.replace(/</g, '&lt;') + '</span><em>' + fmt(f.size) + '</em>');
        if (files.length > 1 && (mode === 'merge' || mode === 'topdf')) {
          var up = el('button', { type: 'button', title: 'Monter', 'aria-label': 'Monter' }, '↑');
          up.onclick = function () { if (i > 0) { var t = files[i - 1]; files[i - 1] = files[i]; files[i] = t; render(); } };
          li.appendChild(up);
        }
        var x = el('button', { type: 'button', title: 'Retirer', 'aria-label': 'Retirer' }, '✕');
        x.onclick = function () { files.splice(i, 1); render(); };
        li.appendChild(x);
        list.appendChild(li);
      });
      go.disabled = !files.length;
    }

    function add(fl) {
      var arr = Array.prototype.slice.call(fl || []);
      var okType = arr.filter(function (f) { return mode === 'compress' || mode === 'split' ? isPdf(f) : (mode === 'merge' ? (isPdf(f) || isImage(f)) : isImage(f)); });
      if (okType.length < arr.length) status.textContent = 'Certains fichiers ont été ignorés (format non adapté à cet outil).';
      files = MODES[mode].multi ? files.concat(okType) : okType.slice(0, 1);
      var msg = status.textContent; render(); status.textContent = msg;
    }
    input.onchange = function () { add(input.files); };
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { add(e.dataTransfer.files); });

    function result(blobOrBytes, name, ok, target, note) {
      var blob = blobOrBytes instanceof Blob ? blobOrBytes : new Blob([blobOrBytes], { type: 'application/pdf' });
      var url = URL.createObjectURL(blob);
      var box = el('div', { class: 'res ' + (ok ? 'ok' : 'warn') });
      var badge = ok ? (target ? '✅ ' + fmt(blob.size) + ', sous la limite' : '✅ ' + fmt(blob.size)) : '⚠️ ' + fmt(blob.size) + ', encore trop lourd';
      box.innerHTML = '<p class="badge">' + badge + '</p>';
      var nameIn = el('input', { type: 'text', value: name, 'aria-label': 'Nom du fichier', spellcheck: 'false' });
      var a = el('a', { class: 'dl', href: url, download: name }, 'Télécharger');
      nameIn.oninput = function () { a.setAttribute('download', nameIn.value || name); };
      var row = el('div', { class: 'row' }); row.appendChild(nameIn); row.appendChild(a); box.appendChild(row);
      if (note) box.appendChild(el('p', { class: 'note' }, note));
      // 28 nov 2026 (Jeremy) : chaque fichier préparé est gardé automatiquement dans Mes documents (sur l'appareil seulement)
      var kept = el('p', { class: 'kept' }, '⏳ Enregistrement dans Mes documents...');
      box.appendChild(kept);
      var docId = null;
      Docs.add(nameIn.value || name, blob).then(function (id) {
        docId = id;
        kept.innerHTML = '✓ Gardé dans <a href="' + HOME + 'mes-documents/">Mes documents</a> et dans votre compte, chiffré avec votre clé secrète. ';
        var undo = el('button', { type: 'button', class: 'link-btn' }, 'Ne pas garder');
        undo.onclick = function () { Docs.del(docId).then(function () { kept.textContent = 'Retiré de Mes documents.'; refreshPick(); }); };
        kept.appendChild(undo);
        refreshPick();
      }).catch(function (e) { if (e && e.compte) kept.innerHTML = Docs.MSG; else kept.textContent = 'Ce navigateur ne permet pas de garder le fichier (navigation privée ?). Téléchargez-le.'; });
      var renT = 0;
      nameIn.addEventListener('input', function () { clearTimeout(renT); renT = setTimeout(function () { if (docId) Docs.rename(docId, nameIn.value || name); }, 600); });
      a.addEventListener('click', function () { try { window.dmHit && window.dmHit('pdf', 'telecharge:' + mode); } catch (e) {} });
      // 1 dec 2026 (Jeremy) : rendre l'envoi de documents plus visible
      box.appendChild(el('p', { class: 'note' })).innerHTML = '📤 <a href="' + HOME + 'envoyer-des-documents/?src=resultat">Envoyer ce fichier à quelqu\'un par lien sécurisé</a>';
      results.appendChild(box);
      // 2 déc 2026 (Jeremy) : une bannière sous les fichiers prêts (une seule par page, pas collée au bouton Télécharger).
      if (!results.dmPub && window.dmAd) results.dmPub = window.dmAd(results, true);
    }

    go.onclick = function () {
      if (!files.length) return;
      var target = mode === 'split' ? 0 : sizeBytes(sel.value);
      results.innerHTML = ''; go.disabled = true;
      var step = function (t) { status.textContent = '⏳ ' + t + '...'; };
      var job;
      if (mode === 'compress') {
        var i = 0;
        job = (function next() {
          if (i >= files.length) return Promise.resolve();
          var f = files[i++];
          return compressPdf(f, target, step).then(function (r) {
            var note = r.kept ? 'Le texte reste sélectionnable.' : 'Le PDF a été reconstruit en images compressées : il reste lisible, mais le texte n\'est plus sélectionnable.';
            if (!r.ok) note = 'Impossible de descendre sous la limite sans rendre le document illisible. Essayez de séparer les pages, puis d\'envoyer plusieurs fichiers.';
            result(r.bytes, cleanName(f.name, 'pdf'), r.ok, target, note);
            return next();
          });
        })();
      } else if (mode === 'merge' || mode === 'topdf') {
        job = mergeFiles(files, target, step).then(function (r) {
          result(r.bytes, cleanName(files.length === 1 ? files[0].name : 'documents-fusionnes', 'pdf'), r.ok, target,
            r.ok ? files.length + ' fichier(s) réunis, ' + 'dans l\'ordre de la liste.' : 'Trop de pages pour cette limite. Séparez le dossier en plusieurs fichiers.');
        });
      } else if (mode === 'image') {
        var j = 0;
        job = (function next() {
          if (j >= files.length) return Promise.resolve();
          var f = files[j++];
          return imageToJpg(f, target, min, step).then(function (r) {
            result(r.blob, cleanName(f.name, 'jpg'), r.ok, target, r.tooSmall ? 'La photo est sous le minimum demandé : utilisez une photo de meilleure qualité.' : (r.ok ? '' : 'Impossible d\'atteindre cette taille.'));
            return next();
          });
        })();
      } else {
        var f = files[0];
        job = splitPdf(f, step).then(function (outs) {
          outs.forEach(function (b, k) { result(b, cleanName(f.name, 'pdf').replace(/\.pdf$/, '-page-' + (k + 1) + '.pdf'), true, 0, ''); });
          if (outs.length > 1) {
            return getZip().then(function (Z) {
              var z = new Z();
              outs.forEach(function (b, k) { z.file(cleanName(f.name, 'pdf').replace(/\.pdf$/, '-page-' + (k + 1) + '.pdf'), b); });
              return z.generateAsync({ type: 'blob' });
            }).then(function (zb) {
              var a = el('a', { class: 'dl zip', href: URL.createObjectURL(zb), download: cleanName(f.name, 'zip') }, 'Tout télécharger (.zip)');
              results.insertBefore(a, results.firstChild);
            });
          }
        });
      }
      job.then(function () {
        try { window.dmHit && window.dmHit('pdf', 'outil:' + mode + ':' + (sel.value || '') + ':' + files.length); } catch (e) {}
        status.textContent = '✔️ Terminé. Le nom du fichier est déjà nettoyé (sans accents ni espaces), vous pouvez le modifier avant de télécharger.';
      }).catch(function (e) {
        console.error(e);
        status.textContent = '❌ ' + (e && e.message && /charger/.test(e.message) ? e.message : 'Ce fichier n\'a pas pu être traité (fichier protégé ou endommagé ?).');
      }).then(function () { go.disabled = false; });
    };

    render();
  }

  function mountDocs(root) {
    var synchro = false, filtre = 'tous';
    function draw() {
      Docs.list().then(function (a) {
        root.innerHTML = '';
        // 1 dec 2026 (Jeremy) : Mes documents est dans le compte (gratuit), chiffré avec la clé secrète de la personne
        if (!Docs.connecte()) {
          root.appendChild(el('div', { class: 'cpt-pub', style: 'border:0;box-shadow:none;background:#E3F3E9;border-radius:14px;padding:16px 18px;margin:0 0 16px;line-height:1.5;color:#17633C' }, '<p style="margin:0 0 8px;font-size:1.1em;color:#17633C"><b>🔒 Vos documents, dans votre compte gratuit</b></p><p style="margin:0 0 8px;color:#17633C">Connectez-vous pour garder vos papiers ici et les retrouver sur tous vos appareils.</p><ul style="margin:0 0 12px;padding-left:20px"><li><b>Chiffrés sur votre appareil</b> avant d\'être sauvegardés.</li><li>Avec votre <b>clé secrète</b>, que vous êtes seul à avoir.</li><li><b>Personne d\'autre ne peut les ouvrir</b>, pas même nous.</li></ul><p style="margin:0"><a href="/compte/?src=mes-documents" style="display:inline-block;background:#17784A;color:#fff;font-weight:700;padding:12px 18px;border-radius:10px;text-decoration:none">Créer mon compte gratuit</a> <a href="/compte/?src=mes-documents" style="margin-left:10px;color:#17633C;font-weight:700">Me connecter</a></p>'));
          if (!a.length) { tools([]); quandFini(); return; }
        }
        if (!a.length) {
          root.innerHTML = '<p class="empty">Aucun document pour l\'instant. Chaque fichier que vous préparez avec un outil est gardé ici automatiquement, chiffré avec votre clé secrète.</p>';
          tools([]);
          quandFini();
          return;
        }
        var total = a.reduce(function (t, d) { return t + d.size; }, 0);
        var nc = a.filter(function (d) { return d.cloud; }).length;
        root.appendChild(el('p', { class: 'docs-sum' }, a.length + ' document(s), ' + fmt(total) + ' au total, gardés sur cet appareil' + (nc ? ', dont ' + nc + ' sauvegardé(s) dans votre compte ☁️' : '') + '.'));
        var connecte = false; try { connecte = !!(localStorage.getItem('dm_s') && localStorage.getItem('dm_k')); } catch (e) {}
        // 1 dec 2026 (Jeremy) : documents gardés avant l'obligation du compte : on pousse à se connecter pour les mettre à l'abri
        if (connecte) root.appendChild(el('p', { class: 'docs-warn' }, '☁️ Vos documents sont sauvegardés dans votre compte, chiffrés avec votre clé secrète.'));
        else root.appendChild(el('p', { class: 'docs-warn' }, '⚠️ <b>Ces documents ne sont pas encore dans votre compte.</b> Ils ont été gardés sur ce téléphone avant la création des comptes, et s\'effaceront si vous videz les données du navigateur. <a href="/compte/?src=mes-documents"><b>Connectez-vous</b></a> : ils seront mis à l\'abri dans votre compte, chiffrés avec votre clé secrète.'));
        a.forEach(function (d) { if (!CATN[d.cat]) d.cat = devinerCat(d.name); });
        var nb = {}; a.forEach(function (d) { nb[d.cat] = (nb[d.cat] || 0) + 1; });
        if (filtre !== 'tous' && !nb[filtre]) filtre = 'tous';
        var chips = el('div', { class: 'docs-cats', role: 'tablist' });
        [['tous', 'Tous']].concat(CATS.filter(function (c) { return nb[c[0]]; })).forEach(function (c) {
          var b = el('button', { type: 'button', class: 'dc' + (filtre === c[0] ? ' on' : ''), 'aria-pressed': filtre === c[0] ? 'true' : 'false' }, c[1] + ' <span>' + (c[0] === 'tous' ? a.length : nb[c[0]]) + '</span>');
          b.onclick = function () { filtre = c[0]; draw(); }; chips.appendChild(b);
        });
        root.appendChild(chips);
        CATS.forEach(function (c) {
          var lot = a.filter(function (d) { return d.cat === c[0] && (filtre === 'tous' || filtre === c[0]); });
          if (!lot.length) return;
          root.appendChild(el('h3', { class: 'docs-h' }, c[1]));
          var ul = el('ul', { class: 'docs' });
          lot.forEach(function (d) {
            var li = el('li');
            var date = new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
            li.appendChild(el('span', { class: 'd-name' }, (/pdf/.test(d.type) ? '📄 ' : '🖼️ ') + d.name.replace(/</g, '&lt;') + '<small>' + fmt(d.size) + ' · ' + date + (d.cloud ? ' · ☁️ dans le compte' : '') + '</small>'));
            var sel = el('select', { class: 'd-cat', 'aria-label': 'Catégorie de ' + d.name.replace(/"/g, '') });
            CATS.forEach(function (k) { var o = el('option', { value: k[0] }, k[1]); if (k[0] === d.cat) o.selected = true; sel.appendChild(o); });
            sel.onchange = function () { d.cat = sel.value; d.catAt = Date.now(); Docs.put(d).then(function () { draw(); try { window.dmSyncDocs && window.dmSyncDocs(); } catch (e) {} }); };
            var dl = el('a', { class: 'dl', href: URL.createObjectURL(Docs.blob(d)), download: d.name }, 'Télécharger');
            var del = el('button', { type: 'button', class: 'del', 'aria-label': 'Supprimer' }, 'Supprimer');
            del.onclick = function () { if (confirmDel(del)) Docs.del(d.id).then(draw); };
            li.appendChild(sel); li.appendChild(dl); li.appendChild(del); ul.appendChild(li);
          });
          root.appendChild(ul);
        });
        var all = el('button', { type: 'button', class: 'del all' }, 'Tout supprimer');
        all.onclick = function () { if (confirmDel(all)) Docs.clear().then(draw); };
        root.appendChild(all);
        tools(a);
        quandFini();
      }).catch(function () {
        root.innerHTML = '<p class="empty">Votre navigateur ne permet pas d\'enregistrer des documents (navigation privée ?). Les outils restent utilisables normalement.</p>';
      });
    }
    // Avec un compte (facultatif) : synchro chiffrée une fois par affichage de la page, puis on redessine si des fichiers sont arrivés.
    function quandFini() {
      if (synchro || !window.dmSyncDocs) return; synchro = true;
      try { window.dmSyncDocs().then(function (r) { if (r && (r.down || r.up)) draw(); }); } catch (e) {}
    }
        // 28 nov 2026 (Jeremy) : sauvegarde complète (un .zip avec tous les documents) et restauration, toujours sans rien envoyer sur Internet
    function tools(a) {
      // 30 nov 2026 (Jeremy) : section repliée pour alléger la page
      var box = el('details', { class: 'docs-tools' });
      box.appendChild(el('summary', {}, '<b>Sauvegarder ou récupérer mes documents</b>'));
      box.appendChild(el('p', {}, 'Pour retrouver vos documents sur un autre appareil, ou après avoir effacé les données du navigateur : téléchargez une sauvegarde, puis restaurez-la.'));
      var row = el('div', { class: 'row' });
      if (a.length) {
        var exp = el('button', { type: 'button', class: 'dl' }, '⬇️ Tout télécharger (sauvegarde .zip)');
        exp.onclick = function () {
          exp.disabled = true; exp.textContent = '⏳ Préparation...';
          getZip().then(function (Z) {
            var z = new Z(), seen = {}, man = [];
            a.forEach(function (d) {
              var n = d.name || 'document', k = 1, base = n;
              while (seen[n]) { n = base.replace(/(\.[a-z0-9]+)?$/i, '-' + (++k) + '$1'); }
              seen[n] = 1; z.file(n, d.buf); man.push({ file: n, name: d.name, type: d.type, date: d.date, cat: d.cat });
            });
            z.file('mes-documents.json', JSON.stringify({ site: 'pdfdemarches.fr', version: 1, docs: man }));
            return z.generateAsync({ type: 'blob' });
          }).then(function (zb) {
            var l = document.createElement('a'); l.href = URL.createObjectURL(zb);
            l.download = 'mes-documents-' + new Date().toISOString().slice(0, 10) + '.zip'; document.body.appendChild(l); l.click(); l.remove();
            exp.disabled = false; exp.textContent = '⬇️ Tout télécharger (sauvegarde .zip)';
            try { window.dmHit && window.dmHit('pdf', 'sauvegarde:' + a.length); } catch (e) {}
          }).catch(function () { exp.disabled = false; exp.textContent = 'Échec, réessayez'; });
        };
        row.appendChild(exp);
      }
      var inp = el('input', { type: 'file', accept: '.zip,.pdf,image/*', multiple: 'multiple', hidden: 'hidden' });
      var imp = el('button', { type: 'button', class: 'keep' }, '⬆️ Restaurer une sauvegarde ou ajouter des fichiers');
      imp.onclick = function () { inp.click(); };
      inp.onchange = function () {
        var fs = Array.prototype.slice.call(inp.files || []); if (!fs.length) return;
        imp.disabled = true; imp.textContent = '⏳ Import...';
        var n = 0;
        fs.reduce(function (p, f) {
          return p.then(function () {
            if (/\.zip$/i.test(f.name)) {
              return getZip().then(function (Z) { return Z.loadAsync(f); }).then(function (z) {
                var mf = z.file('mes-documents.json');
                return (mf ? mf.async('string').then(JSON.parse) : Promise.resolve(null)).then(function (m) {
                  var list = m && m.docs ? m.docs : Object.keys(z.files).filter(function (k) { return !z.files[k].dir && k !== 'mes-documents.json'; }).map(function (k) { return { file: k, name: k.split('/').pop() }; });
                  return list.reduce(function (q, d) {
                    return q.then(function () {
                      var zf = z.file(d.file); if (!zf) return;
                      return zf.async('arraybuffer').then(function (buf) {
                        var t = d.type || (/\.pdf$/i.test(d.name) ? 'application/pdf' : /\.png$/i.test(d.name) ? 'image/png' : 'image/jpeg');
                        n++; return Docs.put({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 8), name: d.name, type: t, size: buf.byteLength, date: d.date || Date.now(), buf: buf, cat: CATN[d.cat] ? d.cat : devinerCat(d.name) });
                      });
                    });
                  }, Promise.resolve());
                });
              });
            }
            n++; return Docs.add(f.name, f);
          });
        }, Promise.resolve()).then(function () { imp.textContent = '✓ ' + n + ' document(s) ajouté(s)'; setTimeout(draw, 1200); })
          .catch(function () { imp.disabled = false; imp.textContent = 'Ce fichier n\'a pas pu être lu'; });
      };
      row.appendChild(imp); box.appendChild(row); box.appendChild(inp);
      box.appendChild(el('p', { class: 'note' }, 'La sauvegarde contient vos pièces (identité, impôts, RIB...) : gardez-la dans un endroit sûr et ne l\'envoyez à personne.'));
      root.appendChild(box);
    }
    // double appui pour confirmer, sans boîte de dialogue
    function confirmDel(b) {
      if (b.getAttribute('data-ok')) return true;
      var t = b.textContent; b.setAttribute('data-ok', '1'); b.textContent = 'Confirmer ?';
      setTimeout(function () { b.removeAttribute('data-ok'); b.textContent = t; }, 3000);
      return false;
    }
    draw();
  }

  document.querySelectorAll('[data-tool]').forEach(mount);
  document.querySelectorAll('[data-mydocs]').forEach(mountDocs);

  /* ---------- 28 nov 2026 : outils partagés (Préparer mon dossier) et newsletter ---------- */
  window.PDFDemCore = { mergeFiles: mergeFiles, getZip: getZip, cleanName: cleanName, fmt: fmt, isPdf: isPdf, isImage: isImage };
  (function newsletter() {
    return; // 10 déc 2026 : lettre des démarches retirée
    var foot = document.querySelector('footer .freres');
    if (!foot || document.querySelector('.nl-box')) return;
    var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack';
    var box = document.createElement('form');
    box.className = 'nl-box';
    box.innerHTML = '<p class="nl-t"><b>La lettre des démarches</b> Aides, droits, nouveautés des administrations et astuces pour vos dossiers (CAF, impôts, ANTS, France Travail...), expliqués simplement. 2 e-mails par mois au maximum, désinscription en un clic.</p>' +
      '<div class="nl-row"><input type="email" required placeholder="Votre adresse e-mail" aria-label="Votre adresse e-mail" autocomplete="email"><button type="submit">Je m\'inscris</button></div><p class="nl-m" role="status"></p>';
    foot.parentNode.insertBefore(box, foot);
    box.addEventListener('submit', function (e) {
      e.preventDefault();
      var i = box.querySelector('input'), b = box.querySelector('button'), m = box.querySelector('.nl-m');
      b.disabled = true; m.textContent = 'Envoi...';
      fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'nl_inscrire', email: i.value, src: location.pathname.slice(0, 60) }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          b.disabled = false;
          m.textContent = j.deja ? 'Vous êtes déjà inscrit, merci !' : j.ok ? 'Presque fini : cliquez sur le lien reçu par e-mail pour confirmer.' : j.raison === 'limite' ? 'Trop d\'essais, réessayez dans une heure.' : j.raison === 'email' ? 'Cette adresse e-mail ne semble pas valide.' : 'Oups, réessayez dans un instant.';
          if (j.ok) { i.value = ''; try { window.dmHit && window.dmHit('lead', 'newsletter'); } catch (x) {} }
        }).catch(function () { b.disabled = false; m.textContent = 'Pas de connexion, réessayez.'; });
    });
  })();
})();
