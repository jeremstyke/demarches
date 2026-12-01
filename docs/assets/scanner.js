/* PDF Démarches : « Scanner un document » avec l'appareil photo (30 nov 2026).
   Tout se fait sur l'appareil : détection de la feuille, redressement, effet scan, PDF. Rien n'est envoyé. */
(function () {
  'use strict';
  var root = document.querySelector('[data-scanner]'); if (!root) return;
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'scan:' + t); } catch (e) {} }
  function fmt(n) { return n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  function loadScript(src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function pdfLib() { return window.PDFLib ? Promise.resolve(window.PDFLib) : loadScript('/assets/vendor/pdf-lib.min.js').then(function () { return window.PDFLib; }); }
  function heic() { return window.heic2any ? Promise.resolve(window.heic2any) : loadScript('/assets/vendor/heic2any.min.js').then(function () { return window.heic2any; }); }

  var pages = [];   // { out: canvas final (redressé, filtré, tourné) }
  var cur = null;   // page en cours de réglage : { src, pts, filtre, rot }
  var MAXSRC = 2600, MAXOUT = 2000;

  /* ---------- Chargement de la photo ---------- */
  function lireImage(file) {
    var p = /heic|heif/i.test(file.type) || /\.hei[cf]$/i.test(file.name) ? heic().then(function (h) { return h({ blob: file, toType: 'image/jpeg', quality: 0.92 }); }).then(function (b) { return Array.isArray(b) ? b[0] : b; }) : Promise.resolve(file);
    return p.then(function (blob) {
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () {
          var k = Math.min(1, MAXSRC / Math.max(im.naturalWidth, im.naturalHeight));
          var c = el('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c);
        };
        im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('image')); };
        im.src = u;
      });
    });
  }

  /* ---------- Détection automatique de la feuille ---------- */
  // Image réduite, seuil d'Otsu, plus grande zone claire, puis ses 4 coins extrêmes.
  function detecter(src) {
    var W = src.width, H = src.height, k = Math.min(1, 360 / Math.max(W, H));
    var w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
    var c = el('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(src, 0, 0, w, h);
    var d = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h), hist = new Array(256).fill(0), i;
    for (i = 0; i < w * h; i++) { var v = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000 | 0; g[i] = v; hist[v]++; }
    var tot = w * h, sum = 0, sB = 0, wB = 0, best = 0, th = 128;
    for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = tot - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, b = wB * wF * (mB - mF) * (mB - mF); if (b > best) { best = b; th = i; } }
    var lab = new Int32Array(w * h), n = 0, bigL = 0, bigN = 0, st = new Int32Array(w * h);
    for (i = 0; i < w * h; i++) {
      if (g[i] <= th || lab[i]) continue;
      n++; var sp = 0, cnt = 0; st[sp++] = i; lab[i] = n;
      while (sp) { var p = st[--sp], px = p % w, py = (p / w) | 0; cnt++;
        if (px > 0 && !lab[p - 1] && g[p - 1] > th) { lab[p - 1] = n; st[sp++] = p - 1; }
        if (px < w - 1 && !lab[p + 1] && g[p + 1] > th) { lab[p + 1] = n; st[sp++] = p + 1; }
        if (py > 0 && !lab[p - w] && g[p - w] > th) { lab[p - w] = n; st[sp++] = p - w; }
        if (py < h - 1 && !lab[p + w] && g[p + w] > th) { lab[p + w] = n; st[sp++] = p + w; } }
      if (cnt > bigN) { bigN = cnt; bigL = n; }
    }
    var defaut = [[W * 0.04, H * 0.04], [W * 0.96, H * 0.04], [W * 0.96, H * 0.96], [W * 0.04, H * 0.96]];
    if (bigN < tot * 0.12 || bigN > tot * 0.97) return { pts: defaut, auto: false };
    var tl = [0, 0, 1e9], tr = [0, 0, -1e9], br = [0, 0, -1e9], bl = [0, 0, 1e9];
    for (i = 0; i < w * h; i++) { if (lab[i] !== bigL) continue; var X = i % w, Y = (i / w) | 0;
      if (X + Y < tl[2]) tl = [X, Y, X + Y]; if (X + Y > br[2]) br = [X, Y, X + Y];
      if (X - Y > tr[2]) tr = [X, Y, X - Y]; if (X - Y < bl[2]) bl = [X, Y, X - Y]; }
    var pts = [tl, tr, br, bl].map(function (q) { return [(q[0] + 0.5) / k, (q[1] + 0.5) / k]; });
    // Quadrilatère trop petit ou aplati : on garde le cadre par défaut.
    var aire = Math.abs(((pts[0][0] * pts[1][1] - pts[1][0] * pts[0][1]) + (pts[1][0] * pts[2][1] - pts[2][0] * pts[1][1]) + (pts[2][0] * pts[3][1] - pts[3][0] * pts[2][1]) + (pts[3][0] * pts[0][1] - pts[0][0] * pts[3][1])) / 2);
    if (aire < W * H * 0.1) return { pts: defaut, auto: false };
    return { pts: pts, auto: true };
  }

  /* ---------- Redressement (homographie) ---------- */
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function solve(A, b) { // Gauss, 8x8
    var n = b.length, M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) { var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; var t = M[c]; M[c] = M[p]; M[p] = t;
      for (r = 0; r < n; r++) { if (r === c) continue; var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
    return M.map(function (r, i) { return r[n] / r[i]; });
  }
  function homographie(dst, src) { // calcule H tel que src = H(dst)
    var A = [], b = [];
    for (var i = 0; i < 4; i++) { var x = dst[i][0], y = dst[i][1], u = src[i][0], v = src[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    var h = solve(A, b); h.push(1); return h;
  }
  function redresser(src, pts) {
    var w = Math.max(dist(pts[0], pts[1]), dist(pts[3], pts[2])), h = Math.max(dist(pts[0], pts[3]), dist(pts[1], pts[2]));
    var k = Math.min(1, MAXOUT / Math.max(w, h)); w = Math.max(50, Math.round(w * k)); h = Math.max(50, Math.round(h * k));
    var H = homographie([[0, 0], [w, 0], [w, h], [0, h]], pts);
    var sd = src.getContext('2d').getImageData(0, 0, src.width, src.height).data, SW = src.width, SH = src.height;
    var out = el('canvas'); out.width = w; out.height = h; var ox = out.getContext('2d'), od = ox.createImageData(w, h), o = od.data;
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var z = H[6] * x + H[7] * y + 1, u = (H[0] * x + H[1] * y + H[2]) / z, v = (H[3] * x + H[4] * y + H[5]) / z;
        var x0 = u | 0, y0 = v | 0; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x0 > SW - 2) x0 = SW - 2; if (y0 > SH - 2) y0 = SH - 2;
        var fx = u - x0, fy = v - y0; if (fx < 0) fx = 0; if (fx > 1) fx = 1; if (fy < 0) fy = 0; if (fy > 1) fy = 1;
        var i00 = (y0 * SW + x0) * 4, i10 = i00 + 4, i01 = i00 + SW * 4, i11 = i01 + 4, j = (y * w + x) * 4;
        for (var c = 0; c < 3; c++) { var a = sd[i00 + c] + (sd[i10 + c] - sd[i00 + c]) * fx, b2 = sd[i01 + c] + (sd[i11 + c] - sd[i01 + c]) * fx; o[j + c] = a + (b2 - a) * fy; }
        o[j + 3] = 255;
      }
    }
    ox.putImageData(od, 0, 0); return out;
  }

  /* ---------- Effet scan ---------- */
  // Fond égalisé (on divise par l'éclairage estimé), puis contraste. « nb » : noir et blanc net.
  function filtrer(c, mode) {
    if (mode === 'couleur') return c;
    var w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data;
    var s = el('canvas'); s.width = Math.max(4, Math.round(w / 24)); s.height = Math.max(4, Math.round(h / 24));
    var sx = s.getContext('2d'); sx.imageSmoothingEnabled = true; sx.imageSmoothingQuality = 'high'; sx.drawImage(c, 0, 0, s.width, s.height);
    // On éclaircit le petit canevas en prenant le max local, pour ignorer le texte dans l'estimation du fond.
    var sd = sx.getImageData(0, 0, s.width, s.height), sdd = sd.data, cp = new Uint8ClampedArray(sdd);
    for (var yy = 0; yy < s.height; yy++) for (var xx = 0; xx < s.width; xx++) { var m = [0, 0, 0];
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var X = Math.min(s.width - 1, Math.max(0, xx + dx)), Y = Math.min(s.height - 1, Math.max(0, yy + dy)), q = (Y * s.width + X) * 4; for (var k = 0; k < 3; k++) if (cp[q + k] > m[k]) m[k] = cp[q + k]; }
      var p = (yy * s.width + xx) * 4; sdd[p] = m[0]; sdd[p + 1] = m[1]; sdd[p + 2] = m[2]; }
    sx.putImageData(sd, 0, 0);
    var bg = el('canvas'); bg.width = w; bg.height = h; var bx = bg.getContext('2d'); bx.imageSmoothingEnabled = true; bx.imageSmoothingQuality = 'high'; bx.drawImage(s, 0, 0, w, h);
    var b = bx.getImageData(0, 0, w, h).data;
    for (var i = 0; i < d.length; i += 4) {
      var r = Math.min(255, d[i] * 255 / Math.max(40, b[i])), g = Math.min(255, d[i + 1] * 255 / Math.max(40, b[i + 1])), bl = Math.min(255, d[i + 2] * 255 / Math.max(40, b[i + 2]));
      if (mode === 'nb') { var v = 0.299 * r + 0.587 * g + 0.114 * bl; v = v < 150 ? Math.max(0, (v - 60) * 1.4) : v > 205 ? 255 : 150 + (v - 150) * 1.9; v = Math.min(255, v); d[i] = d[i + 1] = d[i + 2] = v; }
      else { // document : blanc franc, encre plus foncée, couleurs gardées
        d[i] = curve(r); d[i + 1] = curve(g); d[i + 2] = curve(bl);
      }
    }
    x.putImageData(im, 0, 0); return c;
  }
  function curve(v) { v = (v - 35) * 255 / 195; return v < 0 ? 0 : v > 255 ? 255 : v; }
  function tourner(c, rot) {
    if (!rot) return c;
    var o = el('canvas'), q = rot % 2; o.width = q ? c.height : c.width; o.height = q ? c.width : c.height;
    var x = o.getContext('2d'); x.translate(o.width / 2, o.height / 2); x.rotate(rot * Math.PI / 2); x.drawImage(c, -c.width / 2, -c.height / 2); return o;
  }
  function rendu(p) { return tourner(filtrer(redresser(p.src, p.pts), p.filtre), p.rot); }

  /* ---------- Interface ---------- */
  var zone = el('div', { class: 'scn' });
  root.innerHTML = ''; root.appendChild(zone);
  var finput = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: 'hidden' });
  var ginput = el('input', { type: 'file', accept: 'image/*,.heic,.heif', multiple: 'multiple', hidden: 'hidden' });
  root.appendChild(finput); root.appendChild(ginput);
  finput.onchange = function () { prendre(finput.files); finput.value = ''; };
  ginput.onchange = function () { prendre(ginput.files); ginput.value = ''; };
  var file = [];
  function prendre(fs) {
    file = Array.prototype.slice.call(fs || []); if (!file.length) return;
    suivante();
  }
  function suivante() {
    var f = file.shift(); if (!f) return liste();
    zone.innerHTML = '<p class="status">⏳ Préparation de la photo...</p>';
    lireImage(f).then(function (src) {
      var det = detecter(src);
      cur = { src: src, pts: det.pts, auto: det.auto, filtre: 'doc', rot: 0 };
      regler();
    }).catch(function () { zone.innerHTML = ''; zone.appendChild(el('p', { class: 'status' }, '❌ Cette photo n\'a pas pu être ouverte. Réessayez avec une autre photo.')); depart(); });
  }

  function depart() {
    var box = el('div', { class: 'scn-start' });
    var b1 = el('button', { type: 'button', class: 'go scn-cam' }, '📷 ' + (pages.length ? 'Scanner une autre page' : 'Scanner un document'));
    var b2 = el('button', { type: 'button', class: 'scn-gal' }, 'ou choisir des photos déjà prises');
    b1.onclick = function () { hit('camera'); finput.click(); }; b2.onclick = function () { hit('galerie'); ginput.click(); };
    box.appendChild(b1); box.appendChild(b2);
    if (!pages.length) box.appendChild(el('p', { class: 'scn-aide' }, 'Posez la feuille à plat sur une surface plus sombre (table, parquet), dans un endroit bien éclairé, et prenez-la en entier. Le site trouve les bords, redresse la page et lui donne un rendu de scanner.'));
    zone.appendChild(box);
  }

  function regler() {
    zone.innerHTML = '';
    var t = el('p', { class: 'scn-t' }, cur.auto ? '✓ <b>Bords de la feuille trouvés.</b> Ajustez les 4 coins si besoin, en les faisant glisser.' : '<b>Placez les 4 coins</b> sur les coins de la feuille, en les faisant glisser.');
    zone.appendChild(t);
    var wrap = el('div', { class: 'scn-edit' }), cv = el('canvas', { class: 'scn-cv' });
    var W = cur.src.width, H = cur.src.height, k = Math.min(1, 900 / Math.max(W, H));
    cv.width = Math.round(W * k); cv.height = Math.round(H * k); cv.getContext('2d').drawImage(cur.src, 0, 0, cv.width, cv.height);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'scn-svg'); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('preserveAspectRatio', 'none');
    var poly = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); svg.appendChild(poly);
    wrap.appendChild(cv); wrap.appendChild(svg);
    var hs = cur.pts.map(function (p, i) { var hd = el('div', { class: 'scn-h', role: 'slider', 'aria-label': 'Coin ' + (i + 1), tabindex: '0' }); wrap.appendChild(hd); return hd; });
    function place() {
      poly.setAttribute('points', cur.pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' '));
      hs.forEach(function (hd, i) { hd.style.left = (cur.pts[i][0] / W * 100) + '%'; hd.style.top = (cur.pts[i][1] / H * 100) + '%'; });
    }
    hs.forEach(function (hd, i) {
      hd.addEventListener('pointerdown', function (e) {
        e.preventDefault(); hd.setPointerCapture(e.pointerId); hd.classList.add('on');
        function mv(ev) { var r = cv.getBoundingClientRect(); cur.pts[i] = [Math.min(W, Math.max(0, (ev.clientX - r.left) / r.width * W)), Math.min(H, Math.max(0, (ev.clientY - r.top) / r.height * H))]; place(); }
        function up() { hd.classList.remove('on'); hd.removeEventListener('pointermove', mv); hd.removeEventListener('pointerup', up); hd.removeEventListener('pointercancel', up); }
        hd.addEventListener('pointermove', mv); hd.addEventListener('pointerup', up); hd.addEventListener('pointercancel', up);
      });
    });
    place(); zone.appendChild(wrap);
    var row = el('div', { class: 'scn-row' });
    var tout = el('button', { type: 'button', class: 'scn-sec' }, 'Toute la photo');
    tout.onclick = function () { cur.pts = [[0, 0], [W, 0], [W, H], [0, H]]; place(); };
    var auto = el('button', { type: 'button', class: 'scn-sec' }, 'Détection auto');
    auto.onclick = function () { cur.pts = detecter(cur.src).pts; place(); };
    row.appendChild(auto); row.appendChild(tout); zone.appendChild(row);
    var ok = el('button', { type: 'button', class: 'go' }, 'Valider le cadrage');
    var ann = el('button', { type: 'button', class: 'scn-lien' }, 'Annuler cette photo');
    ann.onclick = function () { cur = null; file.length ? suivante() : liste(); };
    ok.onclick = function () { ok.disabled = true; ok.textContent = '⏳ Redressement...'; setTimeout(apercu, 30); };
    zone.appendChild(ok); zone.appendChild(ann);
  }

  function apercu() {
    zone.innerHTML = '';
    var c;
    try { c = rendu(cur); } catch (e) { zone.appendChild(el('p', { class: 'status' }, '❌ La page n\'a pas pu être traitée. Réessayez.')); return liste(); }
    var img = el('img', { class: 'scn-res', alt: 'Aperçu de la page scannée' });
    function maj() { img.src = c.toDataURL('image/jpeg', 0.8); }
    maj();
    zone.appendChild(el('p', { class: 'scn-t' }, '<b>Choisissez le rendu</b>'));
    var chips = el('div', { class: 'scn-chips' });
    [['doc', 'Document'], ['nb', 'Noir et blanc'], ['couleur', 'Photo d\'origine']].forEach(function (f) {
      var b = el('button', { type: 'button', class: 'scn-chip' + (cur.filtre === f[0] ? ' on' : '') }, f[1]);
      b.onclick = function () { cur.filtre = f[0]; Array.prototype.forEach.call(chips.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); c = rendu(cur); maj(); };
      chips.appendChild(b);
    });
    zone.appendChild(chips); zone.appendChild(img);
    var row = el('div', { class: 'scn-row' });
    var rot = el('button', { type: 'button', class: 'scn-sec' }, '↻ Tourner');
    rot.onclick = function () { cur.rot = (cur.rot + 1) % 4; c = rendu(cur); maj(); };
    var rec = el('button', { type: 'button', class: 'scn-sec' }, 'Recadrer');
    rec.onclick = regler;
    row.appendChild(rot); row.appendChild(rec); zone.appendChild(row);
    var ok = el('button', { type: 'button', class: 'go' }, 'Garder cette page');
    ok.onclick = function () { pages.push({ out: c }); hit('page'); cur = null; file.length ? suivante() : liste(); };
    zone.appendChild(ok);
  }

  function liste() {
    zone.innerHTML = '';
    if (!pages.length) return depart();
    zone.appendChild(el('p', { class: 'scn-t' }, '<b>' + pages.length + ' page' + (pages.length > 1 ? 's' : '') + ' scannée' + (pages.length > 1 ? 's' : '') + '</b>'));
    var g = el('div', { class: 'scn-pages' });
    pages.forEach(function (p, i) {
      var f = el('figure', { class: 'scn-pg' }), im = el('img', { alt: 'Page ' + (i + 1) }); im.src = p.out.toDataURL('image/jpeg', 0.5);
      var del = el('button', { type: 'button', class: 'scn-del', 'aria-label': 'Retirer la page ' + (i + 1) }, '✕');
      del.onclick = function () { pages.splice(i, 1); liste(); };
      f.appendChild(im); f.appendChild(el('figcaption', null, 'Page ' + (i + 1))); f.appendChild(del); g.appendChild(f);
    });
    zone.appendChild(g);
    depart();
    var fin = el('div', { class: 'scn-fin' });
    var nomL = el('label', { class: 'ff' }, '<span>Nom du fichier</span>'), nom = el('input', { type: 'text', value: 'document-scanne', 'aria-label': 'Nom du fichier' }); nomL.appendChild(nom);
    var tL = el('label', { class: 'ff' }, '<span>Taille maximale</span>'), tsel = el('select', { 'aria-label': 'Taille maximale' });
    [['0', 'Pas de limite (meilleure qualité)'], ['1', '1 Mo (CAF, ANTS)'], ['2', '2 Mo (MDPH, France Travail)'], ['5', '5 Mo (impôts)']].forEach(function (o) { tsel.appendChild(el('option', { value: o[0] }, o[1])); });
    tsel.value = '2'; tL.appendChild(tsel);
    var go = el('button', { type: 'button', class: 'go' }, 'Créer le PDF'), out = el('div', { class: 'results' });
    fin.appendChild(nomL); fin.appendChild(tL); fin.appendChild(go); fin.appendChild(out); zone.appendChild(fin);
    go.onclick = function () {
      go.disabled = true; out.innerHTML = '<p class="status">⏳ Création du PDF...</p>';
      creerPdf(+tsel.value).then(function (r) {
        go.disabled = false;
        var name = (nom.value.trim() || 'document-scanne').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) + '.pdf';
        var blob = new Blob([r.bytes], { type: 'application/pdf' });
        out.innerHTML = '';
        var box = el('div', { class: 'res ok' }, '<p class="badge">✅ Votre PDF est prêt</p>');
        var row = el('div', { class: 'row' });
        row.appendChild(el('input', { type: 'text', value: name + ' (' + fmt(blob.size) + ')', readonly: 'readonly', 'aria-label': 'Fichier' }));
        row.appendChild(el('a', { class: 'dl', href: URL.createObjectURL(blob), download: name }, 'Télécharger le PDF'));
        box.appendChild(row);
        if (r.trop) box.appendChild(el('p', { class: 'note' }, '⚠️ Le fichier dépasse encore la limite choisie. Retirez une page, ou scannez en deux fichiers.'));
        if (window.PDFDemDocs) { var kept = el('p', { class: 'kept' }, '⏳ Enregistrement dans Mes documents...'); box.appendChild(kept);
          window.PDFDemDocs.add(name, blob).then(function () { kept.innerHTML = '✓ Gardé dans <a href="/mes-documents/">Mes documents</a> et dans votre compte, chiffré avec votre clé secrète.'; }).catch(function (e) { if (e && e.compte) kept.innerHTML = window.PDFDemDocs.MSG; else kept.remove(); }); }
        box.appendChild(el('p', { class: 'note' }, 'À transmettre à quelqu\'un ? <a href="/envoyer-des-documents/">Envoyez-le par lien sécurisé</a>. Besoin d\'ajouter un autre PDF ? <a href="/">Fusionner des PDF</a>.'));
        out.appendChild(box);
        hit('pdf:' + pages.length + ':' + tsel.value);
      }).catch(function (e) { console.error(e); go.disabled = false; out.innerHTML = '<p class="status">❌ Le PDF n\'a pas pu être créé. Réessayez.</p>'; });
    };
  }

  function jpeg(c, q, k) {
    var s = c;
    if (k < 1) { s = el('canvas'); s.width = Math.max(1, Math.round(c.width * k)); s.height = Math.max(1, Math.round(c.height * k)); var x = s.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, s.width, s.height); }
    return new Promise(function (res) { s.toBlob(function (b) { b.arrayBuffer().then(res); }, 'image/jpeg', q); });
  }
  function creerPdf(maxMo) {
    var essais = [[0.82, 1], [0.7, 1], [0.6, 0.85], [0.5, 0.75], [0.45, 0.62], [0.4, 0.5], [0.35, 0.42]];
    var lim = maxMo ? maxMo * 1000 * 1000 * 0.97 : 0;
    return pdfLib().then(function (L) {
      function essai(n) {
        var e = essais[n];
        return Promise.all(pages.map(function (p) { return jpeg(p.out, e[0], e[1]); })).then(function (imgs) {
          return L.PDFDocument.create().then(function (doc) {
            return imgs.reduce(function (pr, buf) {
              return pr.then(function () { return doc.embedJpg(buf).then(function (im) {
                var PW = 595.28, PH = 841.89, m = 14, k = Math.min((PW - 2 * m) / im.width, (PH - 2 * m) / im.height);
                if (im.width > im.height) { PW = 841.89; PH = 595.28; k = Math.min((PW - 2 * m) / im.width, (PH - 2 * m) / im.height); }
                var pg = doc.addPage([PW, PH]), w = im.width * k, h = im.height * k;
                pg.drawImage(im, { x: (PW - w) / 2, y: (PH - h) / 2, width: w, height: h });
              }); });
            }, Promise.resolve()).then(function () { doc.setTitle('Document scanné'); doc.setProducer('pdfdemarches.fr'); return doc.save(); });
          });
        }).then(function (bytes) {
          if (!lim || bytes.length <= lim) return { bytes: bytes, trop: false };
          if (n + 1 < essais.length) return essai(n + 1);
          return { bytes: bytes, trop: true };
        });
      }
      return essai(0);
    });
  }

  depart();
})();
