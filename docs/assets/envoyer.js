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
  function taille(n) { return n < 1024 ? n + ' o' : n < 1048576 ? (n / 1024).toFixed(0) + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  // 1 dec 2026 (Jeremy) : petit message tout prêt qui accompagne le lien (mail, partage, copie)
  function message(lien, exp, nb) {
    var p = nb > 1;
    return 'Bonjour,\n\nJe vous envoie ' + (p ? 'mes documents' : 'mon document') + ' par un lien sécurisé :\n' + lien + '\n\n' +
      'Pour ' + (p ? 'les' : 'le') + ' récupérer, cliquez sur le lien puis sur « Télécharger ». Pas de compte à créer, rien à installer.\n\n' +
      'C\'est sécurisé : ' + (p ? 'les fichiers sont chiffrés' : 'le fichier est chiffré') + ', seule une personne qui a ce lien peut ' + (p ? 'les ouvrir' : 'l\'ouvrir') + '. ' +
      'Le lien est valable jusqu\'au ' + jour(exp) + ', ensuite ' + (p ? 'les documents sont effacés' : 'le document est effacé') + '.\n\nMerci et bonne journée.';
  }
  function jour(d) { return new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); }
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
    var drop = el('label', { class: 'env-drop' }, '<b>📎 Choisir les fichiers à envoyer</b><span>PDF, photos, documents... 50 Mo au total</span>');
    var inp = el('input', { type: 'file', multiple: '' }); inp.style.display = 'none'; drop.appendChild(inp);
    root.appendChild(drop);
    var bmd = el('button', { type: 'button', class: 'env-sec' }, '🗂️ Prendre dans Mes documents'); root.appendChild(bmd);
    var picker = el('div', { class: 'env-pick' }); root.appendChild(picker);
    var liste = el('ul', { class: 'env-liste' }); root.appendChild(liste);
    var msg = el('textarea', { class: 'env-msg', rows: '3', maxlength: '500', placeholder: 'Un message pour la personne (facultatif), par exemple : voici les justificatifs pour mon dossier.' });
    root.appendChild(el('label', { class: 'env-lab' }, 'Message (facultatif, chiffré lui aussi)')); root.appendChild(msg);
    // 3 déc 2026 (Jeremy) : être prévenu par e-mail quand le destinataire télécharge le dossier
    var notifL = el('label', { class: 'env-lab', for: 'env-notif' }, '📩 Me prévenir par e-mail quand le dossier est téléchargé <small style="font-weight:400">(facultatif)</small>');
    var notif = el('input', { type: 'email', id: 'env-notif', autocomplete: 'email', placeholder: 'votre@email.fr', style: 'width:100%;box-sizing:border-box;font:inherit;padding:10px;border:1px solid #c9d1de;border-radius:10px' });
    notif.value = ls('dm_rappel_mail') || '';
    // Connecté au compte : l'adresse du compte est proposée d'office.
    (function pre() { if (!window.dmEnvois) { if (document.readyState !== 'complete') window.addEventListener('load', pre); return; } window.dmEnvois.moi().then(function (c) { if (c && c.email && !notif.value) notif.value = c.email; }).catch(function () {}); })();
    root.appendChild(notifL); root.appendChild(notif);
    root.appendChild(el('p', { class: 'env-aide', style: 'margin:6px 0 14px;font-size:.9rem;color:#4F5A6E' }, 'Vous savez ainsi que l\'hôpital, la mutuelle ou l\'administration a bien récupéré vos documents. Un seul e-mail, et votre adresse est effacée avec l\'envoi.'));
    var go = el('button', { type: 'button', class: 'btn env-go', disabled: '' }, 'Créer le lien sécurisé'); root.appendChild(go);
    var out = el('div', { class: 'env-out', 'aria-live': 'polite' }); root.appendChild(out);
    root.appendChild(blocAnciens());
    function maj() {
      var t = choix.reduce(function (a, f) { return a + f.size; }, 0);
      liste.innerHTML = choix.map(function (f, i) { return '<li><span>' + (/pdf/.test(f.type) ? '📄 ' : /image/.test(f.type) ? '🖼️ ' : '📁 ') + esc(f.name) + ' <small>' + taille(f.size) + '</small></span><button type="button" data-i="' + i + '" aria-label="Retirer">✕</button></li>'; }).join('') + (choix.length ? '<li class="env-tot">Total : ' + taille(t) + (t > MAX ? ' <b>(trop lourd : 50 Mo au maximum)</b>' : '') + '</li>' : '');
      Array.prototype.forEach.call(liste.querySelectorAll('button[data-i]'), function (b) { b.onclick = function () { choix.splice(+b.getAttribute('data-i'), 1); maj(); }; });
      if (choix.length && t <= MAX) go.removeAttribute('disabled'); else go.setAttribute('disabled', '');
    }
    inp.onchange = function () { Array.prototype.forEach.call(inp.files, function (f) { choix.push(f); }); inp.value = ''; maj(); };
    bmd.onclick = function () {
      if (!window.PDFDemDocs) { picker.innerHTML = '<p>Mes documents n\'est pas disponible sur ce navigateur.</p>'; return; }
      window.PDFDemDocs.list().then(function (a) {
        if (!a.length) { picker.innerHTML = '<p>Aucun document dans <a href="../mes-documents/">Mes documents</a> pour l\'instant.</p>'; return; }
        picker.innerHTML = '<p><b>Cochez les documents à envoyer :</b></p>' + a.map(function (d, i) { return '<label class="env-chk"><input type="checkbox" value="' + i + '"> ' + esc(d.name) + ' <small>' + taille(d.size) + '</small></label>'; }).join('') + '<button type="button" class="env-sec">Ajouter</button>';
        picker.querySelector('button').onclick = function () {
          Array.prototype.forEach.call(picker.querySelectorAll('input:checked'), function (c) { var d = a[+c.value], fi = new File([d.buf], d.name, { type: d.type }); fi._md = 1; choix.push(fi); });
          picker.innerHTML = ''; maj();
        };
      });
    };
    go.onclick = function () {
      go.setAttribute('disabled', ''); out.innerHTML = '<p>🔒 Chiffrement sur votre appareil...</p>';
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
        out.innerHTML = '<p>Envoi chiffré... <span class="env-pct">0 %</span></p><div class="env-bar"><i></i></div>';
        var nm = (notif.value || '').trim(); if (nm && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(nm)) throw 'email'; if (nm) ls('dm_rappel_mail', nm);
        return api({ action: 'creer', taille: blob.length, meta: r[1], sup: r[2], notif: nm }).then(function (j) {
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
        out.innerHTML = '<div class="env-ok"><p class="env-big">✅ Votre lien est prêt</p>' + ((notif.value || '').trim() ? '<p class="env-notif-ok" style="margin:0 0 10px;font-weight:600;color:#17784A">📩 Vous recevrez un e-mail dès que le dossier sera téléchargé.</p>' : '') + '<input class="env-lien" readonly value="' + esc(lien) + '"><div class="env-row"><button type="button" class="btn env-copy">Copier le lien</button>' + (navigator.share ? '<button type="button" class="env-sec env-share">Partager</button>' : '') + '<a class="env-sec env-mail" href="#">Envoyer par e-mail</a></div><label class="env-msg-l" style="display:block;font-weight:700;margin:14px 0 6px">Le message qui part avec le lien (vous pouvez le modifier)</label><textarea class="env-msg" rows="10" style="width:100%;box-sizing:border-box;font:inherit;font-size:.95rem;padding:10px;border:1px solid #c9d1de;border-radius:10px"></textarea><div class="env-row"><button type="button" class="env-sec env-copym">Copier le message</button></div>' + (window.PDFDemDocs && window.PDFDemDocs.connecte() ? '<p class="env-petit">📤 Vos fichiers sont gardés dans <a href="../mes-documents/">Mes documents</a>, rubrique « Envoyés », chiffrés avec votre clé secrète.</p>' : '<p class="env-petit">' + (window.PDFDemDocs ? window.PDFDemDocs.MSG : '') + '</p>') + '<p>Il expire le <b>' + jour(e.expire) + '</b>. Toute personne qui a ce lien peut télécharger les documents : envoyez-le seulement à la bonne personne.</p><p class="env-petit">🔒 La clé de déchiffrement est dans le lien lui-même, après le #. Elle n\'est jamais envoyée sur nos serveurs : nous ne pouvons pas lire vos documents.</p></div>';
        var ta = out.querySelector('.env-msg'), nbf = choix.length; ta.value = message(lien, e.expire, nbf);
        var sujet = nbf > 1 ? 'Mes documents (lien sécurisé)' : 'Mon document (lien sécurisé)';
        out.querySelector('.env-mail').onclick = function (ev) { ev.preventDefault(); hit('mail'); location.href = 'mailto:?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(ta.value); };
        var cm = out.querySelector('.env-copym'); cm.onclick = function () { ta.select(); try { navigator.clipboard.writeText(ta.value); } catch (x) { document.execCommand('copy'); } cm.textContent = 'Message copié'; };
        var c = out.querySelector('.env-copy'); c.onclick = function () { var i = out.querySelector('.env-lien'); i.select(); try { navigator.clipboard.writeText(lien); } catch (x) { document.execCommand('copy'); } c.textContent = 'Lien copié'; };
        var s = out.querySelector('.env-share'); if (s) s.onclick = function () { navigator.share({ title: sujet, text: ta.value }).catch(function () {}); };
        choix = []; maj();
      }).catch(function (err) {
        var t = { taille: 'Les documents dépassent 50 Mo. Retirez-en un ou réduisez-les avec nos outils.', limite: 'Vous avez atteint la limite du jour (10 envois ou 300 Mo). Réessayez demain.', plein: 'Le service d\'envoi est très demandé en ce moment. Réessayez dans quelques heures.', reseau: 'La connexion a échoué. Vérifiez votre réseau et réessayez.', email: 'L\'adresse e-mail pour être prévenu n\'est pas valide. Corrigez-la ou laissez le champ vide.' }[err] || 'L\'envoi n\'a pas abouti. Réessayez dans un instant.';
        out.innerHTML = '<p class="env-err">' + t + '</p>'; go.removeAttribute('disabled');
      });
    };
  }
  function blocAnciens() {
    // 3 déc 2026 (Jeremy) : envois de cet appareil + ceux gardés dans le compte (tous les appareils), avec leur état de téléchargement.
    var d = el('div', { class: 'env-anciens' }), cloud = [];
    function jourH(x) { var t = new Date(x); return t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' à ' + t.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h '); }
    function oublier(x) { ls('dm_envois', JSON.stringify(mesEnvois().filter(function (y) { return y.id !== x.id; }))); if (x.cid && window.dmEnvois) window.dmEnvois.retirer(x.cid); }
    function dessiner() {
      var vus = {}, a = [];
      mesEnvois().concat(cloud).forEach(function (x) { if (!x || !x.id || new Date(x.expire) < new Date()) return; if (vus[x.id]) { if (x.cid) vus[x.id].cid = x.cid; return; } vus[x.id] = x; a.push(x); });
      d.innerHTML = '';
      var con = false; try { con = !!(localStorage.getItem('dm_s') && localStorage.getItem('dm_k')); } catch (e) {}
      if (!a.length) { if (!con) d.innerHTML = '<p style="font-size:.92rem;color:#4F5A6E;margin:16px 0 0">💡 Avec un <a href="/compte/?src=envoyer">compte gratuit</a>, retrouvez vos envois et leur état de téléchargement sur tous vos appareils.</p>'; return; }
      d.innerHTML = '<h3>Mes liens en cours' + (con ? '' : ' (sur cet appareil)') + '</h3>';
      a.forEach(function (x) {
        var p = el('p', {}, esc(x.nom) + ' <small>expire le ' + jour(x.expire) + '</small> <span class="env-etat" style="display:block;font-size:.92rem;margin:2px 0 4px">...</span>');
        api({ action: 'etat', id: x.id, jeton: x.jeton }).then(function (j) { var e = p.querySelector('.env-etat'); if (!e) return; if (!j.ok) { e.textContent = ''; return; }
          if (j.existe === false) { e.textContent = 'Expiré ou supprimé.'; oublier(x); return; }
          if (j.premier_dl) e.innerHTML = '<b style="color:#17784A">✅ Téléchargé</b> le ' + jourH(j.premier_dl) + (j.telechargements > 1 ? ' (' + j.telechargements + ' fois)' : '');
          else e.innerHTML = '⏳ Pas encore téléchargé' + (j.prevenu ? ' : vous serez prévenu par e-mail' : '');
        });
        var b = el('button', { type: 'button', class: 'env-sec' }, 'Supprimer maintenant');
        b.onclick = function () { b.disabled = true; api({ action: 'supprimer', id: x.id, jeton: x.jeton }).then(function (j) { if (j.ok) { oublier(x); p.innerHTML = esc(x.nom) + ' : supprimé.'; } else { b.disabled = false; b.textContent = 'Échec, réessayez'; } }); };
        p.appendChild(b); d.appendChild(p);
      });
      if (!con) d.appendChild(el('p', { style: 'font-size:.92rem;color:#4F5A6E' }, '💡 Avec un <a href="/compte/?src=envoyer">compte gratuit</a>, retrouvez ces envois sur tous vos appareils.'));
    }
    dessiner();
    (function charger() { if (!window.dmEnvois) { if (document.readyState !== 'complete') window.addEventListener('load', charger); return; }
      window.dmEnvois.lire().then(function (l) { if (l && l.length) { cloud = l; dessiner(); } }).catch(function () {}); })();
    return d;
  }

  /* ---------- Réception ---------- */
  function recevoir(id, k) {
    root.innerHTML = '<p>Ouverture du lien...</p>';
    if (!k) { root.innerHTML = '<p class="env-err">Ce lien est incomplet : il manque la fin (après le #), qui contient la clé. Demandez à la personne de vous renvoyer le lien en entier.</p>'; return; }
    var key;
    crypto.subtle.importKey('raw', deb64u(k), { name: 'AES-GCM' }, false, ['decrypt']).then(function (kk) { key = kk; return api({ action: 'lire', id: id }); }).then(function (j) {
      if (!j.ok) throw 'introuvable';
      return dechifJson(key, j.meta).then(function (m) {
        root.innerHTML = '<div class="env-ok"><p class="env-big">📥 Documents reçus</p><p><b>' + esc(m.n) + '</b> (' + taille(m.s) + (m.nb > 1 ? ', ' + m.nb + ' documents dans un fichier ZIP' : '') + ')</p>' + (m.f && m.nb > 1 ? '<ul class="env-liste">' + m.f.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + (m.m ? '<blockquote class="env-mot">' + esc(m.m).replace(/\n/g, '<br>') + '</blockquote>' : '') + '<p>Disponible jusqu\'au ' + jour(j.expire) + '.</p><button type="button" class="btn env-dl">Télécharger</button><div class="env-st" aria-live="polite"></div><p class="env-petit">🔒 Ces documents ont été chiffrés sur l\'appareil de l\'expéditeur et sont déchiffrés ici, sur le vôtre. PDF Démarches ne peut pas les lire.</p></div>';
        hit('ouvert');
        var b = root.querySelector('.env-dl'), st = root.querySelector('.env-st');
        b.onclick = function () {
          b.disabled = true; st.textContent = 'Téléchargement...';
          api({ action: 'telecharger', id: id }).then(function (t) {
            if (!t.ok) throw t.raison;
            return fetch(t.url).then(function (r) { if (!r.ok) throw 'introuvable'; return r.arrayBuffer(); });
          }).then(function (ab) { st.textContent = 'Déchiffrement...'; return dechif(key, new Uint8Array(ab)); }).then(function (buf) {
            var blob = new Blob([buf], { type: m.t }), a = el('a', { href: URL.createObjectURL(blob), download: m.n }); document.body.appendChild(a); a.click(); a.remove();
            // 1 dec 2026 (Jeremy) : garder aussi les envois de plusieurs documents (ZIP), rangés dans « Envoyés » si c'est mon propre envoi
            var moi = mesEnvois().some(function (x) { return x.id === id; }), cat = moi ? 'envoye' : null;
            st.innerHTML = '✅ Téléchargé.' + (window.PDFDemDocs ? ' <button type="button" class="env-sec env-garder">Garder dans Mes documents</button>' : '');
            var g = st.querySelector('.env-garder'); if (g) g.onclick = function () {
              g.disabled = true;
              var p = m.nb > 1 ? zipLib().then(function (Z) { return Z.loadAsync(buf); }).then(function (z) {
                var fs = []; z.forEach(function (n, e) { if (!e.dir) fs.push(e); });
                return fs.reduce(function (pr, e) { return pr.then(function () { return e.async('blob').then(function (bl) { var nm = e.name.split('/').pop(); return window.PDFDemDocs.add(nm, new Blob([bl], { type: /\.pdf$/i.test(nm) ? 'application/pdf' : /\.(jpe?g)$/i.test(nm) ? 'image/jpeg' : /\.png$/i.test(nm) ? 'image/png' : 'application/octet-stream' }), cat); }); }); }, Promise.resolve());
              }) : window.PDFDemDocs.add(m.n, blob, cat);
              p.then(function () { g.outerHTML = 'Gardé dans <a href="../mes-documents/">Mes documents</a>' + (moi ? ', rubrique « Envoyés »' : '') + '.'; hit('garde'); }).catch(function (e) { g.outerHTML = e && e.compte ? window.PDFDemDocs.MSG : 'Impossible de les garder sur ce navigateur.'; });
            };
            b.disabled = false; hit('telecharge');
          }).catch(function (e) { st.textContent = e === 'trop' ? 'Ce lien a été téléchargé trop de fois.' : 'Le téléchargement a échoué. Réessayez.'; b.disabled = false; });
        };
      });
    }).catch(function () {
      root.innerHTML = '<p class="env-err">Ce lien a expiré, a été supprimé par l\'expéditeur ou n\'est pas complet. Les documents sont gardés 7 jours au maximum : demandez à la personne de vous les renvoyer.</p><p><a href="./">Envoyer vos propres documents</a></p>';
    });
  }
})();
