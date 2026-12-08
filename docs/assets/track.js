// Mesure d'audience anonyme (pages vues et clics vers Amazon), partagée avec les autres sites.
(function(){
  var SITE = 'demarches';
  var SB = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/rest/v1/vcs_hits';
  var KEY = 'sb_publishable_7aA-njoU5fU2ialO0ExwQQ_REHjAEIe';
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){ return null; } }
  if (/[?&]moi=1/.test(location.search)) ls('aff_moi', '1');
  if (/[?&]moi=0/.test(location.search)) ls('aff_moi', '0');
  var bot = (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse|headless|preview|google-|googleother|inspection|mediapartners|pagespeed|gtmetrix/i.test(navigator.userAgent));
  var vid = ls('aff_vid'); if (!vid) { vid = Math.random().toString(36).slice(2, 12); ls('aff_vid', vid); }
  var dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  var ref = document.referrer ? (document.referrer.indexOf(location.host) > -1 ? 'interne' : document.referrer.split('/')[2] || '') : '';
  function hit(kind, target){
    if (bot || ls('aff_moi') === '1') return;
    var body = JSON.stringify({site: SITE, kind: kind, path: location.pathname.slice(0, 290), ref: ref.slice(0, 290), dev: dev, vid: vid, target: (target || '').slice(0, 290)});
    try { fetch(SB, {method: 'POST', keepalive: true, headers: {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}, body: body}); } catch(e){}
  }
  // 7 déc 2026 : sur téléphone, la page du CV se recharge souvent. On note comment la page a été ouverte (nav = navigate, reload, back_forward),
  // si le navigateur l'avait jetée (discard), si l'ouverture précédente n'a pas été fermée proprement (crash probable), et le navigateur.
  var info = '';
  try {
    var nt = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type || '';
    var ua = navigator.userAgent, br = /FBAN|FBAV|FB_IAB|Instagram/.test(ua) ? 'fb-app' : /GSA\//.test(ua) ? 'google-app' : /SamsungBrowser/.test(ua) ? 'samsung' : /CriOS|Chrome/.test(ua) ? 'chrome' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /Safari/.test(ua) ? 'safari' : 'autre';
    var os = /iPhone|iPad|iPod/.test(ua) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
    var vivant = null; try { vivant = sessionStorage.getItem('dm_vivant'); sessionStorage.setItem('dm_vivant', location.pathname); } catch (e) {}
    addEventListener('pagehide', function(){ try { sessionStorage.removeItem('dm_vivant'); } catch (e) {} });
    info = 'nav:' + nt + (document.wasDiscarded ? ':jetee' : '') + (vivant === location.pathname ? ':crash' : '') + ':' + os + ':' + br;
  } catch (e) {}
  hit('view', info);
  // 8 déc 2026 : temps passé (secondes visibles), envoyé quand la page passe en arrière-plan ou se ferme
  var vu = document.visibilityState === 'visible' ? Date.now() : 0, cumul = 0;
  function envoyerDuree(){ if (vu) { cumul += (Date.now() - vu) / 1000; vu = 0; } var s = Math.round(cumul); if (s >= 2) { hit('duree', String(Math.min(s, 1800))); } cumul = 0; }
  document.addEventListener('visibilitychange', function(){ if (document.visibilityState === 'hidden') envoyerDuree(); else vu = Date.now(); });
  addEventListener('pagehide', envoyerDuree);
  // 28 nov 2026 (Jeremy) : utilisation réelle des outils (assets/app.js appelle window.dmHit('pdf', 'outil:<mode>:<réglage>'))
  window.dmHit = hit;
  // 15 nov 2026 (Jeremy) : copie dans les stats de CVLibre (section Démarches de cvlibre.com/stats/)
  try { if (!bot && ls('aff_moi') !== '1') fetch('https://zltqrnflowxkycrjmhbx.supabase.co/rest/v1/rpc/track', {method: 'POST', keepalive: true, headers: {'content-type': 'application/json', apikey: 'sb_publishable_KVXGhm7oHvaymjzOZyfp6A_03X6EcXr'}, body: JSON.stringify({p: ('/demarches' + location.pathname).slice(0, 120), e: 'dem_view', r: ref.slice(0, 80), d: dev})}).catch(function(){}); } catch(e) {}
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href*="amazon.fr"]');
    if (a) { var m = a.href.match(/[?&]k=([^&]+)/); hit('amz', m ? decodeURIComponent(m[1].replace(/\+/g, ' ')) : a.href.split('?')[0]); }
  }, true);
  // 21 nov 2026 : clics vers le partenaire NordVPN, et chargement de l'encart (assets/partner.js)
  document.addEventListener('click', function(e){
    var a = e.target.closest && e.target.closest('a[href*="go.nordvpn.net"]');
    if (a) hit('vpn', location.pathname);
  }, true);
  // 28 nov 2026 (Jeremy) : plus d encart NordVPN sur PDF Démarches (assets/partner.js n est plus chargé)
})();

/* 29 nov 2026 : après un paiement Gumroad, bandeau pour revenir à la lettre commencée. */
(function () {
  try {
    var o = JSON.parse(localStorage.getItem('dm_ia_last') || 'null'); if (!o || Date.now() - o.at > 36e5 || !/^\/[a-z0-9\/-]*$/.test(o.v) || o.v === location.pathname) return;
    var pend = false; for (var i = 0; i < localStorage.length; i++) if (/^dm_ia_pend_/.test(localStorage.key(i))) pend = true;
    if (!pend) return;
    function show() { var b = document.createElement('div'); b.setAttribute('style', 'position:sticky;top:0;z-index:50;background:#17784A;color:#fff;padding:12px 16px;text-align:center;font:600 16px/1.4 Arial,sans-serif'); b.innerHTML = 'Votre paiement est pris en compte. <a href="' + o.v + '" style="color:#fff;text-decoration:underline">Revenir à ma lettre</a>'; document.body.insertBefore(b, document.body.firstChild); }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  } catch (e) {}
})();

