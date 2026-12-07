/* PDF Démarches : compte payant (29 nov 2026). Connexion par code e-mail, clé secrète gardée par la personne.
   Les lettres et explications gardées sont chiffrées ici, sur l'appareil (AES-GCM, clé dérivée de la clé secrète) : le serveur ne voit que du texte chiffré. */
(function () {
  'use strict';
  var API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-compte';
  var enc = new TextEncoder(), dec = new TextDecoder();
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function api(o) { return fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, raison: 'reseau' }; }); }
  function norm(k) { return String(k || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function derive(secret, sel) {
    return crypto.subtle.importKey('raw', enc.encode(norm(secret)), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(sel), iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    });
  }
  function cleLocale() { var r = ls('dm_k'); if (!r) return Promise.resolve(null); return crypto.subtle.importKey('raw', unb64(r), 'AES-GCM', false, ['encrypt', 'decrypt']).catch(function () { return null; }); }
  function chiffrer(key, obj) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(JSON.stringify(obj))).then(function (ct) { return { iv: b64(iv), ct: b64(ct) }; }); }
  function dechiffrer(key, d) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(d.iv) }, key, unb64(d.ct)).then(function (p) { return JSON.parse(dec.decode(p)); }); }
  function nouvelleCle() { var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = crypto.getRandomValues(new Uint8Array(25)), s = ''; for (var i = 0; i < 25; i++) { if (i && i % 5 === 0) s += '-'; s += A[a[i] % 32]; } return s; }
  function memoAbo(c) { if (c && c.abonne && c.ia_tok) ls('dm_abo', JSON.stringify({ jusqu: c.jusqu, ia_tok: c.ia_tok })); else ls('dm_abo', null); }
  // Appelé par les pages (lettre IA, explication) : garde une copie chiffrée si la personne est abonnée et a sa clé sur cet appareil.
  function garder(kind, obj) {
    var s = ls('dm_s'); if (!s) return Promise.resolve(false); // 1 dec 2026 (Jeremy) : pour tous les comptes
    return cleLocale().then(function (key) { if (!key) return false; obj.date = new Date().toISOString(); return chiffrer(key, obj).then(function (d) { return api({ action: 'garder', s: s, kind: kind, data: d }).then(function (j) { return !!j.ok; }); }); });
  }
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function jour(d) { try { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function liste(key, box) {
    api({ action: 'liste', s: ls('dm_s') }).then(function (j) {
      if (!j.ok) { box.innerHTML = '<p>Impossible de charger vos documents.</p>'; return; }
      j.items = j.items.filter(function (it) { return it.kind !== 'suivi' && it.kind !== 'envoi'; }); // le suivi et les envois ont leur propre page // 3 dec 2026 : le suivi de Mon dossier est synchronisé à part
      if (!j.items.length) { box.innerHTML = '<p>Aucun document pour l\'instant. Vos prochaines lettres, explications IA et CV gardés arriveront ici.</p>'; return; }
      box.innerHTML = '';
      j.items.forEach(function (it) {
        var d = el('details', { class: 'cpt-doc' }); box.appendChild(d);
        dechiffrer(key, it.data).then(function (o) {
          // 30 nov 2026 : CV gardé depuis le créateur de CV : on le rouvre dans le créateur au lieu d'afficher du texte.
          if (it.kind === 'cv') {
            d.innerHTML = '<summary><b>📄 ' + esc(o.titre || 'Mon CV') + '</b><span>' + jour(o.date || it.created_at) + '</span></summary>';
            var rc = el('div', { class: 'cpt-row' }), op = el('button', { type: 'button', class: 'cpt-sec' }, 'Ouvrir dans le créateur de CV'), rmc = el('button', { type: 'button', class: 'cpt-sec' }, 'Supprimer');
            rc.appendChild(op); rc.appendChild(rmc); d.appendChild(rc);
            op.onclick = function () { try { localStorage.setItem('cvlibre.v1', JSON.stringify(o.cv || {})); } catch (e) {} location.href = '/creer-un-cv/'; };
            rmc.onclick = function () { api({ action: 'retirer', s: ls('dm_s'), id: it.id }).then(function () { d.remove(); }); };
            return;
          }
          var titre = it.kind === 'explication' ? '📩 ' + (o.type || 'Courrier expliqué') : '✉️ ' + (o.titre || 'Lettre');
          var txt = it.kind === 'explication' ? [o.resume, (o.points || []).map(function (x) { return '- ' + x; }).join('\n'), (o.a_faire || []).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'), o.reponse ? 'Réponse proposée :\n' + (o.reponse.objet ? 'Objet : ' + o.reponse.objet + '\n\n' : '') + o.reponse.paragraphes.join('\n\n') : ''].filter(Boolean).join('\n\n') : (o.objet ? 'Objet : ' + o.objet + '\n\n' : '') + (o.texte || '');
          d.innerHTML = '<summary><b>' + esc(titre) + '</b><span>' + jour(o.date || it.created_at) + '</span></summary><textarea rows="12" readonly>' + esc(txt) + '</textarea>';
          var r = el('div', { class: 'cpt-row' }), cp = el('button', { type: 'button', class: 'cpt-sec' }, 'Copier'), rm = el('button', { type: 'button', class: 'cpt-sec' }, 'Supprimer');
          r.appendChild(cp); r.appendChild(rm); d.appendChild(r);
          cp.onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { cp.textContent = '✓ Copié'; }); } catch (e) {} };
          rm.onclick = function () { api({ action: 'retirer', s: ls('dm_s'), id: it.id }).then(function () { d.remove(); }); };
        }).catch(function () { d.innerHTML = '<summary>Document illisible avec cette clé</summary>'; });
      });
    });
  }
  // Page « Mes documents » : affiche les documents gardés dans le compte (si connecté avec la clé).
  function afficher(box) {
    if (!ls('dm_s')) return Promise.resolve(false);
    return cleLocale().then(function (key) { if (!key) return false; box.innerHTML = '<p>⏳ Chargement...</p>'; liste(key, box); return true; });
  }
  // 29 nov 2026 (Jeremy) : fichiers de « Mes documents » sauvegardés dans le compte, chiffrés sur l'appareil, sans limite totale.
  // Sans compte, rien ne change : les fichiers restent sur l'appareil. Le compte ajoute la copie chiffrée et la synchro entre appareils.
  function chiffrerBuf(key, buf) { var iv = crypto.getRandomValues(new Uint8Array(12)); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, buf).then(function (ct) { var o = new Uint8Array(12 + ct.byteLength); o.set(iv, 0); o.set(new Uint8Array(ct), 12); return o; }); }
  function dechiffrerBuf(key, u8) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8.slice(0, 12) }, key, u8.slice(12)); }
  function aboActif() { try { var a = JSON.parse(ls('dm_abo') || 'null'); return !!(a && a.jusqu && new Date(a.jusqu) > new Date()); } catch (e) { return false; } }
  var enCours = null, encore = false;
  function sync() {
    if (enCours) { encore = true; return enCours; }
    var D = window.PDFDemDocs, s = ls('dm_s');
    if (!D || !s) return Promise.resolve({ up: 0, down: 0, ok: false });
    enCours = cleLocale().then(function (key) {
      if (!key) return { up: 0, down: 0, ok: false };
      return Promise.all([api({ action: 'fichiers', s: s }), D.list()]).then(function (r) {
        var j = r[0], locaux = r[1] || [];
        if (!j.ok) return { up: 0, down: 0, ok: false };
        return Promise.all(j.items.map(function (it) { return dechiffrer(key, it.meta).then(function (m) { m.cid = it.id; return m; }).catch(function () { return null; }); })).then(function (nuage) {
          nuage = nuage.filter(Boolean);
          var parLocal = {}; nuage.forEach(function (m) { parLocal[m.l] = m; });
          var ids = {}; locaux.forEach(function (d) { ids[d.id] = 1; });
          var up = 0, down = 0, chaine = Promise.resolve(), plein = false;
          // 1 dec 2026 (Jeremy) : sauvegarde pour tous les comptes (10 Mo en gratuit, 500 Mo avec l'abonnement, vérifié par le serveur)
          locaux.forEach(function (d) {
            var mc = parLocal[d.id];
            if (mc) {
              if (!d.cloud) d.cloud = mc.cid;
              if ((mc.c || '') !== (d.cat || '')) {
                if ((d.catAt || 0) > (mc.u || 0)) chaine = chaine.then(function () { return chiffrer(key, { l: d.id, n: d.name, t: d.type, d: d.date, z: d.size, c: d.cat, u: d.catAt }).then(function (meta) { return api({ action: 'fichier_meta', s: s, id: mc.cid, meta: meta }); }).then(function () { return D.put(d); }); });
                else if (mc.c) { d.cat = mc.c; d.catAt = mc.u || 0; down++; chaine = chaine.then(function () { return D.put(d); }); }
              } else if (!d.cloud) chaine = chaine.then(function () { return D.put(d); });
              return;
            }
            chaine = chaine.then(function () {
              if (plein) return;
              return chiffrer(key, { l: d.id, n: d.name, t: d.type, d: d.date, z: d.size, c: d.cat, u: d.catAt || 0 }).then(function (meta) {
                return chiffrerBuf(key, d.buf).then(function (blob) {
                  return api({ action: 'fichier_envoi', s: s, meta: meta, taille: blob.byteLength }).then(function (e) {
                    if (!e.ok) { if (e.raison === 'plein') plein = true; return; }
                    return fetch(e.url, { method: 'PUT', headers: { 'content-type': 'application/octet-stream', 'x-upsert': 'true' }, body: blob }).then(function (rp) {
                      if (!rp.ok) { api({ action: 'fichier_retirer', s: s, id: e.id }); return; }
                      return api({ action: 'fichier_pret', s: s, id: e.id }).then(function () { d.cloud = e.id; up++; return D.put(d); });
                    });
                  });
                });
              }).catch(function () {});
            });
          });
          nuage.forEach(function (m) {
            if (ids[m.l]) return;
            chaine = chaine.then(function () {
              return api({ action: 'fichier_lien', s: s, id: m.cid }).then(function (e) {
                if (!e.ok) return;
                return fetch(e.url).then(function (rp) { return rp.arrayBuffer(); }).then(function (ab) { return dechiffrerBuf(key, new Uint8Array(ab)); }).then(function (buf) {
                  down++; return D.put({ id: m.l, name: m.n, type: m.t, size: m.z || buf.byteLength, date: m.d || Date.now(), buf: buf, cloud: m.cid, cat: m.c || (D.devinerCat ? D.devinerCat(m.n) : 'autre'), catAt: m.u || 0 });
                });
              }).catch(function () {});
            });
          });
          return chaine.then(function () { try { if (plein) localStorage.setItem('dm_plein', '1'); else localStorage.removeItem('dm_plein'); } catch (x) {} return { up: up, down: down, ok: true, total: nuage.length + up, plein: plein }; });
        });
      });
    }).catch(function () { return { up: 0, down: 0, ok: false }; }).then(function (r) { enCours = null; if (encore) { encore = false; return sync().then(function (r2) { return { up: r.up + r2.up, down: r.down + r2.down, ok: r2.ok }; }); } return r; });
    return enCours;
  }
  function retirerFichier(cid) { var s = ls('dm_s'); if (!s || !cid) return Promise.resolve(); return api({ action: 'fichier_retirer', s: s, id: cid }); }
  // 3 dec 2026 (Jeremy) : synchronisation chiffrée du suivi de « Mon dossier » entre appareils (un seul élément « suivi » gardé).
  function suiviLire() {
    var s = ls('dm_s'); if (!s) return Promise.resolve(null);
    return cleLocale().then(function (key) { if (!key) return null; return api({ action: 'liste', s: s }).then(function (j) {
      if (!j.ok) return null; var it = (j.items || []).filter(function (x) { return x.kind === 'suivi'; });
      if (!it.length) return { ids: [], data: null };
      return dechiffrer(key, it[0].data).then(function (o) { return { ids: it.map(function (x) { return x.id; }), data: o }; }).catch(function () { return { ids: it.map(function (x) { return x.id; }), data: null }; });
    }); });
  }
  function suiviGarder(obj, anciens) {
    var s = ls('dm_s'); if (!s) return Promise.resolve(null);
    return cleLocale().then(function (key) { if (!key) return null; return chiffrer(key, obj).then(function (d) { return api({ action: 'garder', s: s, kind: 'suivi', data: d }); }).then(function (j) {
      if (!j.ok) return null; (anciens || []).forEach(function (id) { if (id !== j.id) api({ action: 'retirer', s: s, id: id }); }); return j.id;
    }); });
  }
  // 3 dec 2026 (Jeremy) : envois par lien sécurisé rattachés au compte (chiffrés), pour les retrouver sur tous ses appareils.
  function moi() { var s = ls('dm_s'); if (!s) return Promise.resolve(null); return api({ action: 'moi', s: s }).then(function (j) { return j.ok ? j.compte : null; }); }
  function envoisLire() {
    var s = ls('dm_s'); if (!s) return Promise.resolve([]);
    return cleLocale().then(function (key) { if (!key) return []; return api({ action: 'liste', s: s }).then(function (j) {
      var it = (j.items || []).filter(function (x) { return x.kind === 'envoi'; });
      return Promise.all(it.map(function (x) { return dechiffrer(key, x.data).then(function (o) { o.cid = x.id; return o; }).catch(function () { return null; }); })).then(function (l) { return l.filter(Boolean); });
    }); });
  }
  function envoiRetirer(cid) { var s = ls('dm_s'); if (!s || !cid) return Promise.resolve(); return api({ action: 'retirer', s: s, id: cid }); }
  window.DMC = { moi: moi, envoisLire: envoisLire, envoiRetirer: envoiRetirer, suiviLire: suiviLire, suiviGarder: suiviGarder, garder: garder, afficher: afficher, sync: sync, retirerFichier: retirerFichier };

  /* ---------- Page /compte/ ---------- */
  var root = document.querySelector('[data-compte]'); if (!root) return;
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'compte:' + t); } catch (e) {} }
  var C = null, emailEnCours = '';

  function vueConnexion() {
    root.innerHTML = '';
    var f = el('div', { class: 'cpt-card' });
    f.innerHTML = '<h2>Se connecter ou créer son compte</h2><p>Indiquez votre adresse e-mail : nous vous envoyons un code à 6 chiffres. Pas de mot de passe à retenir.</p>';
    var em = el('input', { type: 'email', autocomplete: 'email', placeholder: 'votre@adresse.fr', 'aria-label': 'Adresse e-mail', class: 'cpt-in' });
    var nl = el('label', { class: 'cpt-chk' }); var cb = el('input', { type: 'checkbox' }); nl.appendChild(cb); nl.appendChild(el('span', null, 'Je veux recevoir les nouveautés du site et les infos utiles sur les administrations (2 e-mails par mois au plus, désinscription en un clic).'));
    var go = el('button', { type: 'button', class: 'go' }, 'Recevoir mon code'), m = el('p', { class: 'cpt-m', role: 'status' });
    f.appendChild(em); f.appendChild(nl); f.appendChild(go); f.appendChild(m); root.appendChild(f);
    go.onclick = function () {
      var v = em.value.trim(); if (!/^\S+@\S+\.\S+$/.test(v)) { m.textContent = 'Adresse e-mail invalide.'; return; }
      go.disabled = true; m.textContent = '⏳ Envoi du code...';
      api({ action: 'code', email: v }).then(function (j) {
        go.disabled = false;
        if (!j.ok) { m.textContent = j.raison === 'limite' ? 'Trop de demandes, réessayez dans une heure.' : 'Le code n\'a pas pu être envoyé, réessayez.'; return; }
        emailEnCours = v; ls('dm_nl_att', cb.checked ? '1' : null); hit('code'); vueCode(cb.checked);
      });
    };
  }
  function vueCode(newsletter) {
    root.innerHTML = '';
    var f = el('div', { class: 'cpt-card' });
    f.innerHTML = '<h2>Entrez votre code</h2><p>Nous avons envoyé un code à <b>' + esc(emailEnCours) + '</b>. Pensez à regarder dans les indésirables.</p>';
    var c = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', placeholder: '123456', 'aria-label': 'Code reçu par e-mail', class: 'cpt-in cpt-code' });
    var go = el('button', { type: 'button', class: 'go' }, 'Me connecter'), m = el('p', { class: 'cpt-m', role: 'status' }), back = el('button', { type: 'button', class: 'cpt-lien' }, 'Changer d\'adresse');
    f.appendChild(c); f.appendChild(go); f.appendChild(m); f.appendChild(back); root.appendChild(f); c.focus();
    back.onclick = vueConnexion;
    // 1 dec 2026 (Jeremy) : le code collé avec des espaces passe quand même, et la connexion part toute seule à 6 chiffres
    c.addEventListener('input', function () { var d = c.value.replace(/\D/g, '').slice(0, 6); if (d !== c.value) c.value = d; if (d.length === 6 && !go.disabled) go.click(); });
    go.onclick = function () {
      go.disabled = true; m.textContent = '⏳ Vérification...';
      api({ action: 'verifier', email: emailEnCours, code: c.value.replace(/\D/g, ''), newsletter: !!newsletter }).then(function (j) {
        go.disabled = false;
        if (!j.ok) { m.textContent = j.raison === 'expire' ? 'Code expiré, demandez-en un nouveau.' : j.raison === 'essais' ? 'Trop d\'essais, demandez un nouveau code.' : 'Code incorrect.'; return; }
        ls('dm_s', j.s); C = j.compte; memoAbo(C); hit(j.nouveau ? 'cree' : 'connexion');
        // 7 déc 2026 : connexion demandée pour répondre à une question : on y retourne tout de suite (la clé des documents pourra être créée plus tard).
        var rt = /[?&]retour=([^&]+)/.exec(location.search); if (rt) { var dest = decodeURIComponent(rt[1]); if (/^\/(questions|avis-[a-z-]+)\/[a-z0-9-]*\/?(#[a-z]+)?$/.test(dest)) { location.href = dest; return; } }
        suite();
      });
    };
  }
  function suite() {
    if (!C) return vueConnexion();
    if (!C.verif) return vueNouvelleCle(false);
    cleLocale().then(function (k) { if (!k) vueEntrerCle(); else vueCompte(k); });
  }
  function vueNouvelleCle(remplacer) {
    root.innerHTML = '';
    var cle = nouvelleCle(), f = el('div', { class: 'cpt-card' });
    f.innerHTML = '<h2>' + (remplacer ? 'Nouvelle clé secrète' : 'Votre clé secrète') + '</h2><p>Elle chiffre vos lettres et explications gardées : <b>personne d\'autre que vous ne peut les lire, pas même nous</b>. Notez-la ou téléchargez-la. Elle vous sera demandée sur un nouvel appareil.</p>'
      + (remplacer ? '<p class="cpt-alerte">Attention : créer une nouvelle clé efface définitivement les documents gardés avec l\'ancienne.</p>' : '')
      + '<p class="cpt-cle">' + cle + '</p>';
    var r = el('div', { class: 'cpt-row' }), cp = el('button', { type: 'button', class: 'cpt-sec' }, 'Copier'), dl = el('button', { type: 'button', class: 'cpt-sec' }, 'Télécharger');
    r.appendChild(cp); r.appendChild(dl); f.appendChild(r);
    var ok = el('label', { class: 'cpt-chk' }); var cb = el('input', { type: 'checkbox' }); ok.appendChild(cb); ok.appendChild(el('span', null, 'J\'ai noté ma clé. Je sais que si je la perds, mes documents gardés sont perdus.'));
    var go = el('button', { type: 'button', class: 'go' }, 'Continuer'), m = el('p', { class: 'cpt-m', role: 'status' });
    f.appendChild(ok); f.appendChild(go); f.appendChild(m); root.appendChild(f);
    cp.onclick = function () { try { navigator.clipboard.writeText(cle).then(function () { cp.textContent = '✓ Copiée'; }); } catch (e) {} };
    dl.onclick = function () { var a = el('a', { href: URL.createObjectURL(new Blob(['Clé secrète PDF Démarches (compte ' + C.email + ') :\n' + cle + '\n\nGardez-la en lieu sûr : sans elle, vos documents gardés ne peuvent pas être lus.\n'], { type: 'text/plain' })), download: 'cle-pdf-demarches.txt' }); document.body.appendChild(a); a.click(); a.remove(); };
    go.onclick = function () {
      if (!cb.checked) { m.textContent = 'Cochez la case pour confirmer que vous avez noté votre clé.'; return; }
      go.disabled = true; m.textContent = '⏳ Préparation...';
      var sel = b64(crypto.getRandomValues(new Uint8Array(16)));
      derive(cle, sel).then(function (key) {
        return chiffrer(key, { ok: 'pdfdemarches' }).then(function (v) { return api({ action: 'cle', s: ls('dm_s'), sel: sel, verif: v, remplacer: !!remplacer }); }).then(function (j) {
          if (!j.ok) { go.disabled = false; m.textContent = 'Erreur, réessayez.'; return; }
          return crypto.subtle.exportKey('raw', key).then(function (raw) { ls('dm_k', b64(raw)); C = j.compte; hit('cle'); vueCompte(key); });
        });
      });
    };
  }
  function vueEntrerCle() {
    root.innerHTML = '';
    var f = el('div', { class: 'cpt-card' });
    f.innerHTML = '<h2>Entrez votre clé secrète</h2><p>Pour lire vos documents gardés sur cet appareil.</p>';
    var k = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXXX-XXXXX-XXXXX-XXXXX-XXXXX', 'aria-label': 'Clé secrète', class: 'cpt-in' });
    var go = el('button', { type: 'button', class: 'go' }, 'Valider'), m = el('p', { class: 'cpt-m', role: 'status' }), perdu = el('button', { type: 'button', class: 'cpt-lien' }, 'Clé perdue ? Créer une nouvelle clé (efface les documents gardés)'), plus = el('button', { type: 'button', class: 'cpt-lien' }, 'Continuer sans ma clé');
    f.appendChild(k); f.appendChild(go); f.appendChild(m); f.appendChild(plus); f.appendChild(perdu); root.appendChild(f);
    perdu.onclick = function () { vueNouvelleCle(true); };
    plus.onclick = function () { vueCompte(null); };
    go.onclick = function () {
      go.disabled = true; m.textContent = '⏳ Vérification...';
      derive(k.value, C.sel).then(function (key) {
        return dechiffrer(key, C.verif).then(function (o) {
          if (!o || o.ok !== 'pdfdemarches') throw 0;
          return crypto.subtle.exportKey('raw', key).then(function (raw) { ls('dm_k', b64(raw)); vueCompte(key); });
        });
      }).catch(function () { go.disabled = false; m.textContent = 'Cette clé ne correspond pas. Vérifiez les lettres et les chiffres.'; });
    };
  }
  function vueCompte(key) {
    root.innerHTML = '';
    var lanc = Date.now() < Date.parse('2027-01-01T00:00:00+01:00');
    var h = '<div class="cpt-card"><p class="cpt-email">Connecté avec <b>' + esc(C.email) + '</b></p>';
    if (C.abonne) h += '<p class="cpt-ok">✓ Compte complet actif jusqu\'au ' + jour(C.jusqu) + ' (pas de renouvellement automatique : un rappel vous sera envoyé avant la fin)</p><ul class="cpt-av"><li>🔒 500 Mo de sauvegarde chiffrée pour vos documents</li><li>📱 Accès depuis tous vos appareils</li><li>🗂️ Documents prêts pour vos prochaines démarches</li><li>✨ L\'IA sans limite et pas de publicité</li></ul><p><a href="https://jeremstyke.gumroad.com/l/zuyahi?wanted=true' + (Date.now() < Date.parse('2027-01-01T00:00:00+01:00') ? '&code=NOEL' : '') + '&compte=' + encodeURIComponent(C.email) + '" target="_blank" rel="noopener">Ajouter 1 an</a></p>';
    var offre = '';
    // 1 dec 2026 (Jeremy) : l'offre du compte complet passe après Mes fichiers et les lettres
    if (!C.abonne) offre += '<div class="cpt-card"><h2>Passez au compte complet</h2><p class="cpt-promesse">🔒 <b>Vos documents vous appartiennent. Nous ne pouvons pas les consulter. Vous seul détenez la clé permettant de les déchiffrer.</b></p><ul class="cpt-av"><li><b>🔒 500 Mo de sauvegarde</b> pour vos documents (10 Mo avec le compte gratuit), toujours chiffrés avec votre clé secrète. Personne d\'autre que vous ne peut les lire, pas même nous.</li><li><b>📱 Accès depuis plusieurs appareils</b> : téléphone, ordinateur, tablette</li><li><b>🗂️ Classés par catégories</b> (identité, logement, CAF, MDPH, impôts...) et <b>prêts pour vos prochaines démarches</b></li><li><b>✨ L\'IA sans limite</b> pour vos lettres et vos courriers, et <b>pas de publicité</b></li></ul>'
      // 1 dec 2026 (Jeremy) : code NOEL appliqué automatiquement jusqu'au 31 décembre 2026 ; 2 déc 2026 : offre spéciale 4,99 € TTC pour 1 an (au lieu de 9,99 €)
      + (lanc ? '<p class="cpt-lanc">🎄 <b>Offre spéciale jusqu\'au 31 décembre</b> : <s>9,99 €</s> <b>4,99 € pour 1 an</b>, code NOEL déjà appliqué.</p>' : '')
      + '<p class="cpt-prix"><b>9,99 € TTC pour 1 an</b>, payé une seule fois. <b>Pas d\'abonnement</b>, pas de renouvellement automatique : nous vous envoyons un rappel avant la fin.</p>'
      + '<p><a class="go" id="cpt-abo" href="https://jeremstyke.gumroad.com/l/zuyahi?wanted=true' + (lanc ? '&code=NOEL' : '') + '&compte=' + encodeURIComponent(C.email) + '" target="_blank" rel="noopener">Prendre 1 an pour ' + (lanc ? '4,99 €' : '9,99 €') + '</a></p><p class="cpt-petit">Le paiement se fait sur Gumroad. Utilisez de préférence la même adresse e-mail. Voir les <a href="/conditions-de-vente/">conditions de vente</a>. Revenez ensuite sur cette page : votre compte se met à jour tout seul.</p></div>';
    h += '<label class="cpt-chk"><input type="checkbox" id="cpt-nl"' + (C.lettre ? ' checked' : '') + '><span>Recevoir les nouveautés du site et les infos utiles sur les administrations</span></label></div>';
    var mo = function (n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0).replace('.', ',') + ' Mo'; }, pc = C.quota ? Math.min(100, Math.round(100 * (C.utilise || 0) / C.quota)) : 0;
    h += '<div class="cpt-card"><h2>Mes fichiers sauvegardés</h2><p class="cpt-petit">Les fichiers de <a href="/mes-documents/">Mes documents</a> sont sauvegardés ici automatiquement, chiffrés. Pour en supprimer un, utilisez Mes documents.</p>'
      + (C.quota ? '<p style="margin:10px 0 4px"><b>' + mo(C.utilise || 0) + '</b> utilisés sur ' + mo(C.quota) + '</p><div style="height:10px;border-radius:99px;background:#E6EAF0;overflow:hidden"><div style="height:100%;width:' + pc + '%;background:' + (pc >= 90 ? '#C2410C' : '#17784A') + '"></div></div>' + (!C.abonne ? '<p class="cpt-petit" style="margin-top:8px">' + (pc >= 90 ? '⚠️ Bientôt plein. ' : '') + 'Besoin de plus de place ? Le compte complet passe à <b>500 Mo</b>.</p>' : '') : '')
      + '<div id="cpt-fich">' + (key ? '<p>⏳ Chargement...</p>' : '<p>Entrez votre clé secrète pour les voir.</p>') + '</div></div>';
    h += '<div class="cpt-card"><h2>Mes démarches et mes envois</h2><p>📌 <a href="/mon-dossier/">Mon dossier</a> : vos démarches en cours et leurs dates limites, synchronisées sur tous vos appareils.</p><p>📤 <a href="/envoyer-des-documents/">Mes envois sécurisés</a> : vos liens en cours et s\'ils ont été téléchargés.</p></div>';
    h += '<div class="cpt-card"><h2>Lettres et explications gardées</h2><div id="cpt-liste">' + (C.abonne || C.nb ? (key ? '<p>⏳ Chargement...</p>' : '<p>Entrez votre clé secrète pour les lire. <button type="button" class="cpt-lien" id="cpt-k">Entrer ma clé</button></p>') : '<p>Chaque lettre rédigée et chaque courrier expliqué par l\'IA seront gardés ici.</p>') + '</div></div>';
    h += offre;
    h += '<div class="cpt-card cpt-bas"><button type="button" class="cpt-sec" id="cpt-out">Se déconnecter</button> <button type="button" class="cpt-danger" id="cpt-del">Supprimer mon compte</button><p class="cpt-m" id="cpt-dm" role="status"></p></div>';
    root.innerHTML = h;
    var ab = document.getElementById('cpt-abo'); if (ab) ab.onclick = function () { hit('abonnement'); ls('dm_abo_att', String(Date.now())); };
    document.getElementById('cpt-nl').onchange = function (e) { api({ action: 'lettre', s: ls('dm_s'), oui: e.target.checked }); };
    var kb = document.getElementById('cpt-k'); if (kb) kb.onclick = vueEntrerCle;
    document.getElementById('cpt-out').onclick = function () { ['dm_s', 'dm_k', 'dm_abo'].forEach(function (k) { ls(k, null); }); C = null; vueConnexion(); };
    var del = document.getElementById('cpt-del'), arm = false;
    del.onclick = function () {
      var dm = document.getElementById('cpt-dm');
      if (!arm) { arm = true; del.textContent = 'Confirmer la suppression définitive'; dm.textContent = 'Tout sera effacé : compte et documents gardés.' + ''; return; }
      api({ action: 'supprimer_compte', s: ls('dm_s') }).then(function (j) { if (j.ok) { ['dm_s', 'dm_k', 'dm_abo'].forEach(function (k) { ls(k, null); }); C = null; root.innerHTML = '<div class="cpt-card"><p>✓ Votre compte et vos données ont été supprimés.</p></div>'; hit('supprime'); } });
    };
    if (key && (C.abonne || C.nb)) liste(key, document.getElementById('cpt-liste'));
    var bf = document.getElementById('cpt-fich'); if (key && bf) mesFichiers(key, bf);
  }
  function taille(n) { return n < 1024 ? n + ' o' : n < 1048576 ? (n / 1024).toFixed(1).replace('.', ',') + ' Ko' : (n / 1048576).toFixed(1).replace('.', ',') + ' Mo'; }
  function mesFichiers(key, box) {
    var s = ls('dm_s');
    api({ action: 'fichiers', s: s }).then(function (j) {
      if (!j.ok) { box.innerHTML = '<p>Impossible de charger vos fichiers.</p>'; return; }
      if (!j.items.length) { box.innerHTML = '<p>Aucun fichier pour l\'instant. Chaque fichier préparé avec un outil du site sera sauvegardé ici.</p>'; return; }
      box.innerHTML = '';
      j.items.forEach(function (it) {
        var d = el('div', { class: 'cpt-doc cpt-f' }); box.appendChild(d);
        dechiffrer(key, it.meta).then(function (m) {
          d.innerHTML = '<div class="cpt-fl"><b>' + (/pdf/.test(m.t) ? '📄 ' : '🖼️ ') + esc(m.n) + '</b><span>' + taille(m.z || it.taille) + ' · ' + jour(m.d || it.created_at) + '</span></div>';
          var b = el('button', { type: 'button', class: 'cpt-sec' }, 'Télécharger'); d.appendChild(b);
          b.onclick = function () {
            b.disabled = true; b.textContent = '⏳';
            api({ action: 'fichier_lien', s: s, id: it.id }).then(function (e) {
              if (!e.ok) throw 0;
              return fetch(e.url).then(function (r) { return r.arrayBuffer(); }).then(function (ab) { return dechiffrerBuf(key, new Uint8Array(ab)); });
            }).then(function (buf) {
              var a = el('a', { href: URL.createObjectURL(new Blob([buf], { type: m.t })), download: m.n }); document.body.appendChild(a); a.click(); a.remove();
              b.disabled = false; b.textContent = 'Télécharger';
            }).catch(function () { b.disabled = false; b.textContent = 'Échec, réessayez'; });
          };
        }).catch(function () { d.innerHTML = '<p>Fichier illisible avec cette clé</p>'; });
      });
    });
  }
  function rafraichir() { var s = ls('dm_s'); if (!s) return Promise.resolve(null); return api({ action: 'moi', s: s }).then(function (j) { if (!j.ok) { if (j.raison === 'session') ['dm_s', 'dm_abo'].forEach(function (k) { ls(k, null); }); return null; } memoAbo(j.compte); return j.compte; }); }
  // Retour de Gumroad : on revérifie l'abonnement quand la page revient au premier plan.
  function retour() { if (document.visibilityState === 'hidden' || !ls('dm_abo_att') || !C || C.abonne) return; rafraichir().then(function (c) { if (c && c.abonne) { ls('dm_abo_att', null); C = c; suite(); } }); }
  document.addEventListener('visibilitychange', retour); window.addEventListener('focus', retour);
  setInterval(function () { if (ls('dm_abo_att') && Date.now() - +ls('dm_abo_att') < 1800e3) retour(); }, 5000);
  root.innerHTML = '<div class="cpt-card"><p>Chargement...</p></div>';
  // 1 dec 2026 (Jeremy) : bouton « Me connecter » du mail : adresse et code dans la partie # du lien
  var lien = /[#&]e=([^&]+)&c=(\d{6})/.exec(location.hash);
  if (lien) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (x) {}
    emailEnCours = decodeURIComponent(lien[1]); vueCode(ls('dm_nl_att') === '1');
    var ci = root.querySelector('.cpt-code'); if (ci) { ci.value = lien[2]; root.querySelector('.go').click(); }
  } else
  rafraichir().then(function (c) { C = c; suite(); });
})();
