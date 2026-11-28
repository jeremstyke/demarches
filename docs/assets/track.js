// Mesure d'audience anonyme (pages vues et clics vers Amazon), partagée avec les autres sites.
(function(){
  var SITE = 'demarches';
  var SB = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/rest/v1/vcs_hits';
  var KEY = 'sb_publishable_7aA-njoU5fU2ialO0ExwQQ_REHjAEIe';
  function ls(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){ return null; } }
  if (/[?&]moi=1/.test(location.search)) ls('aff_moi', '1');
  if (/[?&]moi=0/.test(location.search)) ls('aff_moi', '0');
  var bot = /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent);
  var vid = ls('aff_vid'); if (!vid) { vid = Math.random().toString(36).slice(2, 12); ls('aff_vid', vid); }
  var dev = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop';
  var ref = document.referrer ? (document.referrer.indexOf(location.host) > -1 ? 'interne' : document.referrer.split('/')[2] || '') : '';
  function hit(kind, target){
    if (bot || ls('aff_moi') === '1') return;
    var body = JSON.stringify({site: SITE, kind: kind, path: location.pathname.slice(0, 290), ref: ref.slice(0, 290), dev: dev, vid: vid, target: (target || '').slice(0, 290)});
    try { fetch(SB, {method: 'POST', keepalive: true, headers: {'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal'}, body: body}); } catch(e){}
  }
  hit('view');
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
