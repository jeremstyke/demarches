/* PDF Démarches : envoyer un dossier par lien sécurisé (30 nov 2026).
   Le fichier est chiffré sur l'appareil (AES-GCM 256 bits) avant l'envoi. La clé est dans la partie # du lien :
   elle n'est jamais envoyée au serveur, qui ne garde que du chiffré. 50 Mo maximum, supprimé au bout de 7 jours. */
(function () {
  'use strict';
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-partage';
  var MAX = 50 * 1048576 - 1024; // offre gratuite Supabase : 50 Mo par fichier (30 nov 2026)
  var root = document.querySelector('[data-envoyer]'); if (!root) return;
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function taille(n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB'; }
  // 1 dec 2026 (Jeremy) : petit message tout prêt qui accompagne le lien (mail, partage, copie)
  function message(lien, exp, nb) {
    var p = nb > 1;
    return 'Bonjour,\n\nJe vous envoie ' + (p ? 'mes documents' : 'mon document') + ' par un lien sécurisé :\n' + lien + '\n\n' +
      'Pour ' + (p ? 'les' : 'le') + ' récupérer, cliquez sur le lien puis sur « Télécharger ». Pas de compte à créer, rien à installer.\n\n' +
      'C\'est sécurisé : ' + (p ? 'les fichiers sont chiffrés' : 'le fichier est chiffré') + ', seule une personne qui a ce lien peut ' + (p ? 'les ouvrir' : 'l\'ouvrir') + '. ' +
      'Le lien est valable jusqu\'au ' + jour(exp) + ', ensuite ' + (p ? 'les documents sont effacés' : 'le document est effacé') + '.\n\nMerci et bonne journée.';
  }
  function jour(d) { return new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function jourEN(d) { return new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'envoi:' + t); } catch (e) {} }
  function api(b) { return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().catch(function () { return { ok: false }; }); }).catch(function () { return { ok: false, raison: 'reseau' }; }); }
  function b64u(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function deb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function sha(s) { return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(hex); }
  function chif(key, u8) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, u8).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv, 0); o.set(new Uint8Array(ct), 12); return o; }); }
  function dechif(key, u8) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, key, u8.slice(12)); }
  function chifJson(key, obj) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj))).then(function (ct) { return { iv: b64u(iv), ct: b64u(new Uint8Array(ct)) }; }); }
  function dechifJson(key, m) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64u(m.iv) }, key, deb64u(m.ct)).then(function (b) { return JSON.parse(new TextDecoder().decode(b)); }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function mesEnvois() { try { return JSON.parse(ls('dm_envois') || '[]').filter(function (x) { return new Date(x.expire) > new Date(); }); } catch (e) { return []; } }
  function zipLib() { return window.JSZip ? Promise.resolve(window.JSZip) : new Promise(function (res, rej) { var s = document.createElement('script'); s.src = '/assets/vendor/jszip.min.js'; s.onload = function () { res(window.JSZip); }; s.onerror = rej; document.head.appendChild(s); }); }
  function put(url, blob, prog) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', 'application/octet-stream'); x.setRequestHeader('x-upsert', 'true');
      x.upload.onprogress = function (e) { if (e.lengthComputable) prog(e.loaded / e.total); };
      x.onload = function () { x.status < 300 ? res() : rej(x.status); }; x.onerror = function () { rej(0); }; x.send(blob);
    });
  }

  var q = /[?&]d=([0-9a-f-]{36})/.exec(location.search), k = /[#&]k=([A-Za-z0-9_-]{40,})/.exec(location.hash);
  if (q) return recevoir(q[1], k && k[1]);
  envoyer();

  /* ---------- Envoi ---------- */
  function envoyer() {
    var choix = [];
    root.innerHTML = '';
    var drop = el('label', { class: 'env-drop' }, '<b>📎 Choose the files to send</b><span>PDFs, photos, documents... 50 MB in total</span>');
    var inp = el('input', { type: 'file', multiple: '' }); inp.style.display = 'none'; drop.appendChild(inp);
    root.appendChild(drop);
    var bmd = el('button', { type: 'button', class: 'env-sec' }, '🗂️ Take from My documents'); root.appendChild(bmd);
    var picker = el('div', { class: 'env-pick' }); root.appendChild(picker);
    var liste = el('ul', { class: 'env-liste' }); root.appendChild(liste);
    var msg = el('textarea', { class: 'env-msg', rows: '3', maxlength: '500', placeholder: 'A message for the recipient (optional). Tip: French offices prefer French, for example: Voici les justificatifs pour mon dossier.' });
    root.appendChild(el('label', { class: 'env-lab' }, 'Message (optional, also encrypted)')); root.appendChild(msg);
    // 3 déc 2026 (Jeremy) : être prévenu par e-mail quand le destinataire télécharge le dossier
    var notifL = el('label', { class: 'env-lab', for: 'env-notif' }, '📩 Email me when the file is downloaded <small style="font-weight:400">(optional)</small>');
    var notif = el('input', { type: 'email', id: 'env-notif', autocomplete: 'email', placeholder: 'your@email.com', style: 'width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #c9d1de;border-radius:10px' });
    notif.value = ls('dm_rappel_mail') || '';
    // Connecté au compte : l'adresse du compte est proposée d'office.
    (function pre() { if (!window.dmEnvois) { if (document.readyState !== 'complete') window.addEventListener('load', pre); return; } window.dmEnvois.moi().then(function (c) { if (c && c.email && !notif.value) notif.value = c.email; }).catch(function () {}); })();
    root.appendChild(notifL); root.appendChild(notif);
    root.appendChild(el('p', { class: 'env-aide', style: 'margin:6px 0 14px;font-size:.9rem;color:#4F5A6E' }, 'So you know the hospital, the insurer or the office has actually received your documents. Just one email, and your address is deleted with the upload.'));
    var go = el('button', { type: 'button', class: 'btn env-go', disabled: '' }, 'Create the secure link'); root.appendChild(go);
    var out = el('div', { class: 'env-out', 'aria-live': 'polite' }); root.appendChild(out);
    root.appendChild(blocAnciens());
    function maj() {
      var t = choix.reduce(function (a, f) { return a + f.size; }, 0);
      liste.innerHTML = choix.map(function (f, i) { return '<li><span>' + (/pdf/.test(f.type) ? '📄 ' : /image/.test(f.type) ? '🖼️ ' : '📁 ') + esc(f.name) + ' <small>' + taille(f.size) + '</small></span><button type="button" data-i="' + i + '" aria-label="Retirer">✕</button></li>'; }).join('') + (choix.length ? '<li class="env-tot">Total : ' + taille(t) + (t > MAX ? ' <b>(too large: 50 MB max)</b>' : '') + '</li>' : '');
      Array.prototype.forEach.call(liste.querySelectorAll('button[data-i]'), function (b) { b.onclick = function () { choix.splice(+b.getAttribute('data-i'), 1); maj(); }; });
      if (choix.length && t <= MAX) go.removeAttribute('disabled'); else go.setAttribute('disabled', '');
    }
    inp.onchange = function () { Array.prototype.forEach.call(inp.files, function (f) { choix.push(f); }); inp.value = ''; maj(); };
    bmd.onclick = function () {
      if (!window.PDFDemDocs) { picker.innerHTML = '<p>My documents is not available in this browser.</p>'; return; }
      window.PDFDemDocs.list().then(function (a) {
        if (!a.length) { picker.innerHTML = '<p>No documents in <a href="/mes-documents/">My documents</a> yet.</p>'; return; }
        picker.innerHTML = '<p><b>Tick the documents to send:</b></p>' + a.map(function (d, i) { return '<label class="env-chk"><input type="checkbox" value="' + i + '"> ' + esc(d.name) + ' <small>' + taille(d.size) + '</small></label>'; }).join('') + '<button type="button" class="env-sec">Add</button>';
        picker.querySelector('button').onclick = function () {
          Array.prototype.forEach.call(picker.querySelectorAll('input:checked'), function (c) { var d = a[+c.value], fi = new File([d.buf], d.name, { type: d.type }); fi._md = 1; choix.push(fi); });
          picker.innerHTML = ''; maj();
        };
      });
    };
    go.onclick = function () {
      go.setAttribute('disabled', ''); out.innerHTML = '<p>🔒 Encrypting on your device...</p>';
      var nom, type;
      var prep = choix.length === 1 ? choix[0].arrayBuffer().then(function (b) { nom = choix[0].name; type = choix[0].type || 'application/octet-stream'; return new Uint8Array(b); })
        : zipLib().then(function (Z) { var z = new Z(), vus = {}; choix.forEach(function (f) { var n = f.name, i = 2; while (vus[n]) n = f.name.replace(/(\.[^.]*)?$/, ' (' + (i++) + ')$1'); vus[n] = 1; z.file(n, f); }); nom = 'documents.zip'; type = 'application/zip'; return z.generateAsync({ type: 'uint8array' }); });
      var key, jeton = hex(crypto.getRandomValues(new Uint8Array(16)));
      prep.then(function (u8) {
        if (u8.length > MAX) throw 'taille';
        return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']).then(function (k2) {
          key = k2;
          return Promise.all([chif(key, u8), chifJson(key, { n: nom, t: type, s: u8.length, m: msg.value.trim().slice(0, 500), nb: choix.length, f: choix.map(function (f) { return f.name; }).slice(0, 50) }), sha('dmps|' + jeton), crypto.subtle.exportKey('raw', key)]);
        });
      }).then(function (r) {
        var blob = r[0], raw = new Uint8Array(r[3]);
        out.innerHTML = '<p>Encrypted upload... <span class="env-pct">0%</span></p><div class="env-bar"><i></i></div>';
        var nm = (notif.value || '').trim(); if (nm && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(nm)) throw 'email'; if (nm) ls('dm_rappel_mail', nm);
        return api({ action: 'creer', lang: 'en', taille: blob.length, meta: r[1], sup: r[2], notif: nm }).then(function (j) {
          if (!j.ok) throw j.raison || 'erreur';
          return put(j.url, new Blob([blob]), function (p) { var x = out.querySelector('.env-pct'), b = out.querySelector('.env-bar i'); if (x) x.textContent = Math.round(p * 100) + ' %'; if (b) b.style.width = Math.round(p * 100) + '%'; })
            .then(function () { return api({ action: 'pret', id: j.id }); })
            .then(function () { return { id: j.id, expire: j.expire, k: b64u(raw) }; });
        });
      }).then(function (e) {
        var lien = location.origin + '/envoyer-des-documents/?d=' + e.id + '#k=' + e.k;
        var l = mesEnvois(); l.unshift({ id: e.id, jeton: jeton, nom: choix.length > 1 ? choix.length + ' documents' : choix[0].name, expire: e.expire, prevenu: !!(notif.value || '').trim() }); ls('dm_envois', JSON.stringify(l.slice(0, 30)));
        hit('cree:' + choix.length);
        try { if (window.dmEnvois) window.dmEnvois.garder({ id: e.id, jeton: jeton, nom: l[0].nom, expire: e.expire, prevenu: l[0].prevenu }); } catch (x) {}
        // 1 dec 2026 (Jeremy) : les fichiers envoyés depuis l'appareil sont gardés dans Mes documents, catégorie « Envoyés » (et dans le compte pour les abonnés)
        try { if (window.PDFDemDocs) choix.forEach(function (f) { if (!f._md) window.PDFDemDocs.add(f.name, f, 'envoye').catch(function () {}); }); } catch (x) {}
        out.innerHTML = '<div class="env-ok"><p class="env-big">✅ Your link is ready</p>' + ((notif.value || '').trim() ? '<p class="env-notif-ok" style="margin:0 0 10px;font-weight:600;color:#17784A">📩 You will get an email as soon as the file is downloaded.</p>' : '') + '<input class="env-lien" readonly value="' + esc(lien) + '"><div class="env-row"><button type="button" class="btn env-copy">Copy the link</button>' + (navigator.share ? '<button type="button" class="env-sec env-share">Share</button>' : '') + '<a class="env-sec env-mail" href="#">Send by email</a></div><label class="env-msg-l" style="display:block;font-weight:700;margin:14px 0 6px">The message sent with the link, in French for the French recipient (you can edit it)</label><textarea class="env-msg" rows="10" style="width:100%;box-sizing:border-box;font:inherit;font-size:.95rem;padding:10px;border:1px solid #c9d1de;border-radius:10px"></textarea><div class="env-row"><button type="button" class="env-sec env-copym">Copy the message</button></div>' + (window.PDFDemDocs && window.PDFDemDocs.connecte() ? '<p class="env-petit">📤 Your files are kept in <a href="/mes-documents/">My documents</a> (Envoyés section), encrypted with your secret key.</p>' : '<p class="env-petit">' + (window.PDFDemDocs ? window.PDFDemDocs.MSG : '') + '</p>') + '<p>It expires on <b>' + jourEN(e.expire) + '</b>. Anyone who has this link can download the documents: send it only to the right person.</p><p class="env-petit">🔒 The decryption key is in the link itself, after the #. It is never sent to our servers: we cannot read your documents.</p></div>';
        var ta = out.querySelector('.env-msg'), nbf = choix.length; ta.value = message(lien, e.expire, nbf);
        var sujet = nbf > 1 ? 'Mes documents (lien sécurisé)' : 'Mon document (lien sécurisé)';
        out.querySelector('.env-mail').onclick = function (ev) { ev.preventDefault(); hit('mail'); location.href = 'mailto:?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(ta.value); };
        var cm = out.querySelector('.env-copym'); cm.onclick = function () { ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (x) { document.execCommand('copy'); } cm.textContent = 'Message copied'; };
        var c = out.querySelector('.env-copy'); c.onclick = function () { var i = out.querySelector('.env-lien'); i.select(); try { navigator.clipboard.writeText(lien); } catch (x) { document.execCommand('copy'); } c.textContent = 'Link copied'; };
        var s = out.querySelector('.env-share'); if (s) s.onclick = function () { navigator.share({ title: sujet, text: ta.value }).catch(function () {}); };
        choix = []; maj();
      }).catch(function (err) {
        var t = { taille: 'The documents exceed 50 MB. Remove one or reduce them with our tools.', limite: 'You have reached today\'s limit (10 uploads or 300 MB). Try again tomorrow.', plein: 'The sending service is very busy right now. Try again in a few hours.', reseau: 'The connection failed. Check your network and try again.', email: 'The email address for the alert is not valid. Correct it or leave the field empty.' }[err] || 'The upload did not go through. Try again in a moment.';
        out.innerHTML = '<p class="env-err">' + t + '</p>'; go.removeAttribute('disabled');
      });
    };
  }
  function blocAnciens() {
    // 3 déc 2026 (Jeremy) : envois de cet appareil + ceux gardés dans le compte (tous les appareils), avec leur état de téléchargement.
    var d = el('div', { class: 'env-anciens' }), cloud = [];
    function jourH(x) { var t = new Date(x); return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + ' at ' + t.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
    function oublier(x) { ls('dm_envois', JSON.stringify(mesEnvois().filter(function (y) { return y.id !== x.id; }))); if (x.cid && window.dmEnvois) window.dmEnvois.retirer(x.cid); }
    function dessiner() {
      var vus = {}, a = [];
      mesEnvois().concat(cloud).forEach(function (x) { if (!x || !x.id || new Date(x.expire) < new Date()) return; if (vus[x.id]) { if (x.cid) vus[x.id].cid = x.cid; return; } vus[x.id] = x; a.push(x); });
      d.innerHTML = '';
      var con = false; try { con = !!(localStorage.getItem('dm_s') && localStorage.getItem('dm_k')); } catch (e) {}
      if (!a.length) { if (!con) d.innerHTML = '<p style="font-size:.92rem;color:#4F5A6E;margin:16px 0 0">💡 With a <a href="/compte/?src=envoyer">free account</a> (French page), find your uploads and their download status on all your devices.</p>'; return; }
      d.innerHTML = '<h3>My active links' + (con ? '' : ' (on this device)') + '</h3>';
      a.forEach(function (x) {
        var p = el('p', {}, esc(x.nom) + ' <small>expires on ' + jourEN(x.expire) + '</small> <span class="env-etat" style="display:block;font-size:.92rem;margin:2px 0 4px">...</span>');
        api({ action: 'etat', id: x.id, jeton: x.jeton }).then(function (j) { var e = p.querySelector('.env-etat'); if (!e) return; if (!j.ok) { e.textContent = ''; return; }
          if (j.existe === false) { e.textContent = 'Expired or deleted.'; oublier(x); return; }
          if (j.premier_dl) e.innerHTML = '<b style="color:#17784A">✅ Downloaded</b> on ' + jourH(j.premier_dl) + (j.telechargements > 1 ? ' (' + j.telechargements + ' times)' : '');
          else e.innerHTML = '⏳ Not downloaded yet' + (j.prevenu ? ': you will be notified by email' : '');
        });
        var b = el('button', { type: 'button', class: 'env-sec' }, 'Delete now');
        b.onclick = function () { b.disabled = true; api({ action: 'supprimer', id: x.id, jeton: x.jeton }).then(function (j) { if (j.ok) { oublier(x); p.innerHTML = esc(x.nom) + ': deleted.'; } else { b.disabled = false; b.textContent = 'Failed, try again'; } }); };
        p.appendChild(b); d.appendChild(p);
      });
      if (!con) d.appendChild(el('p', { style: 'font-size:.92rem;color:#4F5A6E' }, '💡 With a <a href="/compte/?src=envoyer">free account</a> (French page), find these uploads on all your devices.'));
    }
    dessiner();
    (function charger() { if (!window.dmEnvois) { if (document.readyState !== 'complete') window.addEventListener('load', charger); return; }
      window.dmEnvois.lire().then(function (l) { if (l && l.length) { cloud = l; dessiner(); } }).catch(function () {}); })();
    return d;
  }

  /* ---------- Réception ---------- */
  function recevoir(id, k) {
    root.innerHTML = '<p>Opening the link...</p>';
    if (!k) { root.innerHTML = '<p class="env-err">This link is incomplete: the end (after the #), which holds the key, is missing. Ask the sender to send you the full link again.</p>'; return; }
    var key;
    crypto.subtle.importKey('raw', deb64u(k), { name: 'AES-GCM' }, false, ['decrypt']).then(function (kk) { key = kk; return api({ action: 'lire', id: id }); }).then(function (j) {
      if (!j.ok) throw 'introuvable';
      return dechifJson(key, j.meta).then(function (m) {
        root.innerHTML = '<div class="env-ok"><p class="env-big">📥 Documents received</p><p><b>' + esc(m.n) + '</b> (' + taille(m.s) + (m.nb > 1 ? ', ' + m.nb + ' documents in a ZIP file' : '') + ')</p>' + (m.f && m.nb > 1 ? '<ul class="env-liste">' + m.f.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + (m.m ? '<blockquote class="env-mot">' + esc(m.m).replace(/\n/g, '<br>') + '</blockquote>' : '') + '<p>Available until ' + jourEN(j.expire) + '.</p><button type="button" class="btn env-dl">Download</button><div class="env-st" aria-live="polite"></div><p class="env-petit">🔒 These documents were encrypted on the sender\'s device and are decrypted here, on yours. PDF Démarches cannot read them.</p></div>';
        hit('ouvert');
        var b = root.querySelector('.env-dl'), st = root.querySelector('.env-st');
        b.onclick = function () {
          b.disabled = true; st.textContent = 'Downloading...';
          api({ action: 'telecharger', id: id }).then(function (t) {
            if (!t.ok) throw t.raison;
            return fetch(t.url).then(function (r) { if (!r.ok) throw 'introuvable'; return r.arrayBuffer(); });
          }).then(function (ab) { st.textContent = 'Decrypting...'; return dechif(key, new Uint8Array(ab)); }).then(function (buf) {
            var blob = new Blob([buf], { type: m.t }), a = el('a', { href: URL.createObjectURL(blob), download: m.n }); document.body.appendChild(a); a.click(); a.remove();
            // 1 dec 2026 (Jeremy) : garder aussi les envois de plusieurs documents (ZIP), rangés dans « Envoyés » si c'est mon propre envoi
            var moi = mesEnvois().some(function (x) { return x.id === id; }), cat = moi ? 'envoye' : null;
            st.innerHTML = '✅ Downloaded.' + (window.PDFDemDocs ? ' <button type="button" class="env-sec env-garder">Keep in My documents</button>' : '');
            var g = st.querySelector('.env-garder'); if (g) g.onclick = function () {
              g.disabled = true;
              var p = m.nb > 1 ? zipLib().then(function (Z) { return Z.loadAsync(buf); }).then(function (z) {
                var fs = []; z.forEach(function (n, e) { if (!e.dir) fs.push(e); });
                return fs.reduce(function (pr, e) { return pr.then(function () { return e.async('blob').then(function (bl) { var nm = e.name.split('/').pop(); return window.PDFDemDocs.add(nm, new Blob([bl], { type: /\.pdf$/i.test(nm) ? 'application/pdf' : /\.(jpe?g)$/i.test(nm) ? 'image/jpeg' : /\.png$/i.test(nm) ? 'image/png' : 'application/octet-stream' }), cat); }); }); }, Promise.resolve());
              }) : window.PDFDemDocs.add(m.n, blob, cat);
              p.then(function () { g.outerHTML = 'Kept in <a href="/mes-documents/">My documents</a>' + (moi ? ' (Envoyés section)' : '') + '.'; hit('garde'); }).catch(function (e) { g.outerHTML = e && e.compte ? window.PDFDemDocs.MSG : 'They cannot be kept in this browser.'; });
            };
            b.disabled = false; hit('telecharge');
          }).catch(function (e) { st.textContent = e === 'trop' ? 'This link has been downloaded too many times.' : 'The download failed. Try again.'; b.disabled = false; });
        };
      });
    }).catch(function () {
      root.innerHTML = '<p class="env-err">This link has expired, was deleted by the sender or is incomplete. Documents are kept for 7 days at most: ask the sender to send them again.</p><p><a href="./">Send your own documents</a></p>';
    });
  }
})();
