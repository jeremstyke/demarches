/* PDF Démarches : calculateurs (29 nov 2026). Tout se calcule sur l'appareil, rien n'est envoyé. */
(function () {
  'use strict';
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function parse(v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3], 12); return isNaN(d) ? null : d; }
  function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function fmt(d, jour) { return (jour ? JOURS[d.getDay()] + ' ' : '') + (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + ' ' + d.getFullYear(); }
  // Ajoute n mois de date à date ; s'il n'y a pas le même jour dans le mois d'arrivée, prend le dernier jour du mois.
  function addMonths(d, n) { var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate(); var last = new Date(y, m + 1, 0, 12).getDate(); return new Date(y, m, Math.min(day, last), 12); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function euros(x) { return (Math.round(x * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
  function today() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate(), 12); }
  // Jours fériés en France métropolitaine.
  function paques(y) { var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da, 12); }
  function ferie(d) {
    var y = d.getFullYear(), k = iso(d), p = paques(y);
    var l = [y + '-01-01', y + '-05-01', y + '-05-08', y + '-07-14', y + '-08-15', y + '-11-01', y + '-11-11', y + '-12-25', iso(addDays(p, 1)), iso(addDays(p, 39)), iso(addDays(p, 50))];
    return l.indexOf(k) >= 0;
  }
  function hit(t) { try { window.dmHit && window.dmHit('pdf', 'calc:' + t); } catch (e) {} }
  function field(lab, inp, aide) { var w = el('label', { class: 'ff' }, '<span>' + lab + '</span>'); w.appendChild(inp); if (aide) w.appendChild(el('small', { class: 'calc-aide' }, aide)); return w; }
  function dateInput(id, val) { var i = el('input', { type: 'date', id: id }); if (val) i.value = val; return i; }
  function numInput(id, ph) { return el('input', { type: 'number', id: id, min: '0', step: '0.01', inputmode: 'decimal', placeholder: ph || '' }); }
  function select(id, opts) { var s = el('select', { id: id }); opts.forEach(function (o) { s.appendChild(el('option', { value: o[0] }, esc(o[1]))); }); return s; }

  var C = {};

  /* ---------- Fin du préavis du locataire ---------- */
  C.preavis = function (root) {
    var type = select('c_type', [['3', 'Logement vide : 3 mois'], ['1m', 'Logement meublé : 1 mois'], ['1z', 'Logement vide en zone tendue : 1 mois'], ['1r', 'Logement vide avec un motif de préavis réduit : 1 mois']]);
    var rec = dateInput('c_rec', iso(today()));
    var loyer = numInput('c_loyer', 'Exemple : 650');
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Type de logement et durée du préavis', type));
    g.appendChild(field('Date de réception de votre lettre par le propriétaire', rec, 'Date de l\'avis de réception du recommandé, ou de la remise en main propre. Pas la date d\'envoi.'));
    g.appendChild(field('Loyer mensuel charges comprises (facultatif)', loyer, 'Pour estimer le loyer du dernier mois.'));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function go() {
      var d = parse(rec.value); if (!d) { out.innerHTML = '<p>Indiquez la date de réception de votre lettre.</p>'; return; }
      var n = type.value === '3' ? 3 : 1, fin = addMonths(d, n);
      var h = '<p class="calc-big">Votre préavis se termine le <b>' + fmt(fin, true) + '</b></p>';
      h += '<p>Préavis de ' + (n === 3 ? '3 mois' : '1 mois') + ' compté de date à date à partir du ' + fmt(d) + '. Les week-ends et jours fériés comptent : la date ne change pas si elle tombe un dimanche.</p>';
      var L = parseFloat(String(loyer.value).replace(',', '.'));
      if (L > 0) {
        var jm = new Date(fin.getFullYear(), fin.getMonth() + 1, 0, 12).getDate(), j = fin.getDate();
        h += '<p>Loyer du dernier mois (' + MOIS[fin.getMonth()] + ') : environ <b>' + euros(L * j / jm) + '</b>, soit ' + j + ' jour' + (j > 1 ? 's' : '') + ' sur ' + jm + '. Vous ne payez plus rien si un nouveau locataire entre avant la fin du préavis, avec l\'accord du propriétaire.</p>';
      }
      if (type.value === '1r') h += '<p class="calc-note">Pour avoir droit à 1 mois, indiquez le motif dans la lettre et joignez le justificatif (attestation de l\'employeur, notification de perte d\'emploi, attribution RSA ou AAH...). Sans justificatif, le propriétaire peut réclamer 3 mois.</p>';
      if (type.value === '1z') h += '<p class="calc-note">Vérifiez que votre commune est bien en zone tendue sur Service-Public.fr avant d\'envoyer la lettre.</p>';
      h += '<a class="go" href="../../modeles/preavis-depart-logement/">Écrire ma lettre de préavis gratuitement</a>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('preavis:fait'); }
    }
    [type, rec, loyer].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  /* ---------- Date limite de recours CAF, CPAM, MSA ---------- */
  C.recours = function (root) {
    var org = select('c_org', [['caf', 'Caf'], ['cpam', 'CPAM (Assurance Maladie)'], ['msa', 'MSA']]);
    var dec = dateInput('c_dec', '');
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Organisme qui a pris la décision', org));
    g.appendChild(field('Date à laquelle vous avez reçu la décision', dec, 'La date de réception du courrier (avis de réception si recommandé). Pour une décision déposée dans votre espace en ligne, la date de dépôt indiquée.'));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function go() {
      var d = parse(dec.value); if (!d) { out.innerHTML = '<p>Indiquez la date à laquelle vous avez reçu la décision.</p>'; return; }
      var lim = addMonths(d, 2), report = lim, t = today();
      while (report.getDay() === 0 || report.getDay() === 6 || ferie(report)) report = addDays(report, 1);
      var reste = Math.round((lim - t) / 864e5), O = org.value === 'caf' ? 'de la Caf' : org.value === 'cpam' ? 'de la CPAM' : 'de la MSA';
      var h = '<p class="calc-big">Date limite : <b>' + fmt(lim, true) + '</b></p>';
      if (report.getTime() !== lim.getTime()) h += '<p>Cette date tombe un ' + (ferie(lim) ? 'jour férié' : JOURS[lim.getDay()]) + ' : le délai est en principe reporté au <b>' + fmt(report, true) + '</b>. Par prudence, ne comptez pas sur ce report.</p>';
      if (reste > 7) h += '<p>Il vous reste <b>' + reste + ' jours</b> pour saisir la commission de recours amiable ' + O + '. Envoyez votre recours le plus tôt possible.</p>';
      else if (reste >= 0) h += '<p class="calc-alerte">Il ne vous reste que <b>' + reste + ' jour' + (reste > 1 ? 's' : '') + '</b>. Envoyez votre recours tout de suite : le recommandé doit être reçu à temps, ou déposez-le dans votre espace en ligne.</p>';
      else h += '<p class="calc-alerte">Le délai de deux mois semble dépassé. Le recours risque d\'être jugé tardif. Vérifiez sur la décision les délais indiqués : s\'ils n\'y figurent pas, le délai peut ne pas vous être opposé. Vous pouvez aussi demander un réexamen ou une remise de dette.</p>';
      h += '<p class="calc-note">Le délai de deux mois court à partir de la notification de la décision (article R142-1 du Code de la sécurité sociale). La lettre de décision indique les délais et l\'adresse du recours : en cas de différence, c\'est elle qui fait foi.</p>';
      h += '<a class="go" href="../../modeles/' + (org.value === 'cpam' ? 'recours-cpam' : 'recours-caf') + '/">Écrire mon recours gratuitement</a>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('recours:fait:' + org.value); }
    }
    [org, dec].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  /* ---------- Pénalité de retard du dépôt de garantie ---------- */
  C.depot = function (root) {
    var cles = dateInput('c_cles', '');
    var edl = select('c_edl', [['1', 'Oui, identique à l\'état des lieux d\'entrée'], ['2', 'Non, il y a des différences']]);
    var loyer = numInput('c_loyer', 'Exemple : 650');
    var depot = numInput('c_depot', 'Exemple : 650');
    var ret = numInput('c_ret', '0');
    var rest = dateInput('c_rest', '');
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Date de remise des clés', cles));
    g.appendChild(field('L\'état des lieux de sortie est-il conforme ?', edl));
    g.appendChild(field('Loyer mensuel hors charges', loyer));
    g.appendChild(field('Montant du dépôt de garantie', depot));
    g.appendChild(field('Retenues justifiées par le propriétaire (facultatif)', ret, 'Réparations ou loyers impayés justifiés par des devis ou factures.'));
    g.appendChild(field('Date de restitution (laissez vide si vous n\'avez rien reçu)', rest));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function num(i) { var x = parseFloat(String(i.value).replace(',', '.')); return x > 0 ? x : 0; }
    function go() {
      var d = parse(cles.value); if (!d) { out.innerHTML = '<p>Indiquez la date de remise des clés.</p>'; return; }
      var n = edl.value === '1' ? 1 : 2, lim = addMonths(d, n), r = parse(rest.value), fin = r || today(), L = num(loyer), D = num(depot), R = edl.value === '2' ? Math.min(num(ret), D) : 0;
      var h = '<p class="calc-big">Le propriétaire devait rendre le dépôt au plus tard le <b>' + fmt(lim, true) + '</b></p>';
      h += '<p>Délai ' + (n === 1 ? 'd\'un mois (état des lieux conforme)' : 'de deux mois (état des lieux avec des différences)') + ' à partir de la remise des clés, le ' + fmt(d) + '.</p>';
      if (fin <= lim) { h += r ? '<p>Le dépôt a été rendu dans le délai : pas de pénalité.</p>' : '<p>Le délai n\'est pas encore dépassé. S\'il n\'a rien rendu à cette date, une pénalité commence à courir.</p>'; }
      else {
        var p = 0; while (addMonths(lim, p) < fin) p++;
        var pen = L * 0.1 * p;
        h += '<p class="calc-alerte">Retard : <b>' + p + ' mois commencé' + (p > 1 ? 's' : '') + '</b>' + (r ? '' : ' à ce jour') + '.</p>';
        if (L > 0) {
          h += '<p>Pénalité : 10 % de ' + euros(L) + ' × ' + p + ' = <b>' + euros(pen) + '</b>.</p>';
          if (D > 0) h += '<p class="calc-big">' + (r ? 'Total qui était dû' : 'Total à réclamer aujourd\'hui') + ' : <b>' + euros(D - R + pen) + '</b>' + (R ? ' (dépôt de ' + euros(D) + ', moins ' + euros(R) + ' de retenues, plus la pénalité)' : ' (dépôt de ' + euros(D) + ' plus la pénalité)') + '</p>';
          if (!r) h += '<p>La pénalité augmente de ' + euros(L * 0.1) + ' le ' + fmt(addDays(addMonths(lim, p), 1)) + ', puis chaque mois.</p>';
        } else h += '<p>Indiquez le loyer hors charges pour calculer la pénalité.</p>';
      }
      h += '<p class="calc-note">Article 22 de la loi du 6 juillet 1989 : la pénalité est de 10 % du loyer mensuel hors charges par mois de retard commencé. Elle n\'est pas due si le retard vient de ce que vous n\'avez pas donné votre nouvelle adresse. Dans un immeuble en copropriété, le propriétaire peut garder au plus 20 % du dépôt jusqu\'à l\'arrêté annuel des comptes. Règle valable pour les baux signés ou renouvelés depuis le 27 mars 2014.</p>';
      h += '<a class="go" href="../../modeles/restitution-depot-de-garantie/">Réclamer mon dépôt de garantie par lettre</a>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('depot:fait'); }
    }
    [cles, edl, loyer, depot, ret, rest].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-calc]'), function (r) { var f = C[r.getAttribute('data-calc')]; if (f) { f(r); hit(r.getAttribute('data-calc') + ':vue'); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.PDFDemCalc = { addMonths: addMonths, ferie: ferie, paques: paques, iso: iso };
})();
