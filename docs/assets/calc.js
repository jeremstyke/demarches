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


  /* ---------- Nombre de jours entre deux dates ---------- */
  function diffYMD(a, b) { // a <= b ; mois comptés de date à date
    var mo = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (addMonths(a, mo) > b) mo -= 1;
    var d = Math.round((b - addMonths(a, mo)) / 864e5);
    return [Math.floor(mo / 12), mo % 12, d];
  }
  function plur(n, s, p) { return n + ' ' + (n > 1 ? (p || s + 's') : s); }
  function ymdTxt(t) { var r = []; if (t[0]) r.push(plur(t[0], 'an')); if (t[1]) r.push(t[1] + ' mois'); if (t[2] || !r.length) r.push(plur(t[2], 'jour')); return r.join(', ').replace(/, ([^,]*)$/, ' et $1'); }
  function nb(n) { return n.toLocaleString('fr-FR'); }
  C.jours = function (root) {
    var a = dateInput('c_a', iso(today())), b = dateInput('c_b', iso(addDays(today(), 30)));
    var incl = el('input', { type: 'checkbox', id: 'c_incl' });
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Date de début', a));
    g.appendChild(field('Date de fin', b));
    var w = el('label', { class: 'ff calc-check' }); w.appendChild(incl); w.appendChild(el('span', null, 'Compter aussi le dernier jour (de date à date incluses)'));
    g.appendChild(w);
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function go() {
      var d1 = parse(a.value), d2 = parse(b.value);
      if (!d1 || !d2) { out.innerHTML = '<p>Indiquez les deux dates.</p>'; return; }
      var inv = d2 < d1, x = inv ? d2 : d1, y = inv ? d1 : d2;
      var n = Math.round((y - x) / 864e5) + (incl.checked ? 1 : 0);
      var ouvres = 0, ouvrables = 0, we = 0, fer = 0, last = incl.checked ? y : addDays(y, -1);
      for (var c = new Date(x.getTime()); c <= last; c = addDays(c, 1)) {
        var j = c.getDay(), f = ferie(c);
        if (j === 0 || j === 6) we++;
        if (f) fer++;
        if (j !== 0 && !f) ouvrables++;
        if (j !== 0 && j !== 6 && !f) ouvres++;
      }
      var h = '<p class="calc-big"><b>' + plur(n, 'jour') + '</b>' + (inv ? ' (la date de fin est avant la date de début)' : '') + '</p>';
      h += '<p>Du ' + fmt(x, true) + ' au ' + fmt(y, true) + ' : ' + ymdTxt(diffYMD(x, y)) + ', soit ' + nb(Math.floor(n / 7)) + ' semaine' + (Math.floor(n / 7) > 1 ? 's' : '') + (n % 7 ? ' et ' + plur(n % 7, 'jour') : '') + '.</p>';
      h += '<table class="calc-tab"><tbody><tr><td>Jours ouvrés (du lundi au vendredi, hors fériés)</td><td><b>' + nb(ouvres) + '</b></td></tr><tr><td>Jours ouvrables (du lundi au samedi, hors fériés)</td><td><b>' + nb(ouvrables) + '</b></td></tr><tr><td>Jours de week-end</td><td>' + nb(we) + '</td></tr><tr><td>Jours fériés</td><td>' + nb(fer) + '</td></tr><tr><td>Heures</td><td>' + nb(n * 24) + '</td></tr></tbody></table>';
      h += '<p class="calc-note">' + (incl.checked ? 'Le premier et le dernier jour sont comptés.' : 'Le premier jour est compté, pas le dernier : c\'est le calcul habituel d\'une durée (du 1er au 2 = 1 jour).') + ' Jours fériés de France métropolitaine (hors Alsace-Moselle).</p>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('jours:fait'); }
    }
    [a, b, incl].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  /* ---------- Calcul de l'âge ---------- */
  C.age = function (root) {
    var nais = dateInput('c_nais', ''), ref = dateInput('c_ref', iso(today()));
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Date de naissance', nais));
    g.appendChild(field('Âge à la date du', ref, 'Aujourd\'hui par défaut. Changez-la pour connaître un âge à une date précise.'));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function go() {
      var d = parse(nais.value), r = parse(ref.value);
      if (!d || !r) { out.innerHTML = '<p>Indiquez la date de naissance.</p>'; return; }
      if (r < d) { out.innerHTML = '<p>La date choisie est avant la naissance.</p>'; return; }
      var t = diffYMD(d, r), n = Math.round((r - d) / 864e5);
      var h = '<p class="calc-big"><b>' + plur(t[0], 'an') + '</b></p>';
      h += '<p>Exactement ' + ymdTxt(t) + ' le ' + fmt(r) + ', soit ' + nb(n) + ' jours, ' + nb(Math.floor(n / 7)) + ' semaines ou ' + nb(t[0] * 12 + t[1]) + ' mois.</p>';
      var an = new Date(r.getFullYear(), d.getMonth(), Math.min(d.getDate(), new Date(r.getFullYear(), d.getMonth() + 1, 0).getDate()), 12);
      if (an < r) an = new Date(r.getFullYear() + 1, d.getMonth(), Math.min(d.getDate(), new Date(r.getFullYear() + 1, d.getMonth() + 1, 0).getDate()), 12);
      var k = Math.round((an - r) / 864e5);
      h += '<p>' + (k === 0 ? '<b>Joyeux anniversaire !</b> ' : 'Prochain anniversaire (' + (an.getFullYear() - d.getFullYear()) + ' ans) : le ' + fmt(an, true) + ', dans ' + plur(k, 'jour') + '. ') + 'Jour de naissance : ' + JOURS[d.getDay()] + '.</p>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('age:fait'); }
    }
    [nais, ref].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  /* ---------- Indemnité de rupture conventionnelle (minimum légal) ---------- */
  C.rupture = function (root) {
    var deb = dateInput('c_deb', ''), fin = dateInput('c_fin', iso(addMonths(today(), 1)));
    var s12 = numInput('c_s12', 'Exemple : 2200'), s3 = numInput('c_s3', 'Facultatif');
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Date d\'entrée dans l\'entreprise', deb));
    g.appendChild(field('Date de fin du contrat prévue', fin, 'La date de rupture fixée dans la convention.'));
    g.appendChild(field('Salaire brut mensuel moyen des 12 derniers mois', s12, 'Primes comprises. Si vous avez moins d\'un an d\'ancienneté : la moyenne de tous vos mois.'));
    g.appendChild(field('Salaire brut mensuel moyen des 3 derniers mois (facultatif)', s3, 'Une prime annuelle versée pendant ces 3 mois ne compte que pour 3/12 de son montant.'));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function num(i) { var v = parseFloat(String(i.value).replace(',', '.').replace(/\s/g, '')); return v > 0 ? v : 0; }
    function go() {
      var d1 = parse(deb.value), d2 = parse(fin.value), a = num(s12), b = num(s3);
      if (!d1 || !d2) { out.innerHTML = '<p>Indiquez votre date d\'entrée et la date de fin du contrat.</p>'; return; }
      if (d2 <= d1) { out.innerHTML = '<p>La date de fin doit être après la date d\'entrée.</p>'; return; }
      if (!a && !b) { out.innerHTML = '<p>Indiquez votre salaire brut mensuel moyen.</p>'; return; }
      var t = diffYMD(d1, d2), mois = t[0] * 12 + t[1], Y = mois / 12, S = Math.max(a, b);
      var ind = Y <= 10 ? S * Y / 4 : S * 10 / 4 + S * (Y - 10) / 3;
      var h = '<p class="calc-big">Minimum légal : <b>' + euros(ind) + '</b> brut</p>';
      h += '<p>Ancienneté retenue : ' + (t[0] ? plur(t[0], 'an') : '') + (t[0] && t[1] ? ' et ' : '') + (t[1] ? t[1] + ' mois' : '') + (mois ? '' : 'moins d\'un mois') + ' (les mois commencés ne comptent pas). Salaire de référence : ' + euros(S) + (b > a ? ' (moyenne des 3 derniers mois, plus favorable)' : (b ? ' (moyenne des 12 derniers mois, plus favorable)' : '')) + '.</p>';
      h += '<p>Calcul : ' + (Y <= 10 ? '1/4 × ' + euros(S) + ' × ' + (Math.round(Y * 100) / 100).toLocaleString('fr-FR') + ' an' + (Y > 1 ? 's' : '') : '(1/4 × ' + euros(S) + ' × 10 ans) + (1/3 × ' + euros(S) + ' × ' + (Math.round((Y - 10) * 100) / 100).toLocaleString('fr-FR') + ' an' + (Y - 10 > 1 ? 's' : '') + ')') + '.</p>';
      h += '<p class="calc-note">C\'est le plancher fixé par le code du travail (articles R1234-1 à R1234-4) : l\'indemnité de rupture conventionnelle ne peut pas être inférieure à l\'indemnité légale de licenciement. Votre convention collective peut prévoir plus : c\'est alors elle qui s\'applique. Le montant se négocie librement au-dessus de ce minimum. Ce calcul ne remplace pas le simulateur officiel du Code du travail numérique, qui tient compte de votre convention collective.</p>';
      out.innerHTML = h;
      if (!vu) { vu = true; hit('rupture:fait'); }
    }
    [deb, fin, s12, s3].forEach(function (x) { x.addEventListener('input', go); x.addEventListener('change', go); });
    go(); vu = false;
  };

  /* ---------- Salaire brut en net (29 nov 2026) ---------- */
  // Taux salariaux 2026 (secteur privé, régime général). PMSS 2026 : 4 005 €. SMIC au 1er juin 2026 : 1 867,02 € brut par mois.
  // Contrôle : 1 823,03 € brut (SMIC de janvier 2026, non-cadre) donne 1 443,11 € net, comme le chiffre officiel.
  var PMSS = 4005, SMICM = 1867.02;
  function cotis(B, st) {
    var a = function (x) { return 0.9825 * Math.min(x, 4 * PMSS) + Math.max(0, x - 4 * PMSS); };
    if (st === 'fp') { var c = 0.111 * B, s = 0.097 * 0.9825 * B; return { cot: c + s, nd: 0.029 * 0.9825 * B }; }
    if (st === 'app') {
      var X = Math.max(0, B - 0.5 * SMICM), T1x = Math.min(X, PMSS);
      return { cot: 0.069 * T1x + 0.004 * X + 0.0401 * T1x + 0.097 * 0.9825 * X, nd: 0.029 * 0.9825 * X };
    }
    var T1 = Math.min(B, PMSS), T2 = Math.max(0, Math.min(B, 8 * PMSS) - PMSS), as = a(B);
    var cot = 0.069 * T1 + 0.004 * B + 0.0401 * T1 + 0.0972 * T2 + (B > PMSS ? 0.0014 * Math.min(B, 8 * PMSS) : 0) + (st === 'cadre' ? 0.00024 * Math.min(B, 4 * PMSS) : 0) + 0.097 * as;
    return { cot: cot, nd: 0.029 * as };
  }
  function netDe(B, st) { return B - cotis(B, st).cot; }
  function brutDe(N, st) { var lo = N, hi = N * 2 + 100; for (var i = 0; i < 60; i++) { var m = (lo + hi) / 2; if (netDe(m, st) < N) lo = m; else hi = m; } return (lo + hi) / 2; }
  C.salaire = function (root) {
    var mt = numInput('c_mt', 'Exemple : 2000');
    var sens = select('c_sens', [['bn', 'Brut vers net'], ['nb', 'Net vers brut']]);
    var per = select('c_per', [['m', 'Par mois'], ['a', 'Par an'], ['h', 'De l\'heure']]);
    var st = select('c_st', [['nc', 'Salarié non-cadre (privé)'], ['cadre', 'Salarié cadre (privé)'], ['fp', 'Fonctionnaire titulaire'], ['app', 'Apprenti (contrat depuis mars 2025)']]);
    var hs = numInput('c_hs', '35'); hs.value = '35'; hs.step = '0.5';
    var pas = numInput('c_pas', 'Facultatif, exemple : 3,5'); pas.step = '0.1';
    var g = el('div', { class: 'fgrid' });
    g.appendChild(field('Montant', mt)); g.appendChild(field('Sens du calcul', sens)); g.appendChild(field('Période', per));
    g.appendChild(field('Statut', st)); g.appendChild(field('Heures par semaine', hs, '35 heures pour un temps plein.'));
    g.appendChild(field('Taux de prélèvement à la source en % (facultatif)', pas, 'Il figure sur votre fiche de paie ou dans votre espace impots.gouv.fr.'));
    var out = el('div', { class: 'calc-res', 'aria-live': 'polite' });
    root.innerHTML = ''; root.appendChild(g); root.appendChild(out);
    var vu = true;
    function num(i) { var v = parseFloat(String(i.value).replace(',', '.').replace(/\s/g, '')); return v > 0 ? v : 0; }
    function go() {
      var x = num(mt), h = num(hs) || 35, t = Math.min(num(pas), 60), s = st.value, hm = h * 52 / 12;
      if (!x) { out.innerHTML = '<p>Indiquez un montant.</p>'; return; }
      var k = per.value === 'a' ? 1 / 12 : per.value === 'h' ? hm : 1, v = x * k;
      var B = sens.value === 'bn' ? v : brutDe(v, s), c = cotis(B, s), N = B - c.cot;
      var imp = N + c.nd; if (s === 'app') imp = Math.max(0, imp - SMICM);
      var P = t ? imp * t / 100 : 0, V = N - P;
      var big = sens.value === 'bn' ? 'Net avant impôt : <b>' + euros(N) + '</b> par mois' : 'Brut : <b>' + euros(B) + '</b> par mois';
      var h2 = '<p class="calc-big">' + big + '</p>';
      h2 += '<table class="calc-tab"><tbody><tr><td></td><td><b>Par mois</b></td><td><b>Par an</b></td></tr>';
      function row(l, m) { return '<tr><td>' + l + '</td><td style="white-space:nowrap">' + euros(m) + '</td><td style="white-space:nowrap">' + euros(m * 12) + '</td></tr>'; }
      h2 += row('Salaire brut', B) + row('Cotisations salariales', c.cot) + row('<b>Net avant impôt</b>', N);
      if (t) h2 += row('Prélèvement à la source (' + String(t).replace('.', ',') + ' %)', P) + row('<b>Net versé</b>', V);
      h2 += '</tbody></table>';
      h2 += '<p>De l\'heure : ' + euros(B / hm) + ' brut, ' + euros(N / hm) + ' net avant impôt' + (t ? ', ' + euros(V / hm) + ' net versé' : '') + ' (' + (Math.round(hm * 100) / 100).toLocaleString('fr-FR') + ' heures par mois).</p>';
      h2 += '<p>Les cotisations représentent ' + (B ? (Math.round(c.cot / B * 1000) / 10).toLocaleString('fr-FR') : 0) + ' % du brut. Net imposable estimé : ' + euros(N + c.nd) + ' par mois.</p>';
      if (s === 'app') h2 += '<p class="calc-note">Apprenti : pas de cotisations sur la part du salaire jusqu\'à 50 % du SMIC (' + euros(SMICM / 2) + ' brut par mois), et le salaire est exonéré d\'impôt sur le revenu jusqu\'au montant du SMIC. Pour un contrat signé avant le 1er mars 2025, l\'exonération va jusqu\'à 79 % du SMIC : le net est plus élevé.</p>';
      if (s === 'fp') h2 += '<p class="calc-note">Fonctionnaire : calcul sur le traitement indiciaire, primes non comprises (les primes supportent la RAFP, 5 %, à la place de la retenue pour pension).</p>';
      h2 += '<p class="calc-note">Estimation avec les taux légaux 2026 du régime général. La mutuelle, la prévoyance et certaines cotisations propres à votre convention collective ne sont pas comptées : votre fiche de paie peut afficher quelques euros de moins. Pour un calcul officiel, utilisez le simulateur de l\'Urssaf.</p>';
      out.innerHTML = h2;
      if (!vu) { vu = true; hit('salaire:fait'); }
    }
    [mt, sens, per, st, hs, pas].forEach(function (i) { i.addEventListener('input', go); i.addEventListener('change', go); });
    go(); vu = false;
  };

  function boot() { Array.prototype.forEach.call(document.querySelectorAll('[data-calc]'), function (r) { var f = C[r.getAttribute('data-calc')]; if (f) { f(r); hit(r.getAttribute('data-calc') + ':vue'); } }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.PDFDemCalc = { addMonths: addMonths, ferie: ferie, paques: paques, iso: iso, diffYMD: diffYMD };
})();
