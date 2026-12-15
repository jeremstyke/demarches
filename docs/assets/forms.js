/* PDF Démarches France - modèles de documents à remplir. Tout est généré sur l'appareil, rien n'est envoyé. */
(function () {
  'use strict';
  var ASSETS = (document.currentScript && document.currentScript.src || '').replace(/forms\.js(\?.*)?$/, '');
  var HOME = ASSETS.replace(/assets\/$/, '');
  function load(src) { return new Promise(function (res, rej) { if (window.PDFLib) return res(); var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
  function el(t, a, h) { var e = document.createElement(t); if (a) Object.keys(a).forEach(function (k) { e.setAttribute(k, a[k]); }); if (h != null) e.innerHTML = h; return e; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function today() { var d = new Date(), t = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); return d.getDate() === 1 ? t.replace(/^1 /, '1er ') : t; }
  function fdate(s) { if (!s) return ''; var p = s.split('-'); if (p.length !== 3) return s; var d = new Date(+p[0], +p[1] - 1, +p[2]), t = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); return d.getDate() === 1 ? t.replace(/^1 /, '1er ') : t; }
  function v(o, k, ph) { var x = (o[k] || '').trim(); return x || ph || '[' + k + ']'; }
  var PENAL = "Je suis informé(e) qu'une fausse déclaration m'expose aux sanctions prévues par l'article 441-7 du Code pénal (un an d'emprisonnement et 15 000 euros d'amende).";

  /* ---------- les modèles ---------- */
  var F = {
    hebergement: {
      name: 'attestation-hebergement',
      fields: [
        ['h_civ', 'Hébergeant : civilité', 'select', ['Madame', 'Monsieur']], ['h_nom', 'Hébergeant : prénom et nom', 'text'], ['h_naiss', 'Hébergeant : date de naissance', 'date'], ['h_lieu', 'Hébergeant : lieu de naissance', 'text'],
        ['adresse', 'Adresse du logement', 'textarea'],
        ['p_civ', 'Personne hébergée : civilité', 'select', ['Madame', 'Monsieur']], ['p_nom', 'Personne hébergée : prénom et nom', 'text'], ['p_naiss', 'Personne hébergée : date de naissance', 'date'], ['p_lieu', 'Personne hébergée : lieu de naissance', 'text'],
        ['depuis', "Hébergée depuis le", 'date'], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          title: "ATTESTATION D'HÉBERGEMENT",
          body: [
            'Je soussigné(e) ' + v(o, 'h_civ') + ' ' + v(o, 'h_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.h_naiss) || '[date]') + ' à ' + v(o, 'h_lieu', '[lieu]') + ', demeurant ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + ',',
            'atteste sur l\'honneur héberger à mon domicile, à titre gratuit, ' + v(o, 'p_civ') + ' ' + v(o, 'p_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.p_naiss) || '[date]') + ' à ' + v(o, 'p_lieu', '[lieu]') + ', depuis le ' + (fdate(o.depuis) || '[date]') + '.',
            PENAL,
            'Fait pour servir et valoir ce que de droit.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièces jointes : copie de la pièce d\'identité de l\'hébergeant et justificatif de domicile de l\'hébergeant (selon l\'organisme).'
        };
      }
    },
    honneur: {
      name: 'attestation-sur-l-honneur',
      fields: [
        ['civ', 'Civilité', 'select', ['Madame', 'Monsieur']], ['nom', 'Prénom et nom', 'text'], ['naiss', 'Date de naissance', 'date'], ['lieu', 'Lieu de naissance', 'text'],
        ['adresse', 'Adresse', 'textarea'], ['objet', 'Ce que vous attestez (une phrase par ligne)', 'textarea', null, "Exemple : ne percevoir aucune pension alimentaire\nou : vivre seul(e) avec mes deux enfants"], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        var items = (o.objet || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        return {
          title: "ATTESTATION SUR L'HONNEUR",
          body: ['Je soussigné(e) ' + v(o, 'civ') + ' ' + v(o, 'nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.naiss) || '[date]') + ' à ' + v(o, 'lieu', '[lieu]') + ', demeurant ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + ', atteste sur l\'honneur :']
            .concat(items.length ? items.map(function (s) { return '- ' + s; }) : ['- [ce que vous attestez]'])
            .concat([PENAL, 'Fait pour servir et valoir ce que de droit.']),
          place: v(o, 'ville', '[ville]')
        };
      }
    },
    procuration: {
      name: 'procuration',
      fields: [
        ['m_civ', 'Vous (mandant) : civilité', 'select', ['Madame', 'Monsieur']], ['m_nom', 'Vous : prénom et nom', 'text'], ['m_naiss', 'Vous : date de naissance', 'date'], ['m_adresse', 'Vous : adresse', 'textarea'], ['m_piece', 'Vous : pièce d\'identité (type et numéro)', 'text', null, 'Carte d\'identité n° ...'],
        ['d_civ', 'La personne désignée (mandataire) : civilité', 'select', ['Madame', 'Monsieur']], ['d_nom', 'Mandataire : prénom et nom', 'text'], ['d_naiss', 'Mandataire : date de naissance', 'date'], ['d_adresse', 'Mandataire : adresse', 'textarea'],
        ['acte', 'Ce que le mandataire pourra faire (le plus précis possible)', 'textarea', null, 'Exemple : retirer en mon nom le colis n° 6A123456789 au bureau de poste de ...'],
        ['duree', 'Validité', 'select', ['pour cette seule démarche', "jusqu'au [date à compléter]"]], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          title: 'PROCURATION',
          body: [
            'Je soussigné(e) ' + v(o, 'm_civ') + ' ' + v(o, 'm_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.m_naiss) || '[date]') + ', demeurant ' + v(o, 'm_adresse', '[adresse]').replace(/\n/g, ', ') + ', titulaire de la pièce d\'identité suivante : ' + v(o, 'm_piece', '[type et numéro]') + ',',
            'donne procuration à ' + v(o, 'd_civ') + ' ' + v(o, 'd_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.d_naiss) || '[date]') + ', demeurant ' + v(o, 'd_adresse', '[adresse]').replace(/\n/g, ', ') + ',',
            'pour : ' + v(o, 'acte', '[démarche précise]'),
            'Cette procuration est valable ' + v(o, 'duree') + '. Le mandataire présentera sa propre pièce d\'identité ainsi qu\'une copie de la mienne.'
          ],
          place: v(o, 'ville', '[ville]'),
          sig2: 'Signature du mandataire'
        };
      }
    },
    recourscaf: {
      name: 'recours-caf', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['num', 'Numéro d\'allocataire', 'text'],
        ['caf', 'Adresse de votre Caf (commission de recours amiable)', 'textarea', null, 'Commission de recours amiable\nCaf de ...\nAdresse'],
        ['date_dec', 'Date de la décision contestée', 'date'], ['presta', 'Prestation concernée', 'text', null, 'APL, prime d\'activité, allocations familiales...'],
        ['motif', 'Pourquoi vous contestez (expliquez simplement)', 'textarea', null, 'Exemple : la Caf a retenu des revenus de 2025 qui ne correspondent pas à ma situation : j\'ai perdu mon emploi en mars...'],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['N° allocataire : ' + v(o, 'num', '[numéro]')]),
          to: v(o, 'caf', 'Commission de recours amiable\nCaf de [département]').split('\n'),
          object: 'Objet : recours amiable contre la décision du ' + (fdate(o.date_dec) || '[date]') + ' (' + v(o, 'presta', '[prestation]') + ')',
          body: [
            'Madame, Monsieur les membres de la commission de recours amiable,',
            'Par la présente, je conteste la décision qui m\'a été notifiée le ' + (fdate(o.date_dec) || '[date]') + ' concernant ' + v(o, 'presta', '[prestation]') + ', et je forme un recours amiable devant votre commission, dans le délai de deux mois prévu.',
            v(o, 'motif', '[vos raisons]'),
            'Je vous demande donc de bien vouloir réexaminer mon dossier et revenir sur cette décision. Vous trouverez ci-joint une copie de la décision contestée ainsi que les justificatifs utiles.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièces jointes : copie de la décision contestée, justificatifs.'
        };
      }
    },
    resiliation: {
      name: 'lettre-resiliation', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'],
        ['dest', 'Entreprise et adresse du service clients', 'textarea', null, 'Nom de l\'entreprise\nService résiliation\nAdresse'],
        ['contrat', 'Contrat ou abonnement concerné', 'text', null, 'Abonnement internet, salle de sport, assurance habitation...'],
        ['ref', 'Numéro de contrat ou de client', 'text'],
        ['motif', 'Motif ou base légale (facultatif)', 'textarea', null, 'Exemple : à l\'échéance annuelle de mon contrat, ou suite à mon déménagement'],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')),
          to: v(o, 'dest', '[entreprise]\n[adresse]').split('\n'),
          object: 'Objet : résiliation de mon contrat ' + v(o, 'contrat', '[contrat]') + ' (référence ' + v(o, 'ref', '[numéro]') + ')',
          body: [
            'Madame, Monsieur,',
            'Par la présente, je vous informe de ma décision de résilier le contrat ' + v(o, 'contrat', '[contrat]') + ' référencé ' + v(o, 'ref', '[numéro]') + '.' + ((o.motif || '').trim() ? ' ' + o.motif.trim() : ''),
            'Je vous remercie de bien vouloir prendre en compte cette résiliation dans les délais prévus par le contrat et la loi, de cesser tout prélèvement à compter de sa date d\'effet, et de m\'adresser une confirmation écrite de la résiliation ainsi que de sa date d\'effet.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]')
        };
      }
    },
    congelogement: {
      name: 'preavis-depart-logement', letter: true,
      fields: [
        ['nom', 'Prénom et nom du ou des locataires', 'text'], ['adresse', 'Adresse du logement loué', 'textarea'],
        ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['preavis', 'Durée du préavis', 'select', ['3 mois (logement vide)', '1 mois (logement meublé)', '1 mois (logement vide en zone tendue)', '1 mois (logement vide, motif de préavis réduit)']],
        ['motif', 'Motif du préavis réduit, si c\'est votre cas', 'textarea', null, 'Exemple : obtention d\'un premier emploi, mutation professionnelle, perte d\'emploi, état de santé, bénéficiaire du RSA ou de l\'AAH, attribution d\'un logement social'],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        var p = v(o, 'preavis'), court = /^1 mois/.test(p), d = (o.motif || '').trim();
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')),
          to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : congé du logement situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', '),
          body: [
            'Madame, Monsieur,',
            'Par la présente, je vous donne congé du logement que je loue à l\'adresse ci-dessus.',
            'Mon préavis est de ' + p.replace(/ \(.*/, '') + ' à compter de la réception de cette lettre.' + (court && d ? ' Je bénéficie d\'un préavis réduit pour le motif suivant : ' + d + '. Vous trouverez le justificatif ci-joint.' : ''),
            'Je vous propose de convenir ensemble de la date de l\'état des lieux de sortie et de la remise des clés. Je vous remercie de me restituer le dépôt de garantie dans les délais prévus par la loi, à l\'adresse que je vous communiquerai.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: court && d ? 'Pièce jointe : justificatif du motif de préavis réduit.' : ''
        };
      }
    },
    depotgarantie: {
      name: 'restitution-depot-de-garantie', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre nouvelle adresse', 'textarea'],
        ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['logement', 'Adresse du logement quitté', 'textarea'],
        ['remise', 'Date de remise des clés', 'date'], ['montant', 'Montant du dépôt de garantie (euros)', 'text', null, '850'],
        ['edl', 'État des lieux de sortie', 'select', ['conforme à l\'état des lieux d\'entrée', 'avec des différences par rapport à l\'entrée']],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        var conf = /^conforme/.test(v(o, 'edl'));
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')),
          to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : demande de restitution du dépôt de garantie',
          body: [
            'Madame, Monsieur,',
            'J\'ai quitté le logement situé ' + v(o, 'logement', '[adresse du logement]').replace(/\n/g, ', ') + ' et vous en ai remis les clés le ' + (fdate(o.remise) || '[date]') + '. L\'état des lieux de sortie est ' + v(o, 'edl') + '.',
            'Conformément à l\'article 22 de la loi du 6 juillet 1989, le dépôt de garantie de ' + v(o, 'montant', '[montant]') + ' euros doit m\'être restitué dans un délai ' + (conf ? 'd\'un mois' : 'de deux mois, déduction faite des sommes dûment justifiées') + ' à compter de la remise des clés. À défaut, la somme due est majorée de 10 % du loyer mensuel hors charges pour chaque mois de retard commencé.',
            'Je vous remercie de bien vouloir procéder à ce remboursement par virement ou par chèque à l\'adresse indiquée ci-dessus.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]')
        };
      }
    },
    changementadresse: {
      name: 'changement-adresse', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['ref', 'Votre numéro (client, allocataire, sécurité sociale...)', 'text'],
        ['dest', 'Organisme ou entreprise : nom et adresse', 'textarea'],
        ['ancienne', 'Ancienne adresse', 'textarea'], ['nouvelle', 'Nouvelle adresse', 'textarea'],
        ['date', 'Date du déménagement', 'date'], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'nouvelle', '[nouvelle adresse]').split('\n')).concat(['Référence : ' + v(o, 'ref', '[numéro]')]),
          to: v(o, 'dest', '[organisme]\n[adresse]').split('\n'),
          object: 'Objet : changement d\'adresse',
          body: [
            'Madame, Monsieur,',
            'Je vous informe de mon changement d\'adresse à compter du ' + (fdate(o.date) || '[date]') + '.',
            'Ancienne adresse : ' + v(o, 'ancienne', '[ancienne adresse]').replace(/\n/g, ', ') + '.',
            'Nouvelle adresse : ' + v(o, 'nouvelle', '[nouvelle adresse]').replace(/\n/g, ', ') + '.',
            'Je vous remercie de mettre à jour mon dossier et d\'adresser désormais tous vos courriers à ma nouvelle adresse.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièce jointe : justificatif de domicile à la nouvelle adresse, si l\'organisme le demande.'
        };
      }
    },
    remisedettecaf: {
      name: 'remise-de-dette-caf', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['num', 'Numéro d\'allocataire', 'text'],
        ['caf', 'Adresse de votre Caf', 'textarea', null, 'Monsieur le Directeur\nCaf de ...\nAdresse'],
        ['montant', 'Montant réclamé (euros)', 'text'], ['date_not', 'Date de la notification de l\'indu', 'date'],
        ['situation', 'Votre situation (ressources, charges, difficultés)', 'textarea', null, 'Exemple : je vis seule avec deux enfants, mes ressources sont de 1 150 euros par mois et mon loyer de 620 euros...'],
        ['demande', 'Ce que vous demandez', 'select', ['une remise totale de la dette', 'une remise partielle de la dette', 'un échéancier de remboursement adapté']],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['N° allocataire : ' + v(o, 'num', '[numéro]')]),
          to: v(o, 'caf', 'Monsieur le Directeur\nCaf de [département]').split('\n'),
          object: 'Objet : demande de remise de dette (indu de ' + v(o, 'montant', '[montant]') + ' euros notifié le ' + (fdate(o.date_not) || '[date]') + ')',
          body: [
            'Madame, Monsieur le Directeur,',
            'Par courrier du ' + (fdate(o.date_not) || '[date]') + ', vous m\'avez notifié un trop-perçu de ' + v(o, 'montant', '[montant]') + ' euros. Je ne conteste pas ici le calcul de cette somme, mais ma situation ne me permet pas de la rembourser.',
            v(o, 'situation', '[votre situation]'),
            'Je sollicite donc ' + v(o, 'demande') + ', à titre gracieux, compte tenu de ma bonne foi et de la précarité de ma situation. Vous trouverez ci-joint les justificatifs de mes ressources et de mes charges.',
            'Je vous prie d\'agréer, Madame, Monsieur le Directeur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièces jointes : copie de la notification de l\'indu, justificatifs de ressources et de charges.'
        };
      }
    },
    miseendemeure: {
      name: 'mise-en-demeure-paiement', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'],
        ['debiteur', 'Personne ou entreprise qui vous doit de l\'argent : nom et adresse', 'textarea'],
        ['montant', 'Somme due (euros)', 'text', null, '600'],
        ['cause', 'Origine de la dette', 'textarea', null, 'Exemple : prêt de 600 euros consenti le 12 mai 2026, remboursable au plus tard le 30 septembre 2026'],
        ['echeance', 'Date à laquelle la somme devait être payée', 'date'],
        ['delai', 'Délai laissé pour payer', 'select', ['8 jours', '15 jours', '30 jours']],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')),
          to: v(o, 'debiteur', '[nom]\n[adresse]').split('\n'),
          object: 'Objet : mise en demeure de payer la somme de ' + v(o, 'montant', '[montant]') + ' euros (lettre recommandée avec accusé de réception)',
          body: [
            'Madame, Monsieur,',
            'Vous me restez redevable de la somme de ' + v(o, 'montant', '[montant]') + ' euros au titre de : ' + v(o, 'cause', '[origine de la dette]').replace(/\n/g, ' ').replace(/\.$/, '') + '. Cette somme devait être payée au plus tard le ' + (fdate(o.echeance) || '[date]') + '. À ce jour, malgré mes demandes, elle ne m\'a pas été réglée.',
            'Par la présente, je vous mets en demeure de me payer la somme de ' + v(o, 'montant', '[montant]') + ' euros dans un délai de ' + v(o, 'delai') + ' à compter de la réception de cette lettre.',
            'Ce courrier vaut mise en demeure au sens de l\'article 1344 du Code civil. Il fait courir les intérêts au taux légal sur la somme due, conformément à l\'article 1231-6 du Code civil.',
            'À défaut de paiement dans ce délai, je me réserve la possibilité de saisir un conciliateur de justice puis, si nécessaire, le tribunal compétent afin d\'obtenir le paiement de cette somme.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièces jointes : copie des documents prouvant la dette (reconnaissance de dette, facture, échanges écrits, relevé de virement).'
        };
      }
    },
    demission: {
      name: 'lettre-de-demission', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'],
        ['employeur', 'Employeur : nom de l\'entreprise et adresse', 'textarea'],
        ['poste', 'Votre poste', 'text'], ['preavis', 'Préavis', 'select', ['j\'effectuerai mon préavis', 'je vous demande de me dispenser de tout ou partie de mon préavis']],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        var disp = /dispenser/.test(v(o, 'preavis'));
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')),
          to: v(o, 'employeur', '[entreprise]\n[adresse]').split('\n'),
          object: 'Objet : démission',
          body: [
            'Madame, Monsieur,',
            'Par la présente, je vous informe de ma décision de démissionner du poste de ' + v(o, 'poste', '[poste]') + ' que j\'occupe au sein de votre entreprise.',
            disp ? 'Je vous demande de bien vouloir me dispenser de tout ou partie de mon préavis. Je vous remercie de me faire connaître votre réponse par écrit.' : 'J\'effectuerai le préavis prévu par mon contrat de travail ou la convention collective applicable, à compter de la remise de cette lettre.',
            'À l\'issue de mon contrat, je vous remercie de me remettre mon certificat de travail, l\'attestation destinée à France Travail et mon solde de tout compte.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]')
        };
      }
    },
    delaiimpots: {
      name: 'demande-delai-paiement-impots', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['fiscal', 'Numéro fiscal', 'text'],
        ['sip', 'Votre service des impôts (SIP) : adresse', 'textarea', null, 'Service des impôts des particuliers de ...\nAdresse'],
        ['impot', 'Impôt concerné', 'text', null, 'Impôt sur le revenu 2026, taxe foncière 2026...'],
        ['montant', 'Montant (euros)', 'text'], ['echeances', 'Échéancier proposé', 'text', null, 'Exemple : 6 mensualités de 150 euros à partir du 15 janvier'],
        ['raison', 'Pourquoi vous ne pouvez pas payer en une fois', 'textarea', null, 'Exemple : perte d\'emploi en septembre, baisse importante de mes revenus...'],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['N° fiscal : ' + v(o, 'fiscal', '[numéro]')]),
          to: v(o, 'sip', 'Service des impôts des particuliers\n[adresse]').split('\n'),
          object: 'Objet : demande de délai de paiement (' + v(o, 'impot', '[impôt]') + ', ' + v(o, 'montant', '[montant]') + ' euros)',
          body: [
            'Madame, Monsieur,',
            'Je suis redevable de ' + v(o, 'montant', '[montant]') + ' euros au titre de ' + v(o, 'impot', '[impôt]') + '. Je souhaite régler cette somme, mais je ne suis pas en mesure de le faire en une seule fois.',
            v(o, 'raison', '[votre situation]'),
            'Je sollicite donc un délai de paiement et vous propose l\'échéancier suivant : ' + v(o, 'echeances', '[échéancier]') + '. Vous trouverez ci-joint les justificatifs de ma situation.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièces jointes : avis d\'imposition concerné, justificatifs de ressources et de charges.'
        };
      }
    },
    viecommune: {
      name: 'attestation-vie-commune',
      fields: [
        ['a_civ', 'Personne 1 : civilité', 'select', ['Madame', 'Monsieur']], ['a_nom', 'Personne 1 : prénom et nom', 'text'], ['a_naiss', 'Personne 1 : date de naissance', 'date'], ['a_lieu', 'Personne 1 : lieu de naissance', 'text'],
        ['b_civ', 'Personne 2 : civilité', 'select', ['Monsieur', 'Madame']], ['b_nom', 'Personne 2 : prénom et nom', 'text'], ['b_naiss', 'Personne 2 : date de naissance', 'date'], ['b_lieu', 'Personne 2 : lieu de naissance', 'text'],
        ['adresse', 'Adresse commune', 'textarea'], ['depuis', 'Vie commune depuis le', 'date'], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          title: 'ATTESTATION SUR L\'HONNEUR DE VIE COMMUNE',
          body: [
            'Nous soussignés,',
            v(o, 'a_civ') + ' ' + v(o, 'a_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.a_naiss) || '[date]') + ' à ' + v(o, 'a_lieu', '[lieu]') + ',',
            v(o, 'b_civ') + ' ' + v(o, 'b_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.b_naiss) || '[date]') + ' à ' + v(o, 'b_lieu', '[lieu]') + ',',
            'attestons sur l\'honneur vivre en union libre (concubinage) de manière stable et continue depuis le ' + (fdate(o.depuis) || '[date]') + ', à l\'adresse suivante : ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + '.',
            'Nous sommes informés qu\'une fausse déclaration nous expose aux sanctions prévues par l\'article 441-7 du Code pénal (un an d\'emprisonnement et 15 000 euros d\'amende).',
            'Fait pour servir et valoir ce que de droit.'
          ],
          place: v(o, 'ville', '[ville]'),
          sig2: 'Signature de la personne 2',
          annex: 'Pièces jointes : copie des pièces d\'identité des deux personnes et un justificatif de domicile commun (selon l\'organisme).'
        };
      }
    },
    relance: {
      name: 'relance-dossier-administration', letter: true,
      fields: [
        ['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['ref', 'Numéro de dossier ou d\'usager', 'text'],
        ['dest', 'Administration : service et adresse', 'textarea'],
        ['demande', 'Votre demande', 'text', null, 'Demande d\'aide au logement, demande de carte grise, dossier MDPH...'],
        ['date_dep', 'Date du dépôt', 'date'], ['urgence', 'Pourquoi c\'est urgent (facultatif)', 'textarea', null, 'Exemple : je n\'ai plus de ressources depuis deux mois'],
        ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        var u = (o.urgence || '').trim();
        return {
          from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['Dossier : ' + v(o, 'ref', '[numéro]')]),
          to: v(o, 'dest', '[service]\n[adresse]').split('\n'),
          object: 'Objet : relance concernant ma ' + v(o, 'demande', '[demande]').replace(/^./, function (c) { return c.toLowerCase(); }) + ' (dossier ' + v(o, 'ref', '[numéro]') + ')',
          body: [
            'Madame, Monsieur,',
            'Le ' + (fdate(o.date_dep) || '[date]') + ', j\'ai déposé auprès de vos services une ' + v(o, 'demande', '[demande]').replace(/^./, function (c) { return c.toLowerCase(); }) + ', enregistrée sous la référence ' + v(o, 'ref', '[numéro]') + '. À ce jour, je n\'ai reçu aucune réponse.',
            u ? 'Ma situation rend cette réponse urgente : ' + u : 'Je me permets donc de vous relancer.',
            'Je vous remercie de bien vouloir m\'indiquer où en est l\'instruction de mon dossier, s\'il manque une pièce, et dans quel délai une décision peut être attendue.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièce jointe : copie de l\'accusé de réception ou de la preuve de dépôt, si vous l\'avez.'
        };
      }
    },
    autorisationparentale: {
      name: 'autorisation-parentale',
      fields: [
        ['p_civ', 'Parent : civilité', 'select', ['Madame', 'Monsieur']], ['p_nom', 'Parent : prénom et nom', 'text'], ['p_adresse', 'Parent : adresse', 'textarea'], ['p_tel', 'Parent : téléphone', 'tel'],
        ['e_nom', 'Enfant : prénom et nom', 'text'], ['e_naiss', 'Enfant : date de naissance', 'date'],
        ['objet', 'Ce que vous autorisez', 'textarea', null, 'Exemple : participer à la sortie scolaire au musée de Lyon le 12 décembre, accompagné de ...'],
        ['du', 'Du', 'date'], ['au', 'Au', 'date'], ['ville', 'Fait à (ville)', 'text']
      ],
      doc: function (o) {
        return {
          title: 'AUTORISATION PARENTALE',
          body: [
            'Je soussigné(e) ' + v(o, 'p_civ') + ' ' + v(o, 'p_nom', '[prénom et nom]') + ', demeurant ' + v(o, 'p_adresse', '[adresse]').replace(/\n/g, ', ') + ', agissant en qualité de titulaire de l\'autorité parentale,',
            'autorise mon enfant ' + v(o, 'e_nom', '[prénom et nom]') + ', né(e) le ' + (fdate(o.e_naiss) || '[date]') + ', à : ' + v(o, 'objet', '[ce que vous autorisez]'),
            'Cette autorisation est valable du ' + (fdate(o.du) || '[date]') + ' au ' + (fdate(o.au) || '[date]') + '.',
            'En cas de besoin, je peux être joint(e) au ' + v(o, 'p_tel', '[téléphone]') + '.'
          ],
          place: v(o, 'ville', '[ville]'),
          annex: 'Pièce jointe : copie de la pièce d\'identité du parent signataire. Pour une sortie du territoire sans parent, utilisez le formulaire officiel AST (Cerfa 15646).'
        };
      }
    },
    recourscpam: {
      name: 'recours-cpam', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['nir', 'Numéro de sécurité sociale', 'text'],
        ['cpam', 'Adresse de votre CPAM (commission de recours amiable)', 'textarea', null, 'Commission de recours amiable\nCPAM de ...\nAdresse'],
        ['date_dec', 'Date de la décision contestée', 'date'], ['objet', 'Décision contestée', 'text', null, 'Refus d\'indemnités journalières, remboursement refusé...'],
        ['motif', 'Pourquoi vous contestez', 'textarea', null, 'Expliquez simplement, avec les dates et les documents que vous avez'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['N° de sécurité sociale : ' + v(o, 'nir', '[numéro]')]),
          to: v(o, 'cpam', 'Commission de recours amiable\nCPAM de [département]').split('\n'),
          object: 'Objet : recours amiable contre la décision du ' + (fdate(o.date_dec) || '[date]'),
          body: ['Madame, Monsieur les membres de la commission de recours amiable,',
            'Par la présente, je conteste la décision du ' + (fdate(o.date_dec) || '[date]') + ' concernant : ' + v(o, 'objet', '[décision contestée]') + ', et je saisis votre commission dans le délai de deux mois prévu.',
            v(o, 'motif', '[vos raisons]'),
            'Je vous demande de bien vouloir réexaminer mon dossier. Vous trouverez ci-joint une copie de la décision contestée et les justificatifs utiles.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : copie de la décision contestée, justificatifs.' };
      }
    },
    retractation: {
      name: 'retractation-achat', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['vendeur', 'Vendeur : nom et adresse', 'textarea'],
        ['commande', 'Numéro de commande', 'text'], ['produit', 'Produit ou service acheté', 'text'], ['date_cmd', 'Date de la commande', 'date'], ['date_rec', 'Date de réception du produit', 'date'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'vendeur', '[vendeur]\n[adresse]').split('\n'),
          object: 'Objet : exercice du droit de rétractation (commande ' + v(o, 'commande', '[numéro]') + ')',
          body: ['Madame, Monsieur,',
            'Je vous notifie par la présente ma rétractation du contrat portant sur : ' + v(o, 'produit', '[produit ou service]') + ', commandé le ' + (fdate(o.date_cmd) || '[date]') + ' et reçu le ' + (fdate(o.date_rec) || '[date]') + ' (commande n° ' + v(o, 'commande', '[numéro]') + ').',
            'J\'exerce ce droit dans le délai de quatorze jours prévu par l\'article L221-18 du Code de la consommation. Je vous remercie de me rembourser la totalité des sommes versées, y compris les frais de livraison initiaux, dans un délai de quatorze jours à compter de la réception de cette lettre, et de m\'indiquer les modalités de retour du produit.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]') };
      }
    },
    diagbail: {
      name: 'demande-diagnostics-bailleur', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Adresse du logement loué (ou visité)', 'textarea'], ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['manque', 'Documents qui vous manquent', 'textarea', null, 'Exemple : le DPE et le diagnostic électricité'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : demande du dossier de diagnostic technique du logement',
          body: ['Madame, Monsieur,',
            'Je suis locataire (ou candidat à la location) du logement situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + '.',
            'L\'article 3-3 de la loi du 6 juillet 1989 prévoit qu\'un dossier de diagnostic technique est fourni par le bailleur et annexé au bail : diagnostic de performance énergétique, état des risques et, selon le logement, constat de risque d\'exposition au plomb, états de l\'installation intérieure d\'électricité et de gaz, et informations sur l\'amiante.',
            'À ce jour, il me manque les documents suivants : ' + v(o, 'manque', '[documents manquants]') + '. Je vous remercie de bien vouloir me les transmettre dans les meilleurs délais, par courrier ou par e-mail.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièce jointe : copie du bail, si vous l\'avez signé.' };
      }
    },
    contestdpe: {
      name: 'contestation-dpe', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adressep', 'Votre adresse', 'textarea'], ['diag', 'Diagnostiqueur : nom de l\'entreprise et adresse', 'textarea'],
        ['logement', 'Adresse du logement concerné', 'textarea'], ['numero', 'Numéro du DPE (13 caractères, en haut du rapport)', 'text'], ['date', 'Date du DPE', 'date'],
        ['classe', 'Classe indiquée sur le DPE', 'text', null, 'Exemple : F'],
        ['erreurs', 'Les erreurs que vous avez constatées', 'textarea', null, 'Exemple : surface de 72 m² au lieu de 85 m², isolation des combles de 2019 non prise en compte, chaudière à condensation notée comme chaudière ancienne'],
        ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adressep', '[adresse]').split('\n')), to: v(o, 'diag', '[diagnostiqueur]\n[adresse]').split('\n'),
          object: 'Objet : contestation du DPE n° ' + v(o, 'numero', '[numéro]') + ' et demande de rectification',
          body: ['Madame, Monsieur,',
            'Vous avez réalisé le ' + (fdate(o.date) || '[date]') + ' le diagnostic de performance énergétique n° ' + v(o, 'numero', '[numéro]') + ' du logement situé ' + v(o, 'logement', '[adresse]').replace(/\n/g, ', ') + ', qui le classe en ' + v(o, 'classe', '[classe]') + '.',
            'Ce diagnostic comporte selon moi les erreurs suivantes : ' + v(o, 'erreurs', '[erreurs constatées]'),
            'Depuis le 1er juillet 2021, le DPE est opposable : ses résultats engagent la responsabilité de son auteur. Je vous demande donc de vérifier ces éléments et, si les erreurs sont confirmées, de réaliser sans frais un DPE rectifié et de le déposer auprès de l\'ADEME, dans un délai de 30 jours.',
            'À défaut de réponse dans ce délai, je me réserve la possibilité de déclarer le sinistre à votre assureur de responsabilité civile professionnelle, de saisir votre organisme de certification et, si nécessaire, le conciliateur de justice.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : copie du DPE contesté et justificatifs des erreurs (plans, factures de travaux, photos).' };
      }
    },
    loyerdpe: {
      name: 'refus-augmentation-loyer-dpe', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Adresse du logement loué', 'textarea'], ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['classe', 'Classe du DPE du logement (F ou G)', 'text', null, 'Exemple : G'], ['hausse', 'L\'augmentation demandée', 'text', null, 'Exemple : 18 euros par mois à partir du 1er janvier, annoncée par courrier du 2 décembre'],
        ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : contestation de l\'augmentation de loyer d\'un logement classé ' + v(o, 'classe', '[F ou G]'),
          body: ['Madame, Monsieur,',
            'Je suis locataire du logement situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + '. Vous m\'avez informé d\'une augmentation de loyer : ' + v(o, 'hausse', '[augmentation demandée]') + '.',
            'Or ce logement est classé ' + v(o, 'classe', '[F ou G]') + ' au diagnostic de performance énergétique. Depuis le 24 août 2022, en application de la loi Climat et résilience, le loyer d\'un logement classé F ou G ne peut plus être augmenté, ni lors de la révision annuelle, ni lors du renouvellement du bail, ni lors d\'une nouvelle location.',
            'Je vous demande donc de renoncer à cette augmentation et, si des sommes ont déjà été versées à ce titre, de me les rembourser.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : copie du DPE du logement et du courrier annonçant l\'augmentation.' };
      }
    },
    syndictravaux: {
      name: 'lettre-syndic-travaux', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse (lot dans la copropriété)', 'textarea'], ['syndic', 'Syndic : nom et adresse', 'textarea'],
        ['demande', 'Votre demande', 'select', ['faire réparer un problème dans les parties communes', 'inscrire des travaux à l\'ordre du jour de la prochaine assemblée générale', 'être autorisé à faire chez moi des travaux qui touchent les parties communes']],
        ['travaux', 'Le problème ou les travaux', 'textarea', null, 'Exemple : infiltration d\'eau par la toiture au-dessus de mon appartement depuis octobre, tache au plafond de la chambre...'],
        ['depuis', 'Constaté depuis le (si c\'est un problème)', 'date'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        var d = o.demande || '';
        var ag = d.indexOf('inscrire') === 0, autor = d.indexOf('être autorisé') === 0;
        var obj = ag ? 'Objet : demande d\'inscription de travaux à l\'ordre du jour de la prochaine assemblée générale' : autor ? 'Objet : demande d\'autorisation de travaux affectant les parties communes' : 'Objet : demande de travaux dans les parties communes';
        var body = ['Madame, Monsieur,'];
        if (ag) {
          body.push('Copropriétaire du lot situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + ', je vous demande, en application de l\'article 10 du décret du 17 mars 1967, d\'inscrire à l\'ordre du jour de la prochaine assemblée générale la question suivante : ' + v(o, 'travaux', '[travaux proposés]'));
          body.push('Vous trouverez ci-joint le projet de résolution correspondant, ainsi que les éléments dont je dispose (devis, descriptif). Si cette demande vous parvient après l\'envoi de la convocation, je vous remercie de l\'inscrire à l\'assemblée générale suivante.');
        } else if (autor) {
          body.push('Copropriétaire du lot situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + ', je souhaite réaliser les travaux suivants : ' + v(o, 'travaux', '[travaux]'));
          body.push('Ces travaux touchant les parties communes ou l\'aspect extérieur de l\'immeuble, je vous demande d\'inscrire à l\'ordre du jour de la prochaine assemblée générale une résolution m\'autorisant à les réaliser à mes frais. Vous trouverez ci-joint un document précisant la localisation et le détail des travaux, ainsi que le projet de résolution.');
        } else {
          body.push('Copropriétaire du lot situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + ', je vous signale le problème suivant dans les parties communes' + (fdate(o.depuis) ? ', constaté depuis le ' + fdate(o.depuis) : '') + ' : ' + v(o, 'travaux', '[problème]'));
          body.push('Il appartient au syndic d\'assurer la conservation de l\'immeuble et, en cas d\'urgence, de faire procéder de sa propre initiative aux travaux nécessaires à sa sauvegarde. Je vous remercie de faire intervenir une entreprise dans les meilleurs délais et de m\'indiquer la date prévue de l\'intervention.');
        }
        body.push('Je vous remercie de me confirmer la bonne réception de cette demande. Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.');
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'syndic', '[syndic]\n[adresse]').split('\n'),
          object: obj, body: body, place: v(o, 'ville', '[ville]'),
          annex: ag ? 'Pièces jointes : projet de résolution, devis ou descriptif des travaux.' : autor ? 'Pièces jointes : projet de résolution, document précisant la localisation et le détail des travaux.' : 'Pièces jointes : photos du problème, si vous en avez.' };
      }
    },
    travaux: {
      name: 'demande-travaux-proprietaire', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Adresse du logement loué', 'textarea'], ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['probleme', 'Le problème constaté', 'textarea', null, 'Exemple : fuite d\'eau sous l\'évier depuis le 3 novembre, chaudière en panne...'], ['depuis', 'Constaté depuis le', 'date'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : demande de réparations dans le logement loué',
          body: ['Madame, Monsieur,',
            'Je suis locataire du logement situé ' + v(o, 'adresse', '[adresse]').replace(/\n/g, ', ') + '. Depuis le ' + (fdate(o.depuis) || '[date]') + ', je constate le problème suivant : ' + v(o, 'probleme', '[problème]'),
            'Ces réparations ne relèvent pas de l\'entretien courant à la charge du locataire. Je vous remercie de bien vouloir faire intervenir un professionnel dans les meilleurs délais et de me tenir informé de la date d\'intervention.',
            'Je reste disponible pour permettre l\'accès au logement. Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : photos du problème, si vous en avez.' };
      }
    },
    echeancierloyer: {
      name: 'echeancier-loyer', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Adresse du logement loué', 'textarea'], ['proprio', 'Propriétaire ou agence : nom et adresse', 'textarea'],
        ['montant', 'Montant dû (euros)', 'text'], ['echeances', 'Échéancier proposé', 'text', null, 'Exemple : 100 euros par mois en plus du loyer, à partir de janvier'],
        ['raison', 'Pourquoi vous avez du retard', 'textarea', null, 'Exemple : arrêt maladie, baisse de revenus, retard de versement de la CAF...'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'proprio', '[propriétaire]\n[adresse]').split('\n'),
          object: 'Objet : demande d\'échéancier pour un retard de loyer de ' + v(o, 'montant', '[montant]') + ' euros',
          body: ['Madame, Monsieur,',
            'Je vous écris au sujet du retard de paiement de mon loyer, d\'un montant de ' + v(o, 'montant', '[montant]') + ' euros. ' + v(o, 'raison', '[votre situation]'),
            'Je souhaite régulariser ma situation au plus vite et vous propose l\'échéancier suivant : ' + v(o, 'echeances', '[échéancier]') + ', en plus du loyer courant que je continuerai à payer.',
            'Je vous remercie de bien vouloir me confirmer votre accord par écrit. Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]') };
      }
    },
    reclamationsncf: {
      name: 'reclamation-sncf', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'],
        ['service', 'Votre demande', 'select', ['compensation pour retard (Garantie G30), sans frais engagés', 'remboursement de frais ou d\'un billet (train supprimé, retard, frais d\'hôtel ou de transport)']],
        ['ref', 'Référence du dossier (6 lettres, sur le billet)', 'text'], ['train', 'Numéro du train', 'text'], ['trajet', 'Trajet (gare de départ et d\'arrivée)', 'text', null, 'Exemple : Paris Gare de Lyon - Lyon Part-Dieu'],
        ['jour', 'Date du voyage', 'date'], ['probleme', 'Ce qui s\'est passé', 'textarea', null, 'Exemple : train arrivé avec 1 h 40 de retard, correspondance manquée, nuit d\'hôtel payée 89 euros...'],
        ['demande', 'Ce que vous demandez', 'text', null, 'Exemple : la compensation G30 par virement, le remboursement de mes frais d\'hôtel'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        var frais = (o.service || '').indexOf('remboursement') === 0;
        var to = frais ? ['Services Relations Clients SNCF Voyageurs', '62973 Arras Cedex 9'] : ['Service G30 SNCF Voyageurs', 'CS 69150', '14949 Caen Cedex 9'];
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: to,
          object: 'Objet : réclamation, voyage du ' + (fdate(o.jour) || '[date]') + ', train n° ' + v(o, 'train', '[numéro]') + ', dossier ' + v(o, 'ref', '[référence]'),
          body: ['Madame, Monsieur,',
            'J\'ai voyagé le ' + (fdate(o.jour) || '[date]') + ' à bord du train n° ' + v(o, 'train', '[numéro]') + ' sur le trajet ' + v(o, 'trajet', '[trajet]') + ' (référence de dossier ' + v(o, 'ref', '[référence]') + '). ' + v(o, 'probleme', '[ce qui s\'est passé]'),
            frais ? 'Je vous demande de bien vouloir me rembourser : ' + v(o, 'demande', '[votre demande]') + '. Vous trouverez ci-joint la copie de mon billet et de mes justificatifs de frais.' : 'Au titre de la Garantie G30, je vous demande la compensation prévue en cas de retard : ' + v(o, 'demande', '[votre demande]') + '. Vous trouverez ci-joint la copie de mon billet.',
            'Je vous remercie de me répondre par écrit. Sans réponse satisfaisante, je me réserve la possibilité de saisir le Médiateur SNCF Voyageurs.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: frais ? 'Pièces jointes : copie du billet, justificatifs de frais (factures, reçus), RIB.' : 'Pièces jointes : copie du billet, RIB si vous demandez un virement.' };
      }
    },
    amendemajoree: {
      name: 'contestation-amende-majoree', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse actuelle', 'textarea'],
        ['dest', 'Service à qui écrire (encadré « Modalités pratiques pour contester » de l\'avis majoré)', 'textarea', null, 'Recopiez exactement le nom et l\'adresse indiqués sur votre avis d\'amende majorée'],
        ['numero', 'Numéro de l\'avis d\'amende forfaitaire majorée', 'text'], ['envoi', 'Date d\'envoi de l\'avis majoré', 'date'],
        ['immat', 'Immatriculation du véhicule', 'text', null, 'Exemple : AB-123-CD'], ['infraction', 'Infraction, date et lieu indiqués sur l\'avis', 'text', null, 'Exemple : excès de vitesse le 3 septembre 2026 à Lyon'],
        ['motif', 'Votre situation', 'select', ['je n\'ai jamais reçu l\'avis de contravention initial', 'je conteste l\'infraction elle-même']],
        ['explication', 'Ce qui s\'est passé', 'textarea', null, 'Exemple : j\'ai déménagé le 1er juin 2026 et déclaré ma nouvelle adresse le 10 décembre 2026 ; je découvre l\'amende avec l\'avis majoré...'],
        ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        var nonrecu = (o.motif || '').indexOf('jamais') > -1;
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'dest', '[service indiqué sur l\'avis]\n[adresse]').split('\n'),
          object: 'Objet : réclamation contre l\'avis d\'amende forfaitaire majorée n° ' + v(o, 'numero', '[numéro]') + ' (véhicule ' + v(o, 'immat', '[immatriculation]') + ')',
          body: ['Madame, Monsieur,',
            'J\'ai reçu l\'avis d\'amende forfaitaire majorée n° ' + v(o, 'numero', '[numéro]') + ', envoyé le ' + (fdate(o.envoi) || '[date d\'envoi]') + ', concernant l\'infraction suivante : ' + v(o, 'infraction', '[infraction, date et lieu]') + '.',
            nonrecu ? 'Je n\'ai jamais reçu l\'avis de contravention initial correspondant à cette infraction. Je n\'ai donc pas pu payer l\'amende forfaitaire dans le délai, ni la contester, ni désigner le conducteur. ' + v(o, 'explication', '[ce qui s\'est passé]') : 'Je conteste la réalité de cette infraction. ' + v(o, 'explication', '[vos arguments]'),
            nonrecu ? 'Je forme donc une réclamation contre cet avis d\'amende forfaitaire majorée, dans le délai indiqué sur celui-ci, et vous demande de bien vouloir réexaminer ma situation.' : 'Je forme donc une réclamation contre cet avis d\'amende forfaitaire majorée, dans le délai indiqué sur celui-ci, et vous demande de bien vouloir classer cette affaire sans suite.',
            'Vous trouverez ci-joint le formulaire de réclamation rempli et les pièces justificatives. Je vous remercie de m\'informer par écrit de la suite donnée à ma demande.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: nonrecu ? 'Pièces jointes : formulaire de réclamation reçu avec l\'avis majoré, copie de l\'avis majoré, justificatif de domicile et copie de la carte grise à jour.' : 'Pièces jointes : formulaire de réclamation reçu avec l\'avis majoré, copie de l\'avis majoré, pièces justificatives.' };
      }
    },
    pasconducteur: {
      name: 'contestation-amende-pas-le-conducteur', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'],
        ['dest', 'Officier du ministère public (adresse indiquée sur l\'avis de contravention)', 'textarea', null, 'Recopiez exactement l\'adresse de l\'avis'],
        ['numero', 'Numéro de l\'avis de contravention', 'text'], ['envoi', 'Date d\'envoi de l\'avis', 'date'],
        ['immat', 'Immatriculation du véhicule', 'text', null, 'Exemple : AB-123-CD'], ['infraction', 'Infraction, date, heure et lieu indiqués sur l\'avis', 'text', null, 'Exemple : excès de vitesse le 3 décembre 2026 à 14 h 10 à Lyon'],
        ['motif', 'Votre situation', 'select', ['je désigne la personne qui conduisait', 'mon véhicule a été volé ou mes plaques ont été usurpées']],
        ['conducteur', 'Personne qui conduisait : nom, prénom, adresse, date et lieu de naissance, numéro de permis', 'textarea', null, 'Seulement si vous désignez le conducteur'],
        ['explication', 'Précisions utiles', 'textarea', null, 'Exemple : j\'avais prêté mon véhicule ce jour-là ; ou : plainte déposée le 5 décembre 2026 au commissariat de Lyon'],
        ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        var vol = (o.motif || '').indexOf('volé') > -1;
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'dest', '[Officier du ministère public]\n[adresse indiquée sur l\'avis]').split('\n'),
          object: 'Objet : requête en exonération, avis de contravention n° ' + v(o, 'numero', '[numéro]') + ' (véhicule ' + v(o, 'immat', '[immatriculation]') + ')',
          body: ['Madame, Monsieur l\'Officier du ministère public,',
            'J\'ai reçu l\'avis de contravention n° ' + v(o, 'numero', '[numéro]') + ', envoyé le ' + (fdate(o.envoi) || '[date d\'envoi]') + ', concernant l\'infraction suivante : ' + v(o, 'infraction', '[infraction, date, heure et lieu]') + ', commise avec le véhicule immatriculé ' + v(o, 'immat', '[immatriculation]') + ', dont je suis titulaire du certificat d\'immatriculation.',
            vol ? 'Je n\'étais pas le conducteur de ce véhicule au moment des faits : mon véhicule a été volé ou mes plaques d\'immatriculation ont été usurpées. ' + v(o, 'explication', '[circonstances et date de la plainte]') : 'Je n\'étais pas le conducteur de ce véhicule au moment des faits. Conformément aux indications de l\'avis, je désigne la personne qui conduisait : ' + v(o, 'conducteur', '[nom, prénom, adresse, date et lieu de naissance, numéro de permis]') + '. ' + v(o, 'explication', ''),
            'Je forme donc une requête en exonération dans le délai de 45 jours indiqué sur l\'avis, et vous remercie de bien vouloir m\'exonérer de cette amende.',
            'Vous trouverez ci-joint le formulaire de requête en exonération rempli' + (vol ? ' et la copie du récépissé de dépôt de plainte.' : '.') + ' Je vous remercie de m\'informer par écrit de la suite donnée à ma demande.',
            'Je vous prie d\'agréer, Madame, Monsieur l\'Officier du ministère public, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: vol ? 'Pièces jointes : formulaire de requête en exonération, original ou copie de l\'avis de contravention selon les instructions de l\'avis, copie du récépissé de dépôt de plainte, copie du certificat d\'immatriculation.' : 'Pièces jointes : formulaire de requête en exonération rempli, avis de contravention selon les instructions de l\'avis.' };
      }
    },
    reclamation: {
      name: 'lettre-reclamation', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['dest', 'Entreprise : nom et adresse du service clients', 'textarea'],
        ['ref', 'Numéro de client, de commande ou de contrat', 'text'], ['probleme', 'Le problème', 'textarea', null, 'Exemple : facture de 180 euros alors que mon forfait est à 25 euros...'],
        ['demande', 'Ce que vous demandez', 'text', null, 'Un remboursement, une réparation, un geste commercial...'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'dest', '[entreprise]\n[adresse]').split('\n'),
          object: 'Objet : réclamation (référence ' + v(o, 'ref', '[numéro]') + ')',
          body: ['Madame, Monsieur,', 'Je vous adresse une réclamation concernant mon dossier ' + v(o, 'ref', '[numéro]') + '. ' + v(o, 'probleme', '[problème]'),
            'Je vous demande : ' + v(o, 'demande', '[votre demande]') + '. Je vous remercie de me répondre par écrit dans un délai raisonnable. Sans solution, je me réserve la possibilité de saisir le médiateur de la consommation compétent.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : copies des factures ou échanges utiles.' };
      }
    },
    documentsfin: {
      name: 'demande-documents-fin-contrat', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['employeur', 'Employeur : nom et adresse', 'textarea'],
        ['poste', 'Poste occupé', 'text'], ['fin', 'Date de fin du contrat', 'date'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'employeur', '[employeur]\n[adresse]').split('\n'),
          object: 'Objet : demande de mes documents de fin de contrat',
          body: ['Madame, Monsieur,', 'J\'ai occupé le poste de ' + v(o, 'poste', '[poste]') + ' dans votre entreprise jusqu\'au ' + (fdate(o.fin) || '[date]') + '. À ce jour, je n\'ai pas reçu l\'ensemble de mes documents de fin de contrat.',
            'Je vous remercie de bien vouloir me remettre ou m\'envoyer au plus vite mon certificat de travail, l\'attestation destinée à France Travail et mon reçu pour solde de tout compte, documents que l\'employeur doit remettre au salarié à la fin du contrat. Ils me sont nécessaires pour faire valoir mes droits.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]') };
      }
    },
    congeparental: {
      name: 'demande-conge-parental', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['employeur', 'Employeur : nom et adresse', 'textarea'],
        ['type', 'Ce que vous demandez', 'select', ['un congé parental d\'éducation à temps plein', 'un passage à temps partiel dans le cadre du congé parental d\'éducation']],
        ['enfant', 'Date de naissance ou d\'arrivée de l\'enfant', 'date'], ['du', 'Début souhaité', 'date'], ['au', 'Fin souhaitée', 'date'], ['temps', 'Durée du travail souhaitée (si temps partiel)', 'text', null, 'Exemple : 24 heures par semaine'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        var tp = /partiel/.test(v(o, 'type'));
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')), to: v(o, 'employeur', '[employeur]\n[adresse]').split('\n'),
          object: 'Objet : demande de congé parental d\'éducation',
          body: ['Madame, Monsieur,', 'Suite à la naissance ou à l\'arrivée de mon enfant le ' + (fdate(o.enfant) || '[date]') + ', je vous informe de ma décision de bénéficier d\'' + v(o, 'type').replace(/^un /, 'un ') + ', du ' + (fdate(o.du) || '[date]') + ' au ' + (fdate(o.au) || '[date]') + '.' + (tp ? ' Je souhaite travailler ' + v(o, 'temps', '[durée]') + '.' : ''),
            'Cette demande est faite dans les conditions prévues par le Code du travail. Je vous remercie de bien vouloir en prendre acte.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]') };
      }
    },
    reclamationimpots: {
      name: 'reclamation-impots', letter: true,
      fields: [['nom', 'Prénom et nom', 'text'], ['adresse', 'Votre adresse', 'textarea'], ['fiscal', 'Numéro fiscal', 'text'],
        ['sip', 'Votre service des impôts (SIP) : adresse', 'textarea'], ['impot', 'Impôt et année concernés', 'text', null, 'Impôt sur le revenu 2025, taxe foncière 2026...'],
        ['ref', 'Référence de l\'avis', 'text'], ['motif', 'L\'erreur constatée', 'textarea', null, 'Exemple : mes frais de garde d\'enfant n\'ont pas été pris en compte...'], ['ville', 'Fait à (ville)', 'text']],
      doc: function (o) {
        return { from: [v(o, 'nom', '[prénom et nom]')].concat(v(o, 'adresse', '[adresse]').split('\n')).concat(['N° fiscal : ' + v(o, 'fiscal', '[numéro]')]),
          to: v(o, 'sip', 'Service des impôts des particuliers\n[adresse]').split('\n'),
          object: 'Objet : réclamation concernant ' + v(o, 'impot', '[impôt et année]') + ' (avis ' + v(o, 'ref', '[référence]') + ')',
          body: ['Madame, Monsieur,', 'Je conteste l\'imposition suivante : ' + v(o, 'impot', '[impôt et année]') + ', avis référencé ' + v(o, 'ref', '[référence]') + '.',
            v(o, 'motif', '[l\'erreur constatée]'),
            'Je vous demande de bien vouloir corriger cette imposition et, le cas échéant, de me rembourser les sommes payées en trop. Vous trouverez ci-joint une copie de l\'avis et les justificatifs.',
            'Je vous prie d\'agréer, Madame, Monsieur, l\'expression de mes salutations distinguées.'],
          place: v(o, 'ville', '[ville]'), annex: 'Pièces jointes : copie de l\'avis d\'imposition, justificatifs.' };
      }
    }
  };

  /* ---------- rendu PDF (A4, Helvetica) ---------- */
  function latin(s) { return String(s).replace(/[‘’]/g, "'").replace(/[“”«»]/g, '"').replace(/[^\x20-\x7E\xA0-\xFFŒœ€]/g, ''); }
  function build(d, sig) {
    return load(ASSETS + 'vendor/pdf-lib.min.js').then(function () {
      var L = window.PDFLib;
      return L.PDFDocument.create().then(function (doc) {
        return Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold), sig ? sig.arrayBuffer().then(function (b) { return doc.embedPng(b); }) : null]).then(function (r) {
          var F1 = r[0], F2 = r[1], img = r[2], W = 595.28, H = 841.89, M = 64, size = 11.5, lh = 17;
          var page = doc.addPage([W, H]), y = H - M;
          function newPage() { page = doc.addPage([W, H]); y = H - M; }
          function line(t, opt) {
            opt = opt || {}; var f = opt.bold ? F2 : F1, s = opt.size || size, x = M;
            t = latin(t);
            if (opt.right) x = W - M - Math.max.apply(null, [0].concat([f.widthOfTextAtSize(t, s)]));
            if (opt.center) x = (W - f.widthOfTextAtSize(t, s)) / 2;
            if (y < M + 40) newPage();
            page.drawText(t, { x: x, y: y, size: s, font: f, color: L.rgb(.08, .1, .15) }); y -= opt.lh || lh;
          }
          function para(t, opt) {
            opt = opt || {}; var f = opt.bold ? F2 : F1, s = opt.size || size, max = W - 2 * M, words = latin(t).split(/\s+/), cur = '';
            words.forEach(function (w) { var test = cur ? cur + ' ' + w : w; if (f.widthOfTextAtSize(test, s) > max && cur) { line(cur, opt); cur = w; } else cur = test; });
            if (cur) line(cur, opt);
            y -= opt.after == null ? 8 : opt.after;
          }
          if (d.from) { d.from.forEach(function (t) { line(t); }); y -= 14; }
          if (d.to) { var bx = W / 2 + 10; d.to.forEach(function (t) { page.drawText(latin(t), { x: bx, y: y, size: size, font: F1 }); y -= lh; }); y -= 18; }
          if (d.title) { y -= 10; line(d.title, { bold: true, size: 16, center: true, lh: 34 }); }
          if (d.object) { para(d.object, { bold: true, after: 14 }); }
          d.body.forEach(function (t) { para(t, { after: 10 }); });
          y -= 10; line('Fait à ' + d.place + ', le ' + today() + '.'); y -= 8;
          line('Signature' + (d.sig2 ? ' du mandant' : '') + ' :');
          if (img) { var w = 170, h = w * img.height / img.width; if (y - h < M) newPage(); page.drawImage(img, { x: M, y: y - h + 6, width: w, height: h }); y -= h; }
          else y -= 60;
          if (d.sig2) { y -= 10; line(d.sig2 + ' :'); y -= 60; }
          if (d.annex && d.annex.length) { y -= 10; para(d.annex, { size: 9.5 }); }
          return doc.save();
        });
      });
    });
  }


  /* ---------- 28 nov 2026 : Courrier rédigé par l'IA (1,99 € la lettre, 3 versions pendant 24 h) ---------- */
  var IA_API = 'https://cvlibre-ai-production.up.railway.app/demarche', DM_API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-pack', GR_IA = 'https://jeremstyke.gumroad.com/l/snwwwm';
  // 29 nov 2026 (Jeremy) : offre de lancement, code LANCEMENT (-50 %) appliqué automatiquement jusqu'au 31 décembre 2026.
  var PROMO = Date.now() < Date.parse('2027-01-01T00:00:00+01:00'), PRIX = PROMO ? '1 €' : '1,99 €';
  var IA = {
    recourscaf: ['Recours amiable contre une décision de la CAF', 'Recours devant la commission de recours amiable de la Caf, dans les deux mois qui suivent la notification de la décision.'],
    resiliation: ['Résiliation d\'un contrat ou d\'un abonnement', ''],
    congelogement: ['Lettre de congé du locataire (préavis de départ)', 'Préavis de 3 mois pour un logement vide, 1 mois pour un meublé, en zone tendue ou pour les motifs prévus par la loi (premier emploi, mutation, perte d\'emploi, nouvel emploi après une perte d\'emploi, santé, RSA ou AAH, logement social), avec justificatif. Le préavis court à partir de la réception de la lettre.'],
    depotgarantie: ['Demande de restitution du dépôt de garantie', 'Article 22 de la loi du 6 juillet 1989 : restitution dans un délai d\'un mois si l\'état des lieux de sortie est conforme, de deux mois sinon ; majoration de 10 % du loyer mensuel hors charges par mois de retard commencé.'],
    changementadresse: ['Lettre de changement d\'adresse', ''],
    remisedettecaf: ['Demande de remise de dette (trop-perçu) à la CAF', 'Demande de remise gracieuse ou d\'échéancier adressée au directeur de la Caf, en raison de la précarité et de la bonne foi.'],
    miseendemeure: ['Mise en demeure de payer une somme d\'argent due', 'Article 1344 du Code civil : la lettre doit interpeller clairement le débiteur ; elle fait courir les intérêts au taux légal (article 1231-6). Pour 5 000 euros ou moins, tentative amiable (conciliateur de justice, gratuit) obligatoire avant de saisir le juge.'],
    demission: ['Lettre de démission d\'un CDI', 'Pas de motif obligatoire. Préavis selon le contrat, la convention collective ou les usages.'],
    delaiimpots: ['Demande de délai de paiement au service des impôts des particuliers', ''],
    relance: ['Relance d\'un dossier administratif sans réponse', ''],
    recourscpam: ['Recours amiable contre une décision de la CPAM (Assurance Maladie)', 'Recours devant la commission de recours amiable de la CPAM, dans les deux mois qui suivent la notification de la décision.'],
    retractation: ['Exercice du droit de rétractation après un achat à distance', 'Article L221-18 du Code de la consommation : 14 jours pour se rétracter ; le vendeur rembourse dans les 14 jours, frais de livraison initiaux compris.'],
    diagbail: ['Demande du dossier de diagnostic technique au propriétaire', 'Article 3-3 de la loi du 6 juillet 1989 : le dossier de diagnostic technique est fourni par le bailleur et annexé au bail.'],
    contestdpe: ['Contestation d\'un DPE auprès du diagnostiqueur', 'Le DPE est opposable depuis le 1er juillet 2021 : le diagnostiqueur engage sa responsabilité et doit être assuré.'],
    loyerdpe: ['Contestation d\'une hausse de loyer dans un logement classé F ou G', 'Loi Climat et résilience : pas d\'augmentation de loyer pour un logement classé F ou G depuis le 24 août 2022.'],
    travaux: ['Demande de réparations au propriétaire du logement loué', ''],
    echeancierloyer: ['Demande d\'échéancier au propriétaire pour un retard de loyer', ''],
    reclamation: ['Réclamation auprès du service clients d\'une entreprise', 'En cas d\'échec, le consommateur peut saisir gratuitement le médiateur de la consommation de l\'entreprise.'],
    documentsfin: ['Demande des documents de fin de contrat à un ancien employeur', 'Certificat de travail, attestation France Travail et reçu pour solde de tout compte, à remettre par l\'employeur à la fin du contrat.'],
    congeparental: ['Demande de congé parental d\'éducation à l\'employeur', ''],
    reclamationimpots: ['Réclamation au service des impôts des particuliers', ''],
    // 30 nov 2026 (Jeremy) : l'IA rédige seulement les faits attestés, le reste de l'attestation reste fixe.
    honneur: ['Attestation sur l\'honneur (seulement les faits attestés)', 'Ce n\'est PAS une lettre. Rédige uniquement la liste des faits que la personne atteste sur l\'honneur. Chaque paragraphe est UN fait, en une phrase courte, qui commence par un verbe à l\'infinitif et complète la phrase « J\'atteste sur l\'honneur : » (exemple : « ne percevoir aucune pension alimentaire depuis le 1er janvier 2026 »). Pas de « Je soussigné », pas de mention des sanctions pénales, pas de formule de politesse, pas de lieu ni de date de signature, pas d\'objet (objet vide). N\'invente aucun fait : seulement ce que la personne dit, formulé clairement.']
  };
  // 29 nov 2026 : exemple de situation adapté à chaque lettre, affiché dans le champ de l'IA.
  var IA_EX = {
    recourscaf: 'Exemple : la Caf a supprimé ma prime d\'activité en octobre car elle pense que je vis en couple. C\'est faux, mon ex-conjoint est parti en juin, j\'ai le bail à mon seul nom.',
    resiliation: 'Exemple : je veux résilier mon abonnement à la salle de sport Fitness Plus, contrat n° 4521, car je déménage à Lyon le 15 janvier.',
    congelogement: 'Exemple : je quitte mon appartement de Grenoble car j\'ai trouvé un CDI à Nantes qui commence le 5 janvier. C\'est mon premier emploi, j\'ai droit à un préavis d\'un mois.',
    depotgarantie: 'Exemple : j\'ai rendu les clés le 30 septembre, l\'état des lieux était identique à celui d\'entrée, et le propriétaire ne m\'a toujours pas rendu mes 750 euros de caution.',
    changementadresse: 'Exemple : je préviens ma banque que j\'ai déménagé le 1er décembre, du 12 rue des Lilas à Lyon au 4 avenue Jean Jaurès à Villeurbanne.',
    remisedettecaf: 'Exemple : la Caf me demande de rembourser 1 200 euros d\'APL. Je n\'ai pas déclaré à temps la baisse de mes revenus en mars, après ma perte d\'emploi. Je vis seule avec mon fils et je touche 980 euros par mois.',
    miseendemeure: 'Exemple : j\'ai prêté 800 euros à un ancien collègue en mars, il devait me rembourser fin août. Il ne répond plus à mes messages depuis septembre. J\'ai les virements et ses SMS où il reconnaît la dette.',
    demission: 'Exemple : je démissionne de mon poste de vendeur chez Sport Deal pour un nouvel emploi. J\'aimerais partir avant la fin de mon préavis d\'un mois si possible.',
    delaiimpots: 'Exemple : je dois 1 450 euros d\'impôt sur le revenu pour le 15 décembre. J\'ai été en arrêt maladie 3 mois et je ne peux pas tout payer, je propose 6 mensualités.',
    relance: 'Exemple : j\'ai déposé ma demande de carte mobilité inclusion à la MDPH le 3 juin, dossier n° 87452, et je n\'ai aucune réponse. J\'en ai besoin pour me garer près de mon travail.',
    recourscpam: 'Exemple : la CPAM refuse de me payer mes indemnités journalières d\'arrêt maladie de septembre, car elle dit avoir reçu mon arrêt en retard. Je l\'ai pourtant envoyé le lendemain par courrier.',
    retractation: 'Exemple : j\'ai commandé un aspirateur sur le site MaisonPro le 10 novembre, reçu le 14. Il ne me convient pas et je veux le renvoyer et être remboursé.',
    travaux: 'Exemple : depuis le 3 novembre, il y a une fuite sous l\'évier de la cuisine et le placard est moisi. J\'ai prévenu l\'agence par téléphone deux fois sans réponse.',
    echeancierloyer: 'Exemple : j\'ai 2 mois de loyer de retard, soit 1 300 euros, car la Caf a suspendu mes APL pendant l\'examen de mon dossier. Je peux rembourser 150 euros par mois en plus du loyer.',
    reclamation: 'Exemple : mon opérateur internet me facture 49 euros par mois au lieu des 25 euros promis lors de la souscription en août. Je veux le remboursement de la différence.',
    documentsfin: 'Exemple : mon CDD de serveur au restaurant Le Bistrot s\'est terminé le 31 octobre et je n\'ai toujours pas mon attestation France Travail ni mon certificat de travail.',
    congeparental: 'Exemple : mon fils est né le 2 octobre. Je veux passer à 24 heures par semaine du 1er février au 31 décembre, dans le cadre du congé parental.',
    reclamationimpots: 'Exemple : sur mon avis d\'impôt 2026, les frais de garde de ma fille à la crèche (2 400 euros) n\'ont pas été pris en compte alors que je les avais déclarés.',
    honneur: 'Exemple : je suis séparée de mon ex depuis mars 2025, il ne me verse rien pour les enfants et je vis seule avec mes 2 enfants. La Caf me demande une attestation.'
  };
  // 29 nov 2026 : brouillon gardé sur l'appareil (48 h) pour retrouver sa lettre après le paiement Gumroad.
  function lsGet(k) { try { var o = JSON.parse(localStorage.getItem(k) || 'null'); if (o && Date.now() - o.at < 1728e5) return o.v; } catch (e) {} return null; }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), v: v })); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  // 29 nov 2026 : abonné au compte PDF Démarches : son jeton IA donne l'IA sans payer.
  function iaAbo() { try { var o = JSON.parse(localStorage.getItem('dm_abo') || 'null'); if (o && o.ia_tok && Date.parse(o.jusqu) > Date.now()) return o.ia_tok; } catch (e) {} return null; }
  function iaTok() { var ab = iaAbo(); if (ab) return ab; var t = null; try { t = localStorage.getItem('dm_ia_t'); } catch (e) {} if (!t || !/^[A-Za-z0-9]{20,64}$/.test(t)) { var a = new Uint8Array(16); crypto.getRandomValues(a); t = Array.prototype.map.call(a, function (x) { return ('0' + x.toString(36)).slice(-2); }).join('').replace(/[^a-z0-9]/gi, '').slice(0, 28); try { localStorage.setItem('dm_ia_t', t); } catch (e) {} } return t; }
  function iaCheck() { return fetch(DM_API + '?p=courrier&t=' + encodeURIComponent(iaTok()), { cache: 'no-store' }).then(function (r) { return r.json(); }).catch(function () { return { paye: false }; }); }
  // 28 nov 2026 : ouvert (clé IA réparée). Passer IA_ON à false pour masquer le bouton IA.
  var IA_ON = false; // 10 déc 2026 : IA retirée pour l'instant
  function iaBlock(key, M, vals, onText) {
    var info = IA[key]; if (!info || !IA_ON) return null;
    var W = key === 'honneur' ? 'mon attestation' : 'ma lettre';
    var box = el('div', { class: 'ia-box' });
    box.innerHTML = '<p class="ia-t"><b>✨ Faire rédiger ' + (key === 'honneur' ? 'l\'attestation' : 'la lettre') + ' par l\'IA</b> Racontez votre situation avec vos mots : ' + (key === 'honneur' ? 'l\'IA formule clairement ce que vous attestez, sans rien inventer, et le place dans le champ ci-dessus, que vous pouvez modifier.' : 'l\'IA écrit une lettre claire et bien construite, que vous pouvez modifier.') + ' <span class="ia-prix"><b>Gratuit</b> : 2 rédactions offertes par jour.</span></p>';
    var ta = el('textarea', { rows: '5', placeholder: IA_EX[key] || 'Racontez votre situation : ce qui s\'est passé, les dates, les montants et ce que vous demandez.', 'aria-label': 'Votre situation' });
    var SK = 'dm_ia_sit_' + M.name, PK = 'dm_ia_pend_' + M.name;
    if (lsGet(SK)) ta.value = lsGet(SK);
    ta.addEventListener('input', function () { lsSet(SK, ta.value); });
    var btn = el('button', { type: 'button', class: 'go ia-go' }, 'Rédiger ' + W + ' avec l\'IA');
    var msg = el('p', { class: 'ia-m', role: 'status' });
    var chk = el('div', { class: 'ia-chk' }); chk.style.display = 'none';
    // 7 déc 2026 (Jeremy) : l'IA était vue mais jamais utilisée. Un exemple prêt à adapter en un clic.
    var exB = null;
    if (IA_EX[key]) { exB = el('button', { type: 'button', class: 'ia-ex', style: 'display:block;margin:6px 0 8px;font:inherit;font-size:.92rem;background:none;border:0;padding:0;color:#1f4fd8;text-decoration:underline;cursor:pointer' }, 'Partir de l\'exemple et l\'adapter'); exB.onclick = function () { ta.value = IA_EX[key].replace(/^Exemple\s*:\s*/i, '').replace(/^./, function (c) { return c.toUpperCase(); }); lsSet(SK, ta.value); ta.focus(); hit('exemple'); }; }
    box.appendChild(ta); if (exB) box.appendChild(exB); box.appendChild(btn); box.appendChild(msg); box.appendChild(chk);
    // 29 nov 2026 : points à vérifier renvoyés par l'IA (crochets à compléter, délai, pièces à joindre).
    function showChk(l) { l = Array.isArray(l) ? l.filter(Boolean) : []; chk.style.display = l.length ? '' : 'none'; chk.innerHTML = l.length ? '<b>À vérifier avant d\'envoyer :</b><ul>' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ''; }
    function hit(t) { try { window.dmHit && window.dmHit('pdf', 'courrier-ia:' + t + ':' + M.name); } catch (e) {} }
    // 30 nov 2026 (Jeremy, option A) : l'IA est gratuite (2 rédactions par appareil et par jour, plafond global), illimitée avec le compte. Plus de paiement à l'acte.
    var ok = false, abonne = false;
    function write() {
      msg.textContent = '⏳ L\'IA rédige ' + (key === 'honneur' ? 'votre attestation' : 'votre lettre') + ' (environ 20 secondes)...'; btn.disabled = true; showChk([]); hit(abonne ? 'demande' : 'demande-gratuite');
      fetch(IA_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: iaTok(), gratuit: !abonne, modele: M.name, titre: info[0], regle: info[1], situation: ta.value, champs: (function () { var o = {}; M.fields.forEach(function (f) { if (vals[f[0]]) o[f[1]] = vals[f[0]]; }); return o; })() }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          btn.disabled = false;
          if (j.paragraphes) {
            onText(j.objet, j.paragraphes); try { window.dmGarder && window.dmGarder('lettre', { titre: info[0], objet: j.objet || '', texte: j.paragraphes.join('\n\n') }); } catch (e) {}
            showChk(j.a_verifier); hit(abonne ? 'ok' : 'ok-gratuit');
            msg.textContent = (key === 'honneur' ? '✓ Attestation rédigée' : '✓ Lettre rédigée') + '. Relisez-la et modifiez-la ' + (key === 'honneur' ? 'dans le champ « Ce que vous attestez »' : 'ci-dessous') + ' si besoin.';
            iaCheck().then(function (c) { state(c, true); }); return;
          }
          if (j.error === 'gratuit_fini' || j.error === 'plein') { hit(j.error === 'plein' ? 'plein' : 'gratuit-refus'); state({ gratuit: false, plein: j.error === 'plein' }); return; }
          hit('erreur');
          msg.textContent = j.error === 'court' ? 'Racontez votre situation en quelques phrases (au moins une vingtaine de caractères).' : j.error === 'epuise' ? 'Limite atteinte pour ce mois. Réessayez le mois prochain.' : 'L\'IA n\'a pas pu rédiger. Cette tentative n\'est pas décomptée : réessayez dans un instant.';
          if (!/^(court|gratuit_fini|plein|epuise|paiement)$/.test(j.error || '') && window.dmBoutonSignaler) window.dmBoutonSignaler(msg, 'courrier-ia', j.error || 'inconnue'); // 3 déc 2026 : bouton Signaler le problème
        }).catch(function () { btn.disabled = false; msg.textContent = 'Pas de connexion, réessayez.'; if (window.dmBoutonSignaler) window.dmBoutonSignaler(msg, 'courrier-ia', 'reseau'); });
    }
    var info2 = el('p', { class: 'ia-abo', style: 'font-size:.92rem;margin:8px 0 0' });
    box.insertBefore(info2, msg);
    btn.style.display = 'none';
    function state(j, apres) {
      abonne = !!j.abonne;
      ok = abonne || !!(j.paye && j.reste > 0) || !!j.gratuit;
      btn.style.display = ok ? '' : 'none';
      btn.textContent = 'Rédiger ' + W + (abonne ? ' avec l\'IA' : ' gratuitement');
      if (abonne) info2.innerHTML = '✓ Inclus dans votre compte : IA sans limite.';
      else if (j.gratuit) info2.innerHTML = (j.gratuit_reste != null ? j.gratuit_reste + ' rédaction' + (j.gratuit_reste > 1 ? 's' : '') + ' offerte' + (j.gratuit_reste > 1 ? 's' : '') + ' aujourd\'hui sur cet appareil. ' : '') + 'Sans limite et sans pub avec <a href="/compte/">le compte complet</a> (9,99 € pour 1 an, sans abonnement).';
      else if (!(j.paye && j.reste > 0)) {
        info2.innerHTML = '';
        var t = j.plein ? 'Les rédactions offertes du jour sont toutes utilisées sur le site.' : 'Vos 2 rédactions offertes du jour sont utilisées sur cet appareil.';
        msg.innerHTML = (apres ? msg.textContent + ' ' : '') + t + ' Revenez demain, ou passez au <a href="/compte/">compte PDF Démarches</a> pour l\'IA sans limite (9,99 € pour 1 an, sans abonnement). Le modèle à remplir vous-même reste disponible.';
      }
    }
    function okText() { return ta.value.trim().length >= 20; }
    iaCheck().then(function (j) { state(j); });
    try { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { hit('vue'); io.disconnect(); } }); setTimeout(function () { io.observe(box); }, 0); } catch (e) { hit('vue'); }
    var tape = false; ta.addEventListener('input', function () { if (!tape) { tape = true; hit('saisie'); } });
    btn.onclick = function () {
      if (!okText()) { msg.textContent = 'Racontez votre situation en quelques phrases.'; ta.focus(); return; }
      if (ok) write();
    };
    return box;
  }

  /* ---------- formulaire ---------- */

  /* ---------- 10 déc 2026 (Jeremy) : envoi en recommandé avec avis de réception, 12,99 € TTC ---------- */
  var RECO_API = 'https://txvrlvcxfnylnrpdrxtt.supabase.co/functions/v1/dm-recommande', RECO_PAY = 'https://jeremstyke.gumroad.com/l/recommande';
  function rhit(t) { try { window.dmHit && window.dmHit('pdf', 'reco:' + t); } catch (e) {} }
  function recoBox(blob, M, d, signed) {
    rhit('vu');
    var b = el('div', { class: 'reco' });
    b.innerHTML = '<style>.reco{margin:18px 0 4px;padding:16px 18px;border:2px solid #17633C;border-radius:14px;background:#F1F8F3}.reco h3{margin:0 0 6px;font-size:1.12rem}.reco p{margin:0 0 10px}.reco label{display:block;margin:0 0 10px}.reco input[type=email]{width:100%;padding:10px;border:1px solid #c9d1de;border-radius:10px;font:inherit}.reco .ck{display:flex;gap:8px;align-items:flex-start;font-size:.95rem}.reco .ck input{appearance:auto;-webkit-appearance:checkbox;display:inline-block;opacity:1;position:static;width:22px;height:22px;flex:0 0 22px;margin:2px 0 0;accent-color:#17633C}.reco button{width:100%;padding:13px;border:0;border-radius:12px;background:#17633C;color:#fff;font-family:inherit;font-weight:700;font-size:1.08rem;cursor:pointer}.reco button[disabled]{opacity:.6}.reco .msg{margin:10px 0 0;font-weight:600}</style>'
      + '<h3>📮 Pas le temps d\'aller à la poste ?</h3>'
      + '<p>On envoie cette lettre pour vous en <b>recommandé avec avis de réception</b>, sous 1 jour ouvré. <b>12,99 € TTC</b> tout compris (impression, enveloppe, affranchissement). Vous recevez le numéro de suivi par e-mail.</p>';
    var em = el('input', { type: 'email', autocomplete: 'email', placeholder: 'votre@email.fr', 'aria-label': 'Votre e-mail' });
    var l1 = el('label', {}, 'Votre e-mail (pour le suivi) :'); l1.appendChild(em); b.appendChild(l1);
    var ck = el('input', { type: 'checkbox' }), l2 = el('label', { class: 'ck' }); l2.appendChild(ck);
    l2.appendChild(el('span', {}, 'J\'ai vérifié la lettre et les adresses. Elle sera envoyée telle quelle. Une fois postée, l\'envoi ne peut plus être annulé ni remboursé.'));
    b.appendChild(l2);
    var go = el('button', { type: 'button' }, 'Envoyer en recommandé : 12,99 €'), msg = el('p', { class: 'msg' });
    b.appendChild(go); b.appendChild(msg);
    if (!/\b\d{5}\b/.test((d.to || []).join(' '))) msg.innerHTML = '🏠 Pour un envoi en recommandé, la lettre doit contenir l\'<b>adresse postale complète du destinataire</b> (avec le code postal).';
    else if (!signed) msg.innerHTML = '✍️ Pensez à <b>signer la lettre</b> dans le cadre « Signature » ci-dessus, puis recréez le PDF : une lettre recommandée doit être signée.';
    go.onclick = function () {
      if (!signed) { msg.innerHTML = '✍️ Signez d\'abord la lettre dans le cadre « Signature » ci-dessus, puis cliquez à nouveau sur « Créer le PDF ».'; return; }
      if (!/\b\d{5}\b/.test((d.to || []).join(' '))) { msg.innerHTML = '🏠 L\'<b>adresse postale complète du destinataire</b> (avec le code postal) manque dans la lettre. Ajoutez-la dans le formulaire ci-dessus, puis recréez le PDF.'; return; }
      var e = em.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { msg.textContent = 'Indiquez une adresse e-mail valide.'; em.focus(); return; }
      if (!ck.checked) { msg.textContent = 'Cochez la case pour confirmer que la lettre est prête.'; return; }
      go.disabled = true; msg.textContent = '⏳ Préparation de votre envoi...'; rhit('clic');
      var fr = new FileReader();
      fr.onload = function () {
        fetch(RECO_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'creer', email: e, modele: M.name, page: location.pathname, exp: (d.from || []).join('\n'), dest: (d.to || []).join('\n'), pdf: String(fr.result).split(',')[1] }) })
          .then(function (r) { return r.json(); }).then(function (j) {
            if (!j || !j.id) throw 0;
            rhit('ok'); try { localStorage.setItem('dm_reco_last', j.id); } catch (x) {}
            msg.textContent = '✅ Lettre enregistrée. Ouverture du paiement...';
            location.href = RECO_PAY + '?wanted=true&email=' + encodeURIComponent(e) + '&commande=' + j.id;
          }).catch(function () { go.disabled = false; msg.textContent = '❌ L\'envoi n\'a pas pu être préparé. Réessayez dans un instant.'; });
      };
      fr.readAsDataURL(blob);
    };
    return b;
  }
  function mount(root) {
    var key = root.getAttribute('data-form'), M = F[key], vals = {}, iaObj = null, iaUsed = false;
    // 10 déc 2026 (Jeremy) : pages « Résilier [marque] » : champs pré-remplis via data-pre (JSON)
    var pre = {}; try { pre = JSON.parse(root.getAttribute('data-pre') || '{}'); } catch (e) {}
    var iaEdit = el('textarea', { class: 'ia-edit', rows: '12', 'aria-label': 'Texte de la lettre rédigée par l\'IA' });
    iaEdit.addEventListener('input', function () { lsSet('dm_ia_txt_' + key, { o: iaObj, t: iaEdit.value }); preview(); });
    function D() { var d = M.doc(vals); if (iaObj !== null) { if (iaObj) d.object = 'Objet : ' + iaObj; d.body = iaEdit.value.split(/\n\s*\n/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean); } return d; }
    var form = el('div', { class: 'fgrid' });
    M.fields.forEach(function (f) {
      var id = 'f_' + f[0], lab = el('label', { class: 'ff', for: id }, '<span>' + esc(f[1]) + '</span>'), inp;
      if (f[2] === 'select') { inp = el('select', { id: id }); f[3].forEach(function (o) { inp.appendChild(el('option', { value: o }, esc(o))); }); vals[f[0]] = f[3][0]; }
      else if (f[2] === 'textarea') { inp = el('textarea', { id: id, rows: /^(motif|objet|acte|situation|raison|urgence)$/.test(f[0]) ? '4' : '2' }); if (f[4]) inp.placeholder = f[4]; }
      else { inp = el('input', { id: id, type: f[2] }); if (f[4]) inp.placeholder = f[4]; }
      var sv = lsGet('dm_form_' + key); if (sv && sv[f[0]] != null && f[2] !== 'select') { inp.value = sv[f[0]]; vals[f[0]] = sv[f[0]]; } else if (sv && sv[f[0]] != null) { inp.value = sv[f[0]]; vals[f[0]] = inp.value; }
      if (pre[f[0]] != null) { inp.value = pre[f[0]]; vals[f[0]] = pre[f[0]]; }
      inp.addEventListener('input', function () { vals[f[0]] = inp.value; lsSet('dm_form_' + key, vals); preview(); });
      lab.appendChild(inp); form.appendChild(lab);
    });
    var padW = el('div', { class: 'ff' }, '<span>Signature (facultatif) : signez avec le doigt ou la souris, ou laissez vide pour signer à la main après impression</span>');
    var c = el('canvas', { class: 'pad', width: '600', height: '200' }); padW.appendChild(c);
    var clr = el('button', { type: 'button', class: 'pad-clear' }, 'Effacer la signature'); padW.appendChild(clr);
    var x = c.getContext('2d'), drawing = false, has = false; x.lineWidth = 3.2; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#10204a';
    function pt(e) { var r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; }
    c.addEventListener('pointerdown', function (e) { drawing = has = true; c.setPointerCapture(e.pointerId); var p = pt(e); x.beginPath(); x.moveTo(p[0], p[1]); e.preventDefault(); });
    c.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); x.lineTo(p[0], p[1]); x.stroke(); e.preventDefault(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { c.addEventListener(ev, function () { drawing = false; }); });
    clr.onclick = function () { x.clearRect(0, 0, c.width, c.height); has = false; };
    var pv = el('div', { class: 'preview', 'aria-label': 'Aperçu' });
    var go = el('button', { type: 'button', class: 'go' }, 'Créer le PDF');
    var out = el('div', { class: 'results' });
    root.innerHTML = '';
    var iaB = iaBlock(key, M, vals, function (obj, paras) { if (key === 'honneur') { var fo = root.querySelector('#f_objet'); fo.value = paras.join('\n'); vals.objet = fo.value; lsSet('dm_form_' + key, vals); iaUsed = true; preview(); fo.scrollIntoView({ block: 'center' }); return; } iaObj = obj || ''; iaEdit.value = paras.join('\n\n'); lsSet('dm_ia_txt_' + key, { o: iaObj, t: iaEdit.value }); if (!iaEdit.parentNode) iaB.appendChild(iaEdit); preview(); });
    // 7 déc 2026 (Jeremy) : le bloc IA passe AVANT le formulaire (il était tout en bas, personne ne l'utilisait). Le formulaire reste juste en dessous pour les coordonnées.
    if (iaB) { root.appendChild(iaB); var st = key === 'honneur' ? null : lsGet('dm_ia_txt_' + key); if (st && st.t) { iaObj = st.o || ''; iaEdit.value = st.t; iaB.appendChild(iaEdit); } root.appendChild(el('p', { class: 'pv-h', style: 'margin-top:18px' }, '<b>Vos coordonnées et celles du destinataire</b> (ou remplissez toute la lettre vous-même) :')); }
    root.appendChild(form);
    root.appendChild(padW); root.appendChild(el('p', { class: 'pv-h' }, '<b>Aperçu</b>')); root.appendChild(pv); root.appendChild(go); root.appendChild(out);
    root.appendChild(el('p', { class: 'privacy' }, '🔒 Rien n\'est envoyé sur Internet : le document est créé sur votre appareil.'));
    function preview() {
      var d = D(), h = '';
      if (d.from) h += '<p>' + d.from.map(esc).join('<br>') + '</p>';
      if (d.to) h += '<p class="pv-to">' + d.to.map(esc).join('<br>') + '</p>';
      if (d.title) h += '<p class="pv-title">' + esc(d.title) + '</p>';
      if (d.object) h += '<p><b>' + esc(d.object) + '</b></p>';
      h += d.body.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('');
      h += '<p>Fait à ' + esc(d.place) + ', le ' + today() + '.</p><p>Signature :</p>';
      pv.innerHTML = h;
    }
    go.onclick = function () {
      go.disabled = true; out.innerHTML = '<p class="status">⏳ Création du PDF...</p>';
      (has ? new Promise(function (r) { c.toBlob(r, 'image/png'); }) : Promise.resolve(null)).then(function (sig) { return build(D(), sig); }).then(function (bytes) {
        if (iaObj !== null || iaUsed) { try { window.dmHit && window.dmHit('pdf', 'courrier-ia:pdf:' + M.name); } catch (e) {} }
        var blob = new Blob([bytes], { type: 'application/pdf' }), name = M.name + '.pdf';
        out.innerHTML = '';
        var box = el('div', { class: 'res ok' }, '<p class="badge">✅ Votre document est prêt</p>');
        var row = el('div', { class: 'row' }), a = el('a', { class: 'dl', href: URL.createObjectURL(blob), download: name }, 'Télécharger le PDF');
        row.appendChild(el('input', { type: 'text', value: name, readonly: 'readonly', 'aria-label': 'Nom du fichier' })); row.appendChild(a); box.appendChild(row);
        box.appendChild(el('p', { class: 'note' }, has ? 'Signature ajoutée. Si l\'organisme exige une signature à la main, imprimez le document et signez-le.' : 'Imprimez le document et signez-le à la main, ou revenez dessiner votre signature ci-dessus.'));
        if (window.PDFDemDocs) {
          // 28 nov 2026 (Jeremy) : gardé automatiquement dans Mes documents
          var kept = el('p', { class: 'kept' }, '⏳ Enregistrement dans Mes documents...'); box.appendChild(kept);
          window.PDFDemDocs.add(name, blob).then(function () { kept.innerHTML = '✓ Gardé dans <a href="' + HOME + 'mes-documents/">Mes documents</a> et dans votre compte, chiffré avec votre clé secrète.'; }).catch(function (e) { if (e && e.compte) kept.innerHTML = window.PDFDemDocs.MSG; else kept.textContent = 'Ce navigateur ne permet pas de garder le document : téléchargez-le.'; });
        }
        // 10 déc 2026 : compté pour chaque lettre créée (compteur public), même sans Mes documents
        try { window.dmHit && window.dmHit('pdf', 'modele:' + M.name); } catch (e) {}
        // 10 déc 2026 (Jeremy) : envoi en recommandé avec AR, 12,99 € TTC (Gumroad), pour les lettres.
        /* 11 déc 2026 (Jeremy) : envoi en recommandé payant retiré */
        out.appendChild(box);
      }).catch(function (e) { console.error(e); out.innerHTML = '<p class="status">❌ Le PDF n\'a pas pu être créé. Réessayez.</p>'; }).then(function () { go.disabled = false; });
    };
    preview();
  }
  document.querySelectorAll('[data-form]').forEach(mount);
})();
