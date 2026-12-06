// Diagnostic Logement : modèle commun des e-mails (5 déc 2026, Jeremy : « fais des jolis e-mails »).
// Mise en page en tableaux et styles en ligne, pour un rendu correct dans Gmail, Outlook et sur téléphone.
export const SITE = "https://diagnostic-logement.fr";
export const esc = (s: unknown) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ENCRE = "#14262B", VERT = "#0B6E5C", GRIS = "#56686D", FOND = "#F4F7F6", LIGNE = "#D9E2E0";
const ECHELLE = ["#00824A", "#4BA84A", "#B6CF3E", "#F2E52B", "#F5B52A", "#EC7A23", "#D7261E"];

export function bouton(texte: string, url: string, couleur = VERT) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 6px"><tr><td style="background:${couleur};border-radius:10px"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;color:#ffffff;font:700 16px Arial,Helvetica,sans-serif;text-decoration:none;border-radius:10px">${esc(texte)}</a></td></tr></table>`;
}
export function fiche(lignes: [string, unknown][]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border:1px solid ${LIGNE};border-radius:12px;margin:16px 0;border-collapse:separate">${lignes.filter(([, v]) => v !== undefined && v !== null && String(v) !== "").map(([k, v], i) => `<tr><td style="padding:10px 14px;${i ? `border-top:1px solid ${LIGNE};` : ""}color:${GRIS};font:14px Arial,Helvetica,sans-serif;width:38%;vertical-align:top">${esc(k)}</td><td style="padding:10px 14px;${i ? `border-top:1px solid ${LIGNE};` : ""}color:${ENCRE};font:700 15px Arial,Helvetica,sans-serif;vertical-align:top">${esc(v)}</td></tr>`).join("")}</table>`;
}
export function encadre(html: string, couleur = VERT, fond = "#E4F2EE") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:16px 0"><tr><td style="background:${fond};border-left:5px solid ${couleur};border-radius:8px;padding:14px 16px;color:${ENCRE};font:15px/1.55 Arial,Helvetica,sans-serif">${html}</td></tr></table>`;
}
export function p(html: string) { return `<p style="margin:0 0 14px;color:${ENCRE};font:16px/1.6 Arial,Helvetica,sans-serif">${html}</p>`; }

// Page complète : bandeau avec l'étiquette énergie, titre, contenu, pied de page.
export function mail(o: { apercu: string; titre: string; corps: string; pied?: string }) {
  const barres = ECHELLE.map((c, i) => `<td style="padding:0 0 3px"><div style="height:4px;width:${12 + i * 3}px;background:${c};border-radius:2px;font-size:0;line-height:0">&nbsp;</div></td>`).map((td) => `<tr>${td}</tr>`).join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.titre)}</title></head>
<body style="margin:0;padding:0;background:${FOND}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.apercu)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:${FOND}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px">
<tr><td style="padding:0 4px 14px"><a href="${SITE}/" style="text-decoration:none"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:middle;padding-right:10px"><table role="presentation" cellpadding="0" cellspacing="0">${barres}</table></td><td style="vertical-align:middle;color:${ENCRE};font:800 19px Arial,Helvetica,sans-serif">Diagnostic Logement</td></tr></table></a></td></tr>
<tr><td style="background:#ffffff;border:1px solid ${LIGNE};border-radius:16px;padding:28px 26px">
<h1 style="margin:0 0 16px;color:${ENCRE};font:800 23px/1.25 Arial,Helvetica,sans-serif">${esc(o.titre)}</h1>
${o.corps}
</td></tr>
<tr><td style="padding:16px 8px;color:${GRIS};font:13px/1.5 Arial,Helvetica,sans-serif;text-align:center">${o.pied || ""}${o.pied ? "<br>" : ""}Diagnostic Logement · <a href="${SITE}/" style="color:${GRIS}">Le site</a> · <a href="${SITE}/confidentialite/" style="color:${GRIS}">Confidentialité</a><br>Site indépendant de mise en relation avec des diagnostiqueurs certifiés et vérifiés.</td></tr>
</table></td></tr></table></body></html>`;
}

const LIB: Record<string, string> = { vente: "Vente", location: "Location", autre: "Autre projet", appartement: "Appartement", maison: "Maison", avant1949: "Avant 1949", "1949-1997": "De 1949 à juin 1997", apres1997: "Après juillet 1997", nsp: "Année inconnue", urgent: "Le plus vite possible", "15j": "Sous 15 jours", "1mois": "Dans le mois", info: "Se renseigne", tous: "Tous les obligatoires", dpe: "DPE", audit: "Audit énergétique", amiante: "Amiante", plomb: "Plomb", elec: "Électricité", gaz: "Gaz", termites: "Termites", carrez: "Carrez ou Boutin" };
export const lib = (x: unknown) => LIB[String(x)] || String(x ?? "");

// --- Les e-mails du site ---
export function mailCode(code: string) {
  return mail({ apercu: `Votre code : ${code}`, titre: "Votre code de connexion", corps: p("Voici votre code pour accéder à votre espace diagnostiqueur :") +
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td style="background:${FOND};border:1px dashed ${VERT};border-radius:12px;padding:14px 26px;color:${ENCRE};font:800 34px 'Courier New',monospace;letter-spacing:8px">${esc(code)}</td></tr></table>` +
    p(`Il est valable <b>15 minutes</b>. Si vous n'avez rien demandé, ignorez simplement ce message.`) });
}
export function mailAlerte(d: any, dist: number | null) {
  const ou = `${lib(d.type)} de ${d.surface} m² à ${d.ville}`;
  return mail({ apercu: `${ou}${dist != null ? `, à ${dist} km de chez vous` : ""}. Partagée entre 3 diagnostiqueurs au maximum.`, titre: dist != null ? `Nouvelle demande à ${dist} km de chez vous` : "Nouvelle demande dans votre secteur",
    corps: p("Un particulier vient de demander des devis près de chez vous :") +
      fiche([["Logement", `${lib(d.type)} de ${d.surface} m²`], ["Commune", `${d.ville} (${d.cp})`], ["Distance", dist != null ? `${dist} km de votre base` : ""], ["Projet", lib(d.op)], ["Construction", lib(d.annee)], ["Diagnostics", (d.diags || []).map(lib).join(", ") || "Non précisé"], ["Délai", lib(d.delai)]]) +
      encadre("<b>Soyez parmi les premiers :</b> cette demande ne sera transmise qu'à 3 diagnostiqueurs au maximum.") +
      bouton("Voir la demande", `${SITE}/espace-pro/`),
    pied: "Vous recevez cet e-mail car votre zone d'intervention couvre cette commune. Modifiez-la depuis votre espace pro." });
}
export function mailActive(nom: string, credits: number) {
  return mail({ apercu: "Votre numéro de certification est vérifié : vous pouvez recevoir des demandes.", titre: "Votre compte est activé",
    corps: p(`Bonjour ${esc(nom)},`) + encadre("&#10003; <b>Numéro de certification vérifié</b> dans l'annuaire officiel des diagnostiqueurs certifiés.") +
      p(`Vous recevrez désormais un e-mail à chaque nouvelle demande de devis dans votre zone. Vous avez <b>${credits} contact${credits > 1 ? "s" : ""} client${credits > 1 ? "s" : ""} offert${credits > 1 ? "s" : ""}</b> : chacun débloque les coordonnées complètes d'un client de votre secteur.`) +
      bouton("Ouvrir mon espace", `${SITE}/espace-pro/`) });
}
export function mailRefus() {
  return mail({ apercu: "Votre numéro de certification n'a pas pu être vérifié.", titre: "Vérification de votre inscription",
    corps: p("Bonjour,") + encadre("Nous n'avons pas pu vérifier votre numéro de certification dans l'annuaire officiel des diagnostiqueurs certifiés.", "#B3261E", "#FDECEA") +
      p("Vérifiez votre numéro dans votre espace : une nouvelle vérification sera lancée automatiquement. Si vous pensez qu'il s'agit d'une erreur, répondez simplement à ce message.") + bouton("Corriger mon numéro", `${SITE}/espace-pro/`) });
}
// 5 déc 2026 : solution de secours quand aucun diagnostiqueur validé ne couvre la commune. Le client est prévenu honnêtement,
// Jeremy reçoit une alerte rouge et cherche lui-même 2 ou 3 diagnostiqueurs du secteur (qui s'inscrivent pour voir le contact).
export function mailClientSansPro(d: any) {
  return mail({ apercu: "Nous cherchons un diagnostiqueur vérifié dans votre secteur.", titre: "Votre demande de devis est bien reçue",
    corps: p(`Bonjour ${esc(d.nom)},`) + p("Merci pour votre demande. Voici ce que nous avons reçu :") +
      fiche([["Logement", `${lib(d.type)} de ${d.surface} m²`], ["Commune", `${d.ville} (${d.cp})`], ["Projet", lib(d.op)], ["Diagnostics", (d.diags || []).map(lib).join(", ") || "Non précisé"], ["Délai", lib(d.delai)]]) +
      p(`<b>La suite :</b> le service vient d'ouvrir et aucun diagnostiqueur vérifié n'est encore inscrit tout près de ${esc(d.ville)}. Nous contactons dès maintenant des diagnostiqueurs certifiés de votre secteur. Dès que l'un d'eux est vérifié, il vous appelle ou vous écrit avec son devis, en général sous 48 heures.`) +
      encadre(`Votre demande est urgente ? Vous pouvez aussi chercher un diagnostiqueur certifié dans <a href="https://diagnostiqueurs.din.developpement-durable.gouv.fr/" style="color:inherit">l'annuaire officiel du ministère</a>, en indiquant votre commune.`) +
      bouton("Vérifier mes diagnostics", `${SITE}/validite-diagnostics/`) + (d.annuler ? p(`Vous avez trouvé un diagnostiqueur ou changé d'avis ? <a href="${d.annuler}" style="color:inherit">Annuler ma demande</a>`) : ""),
    pied: "Vous avez reçu cet e-mail suite à votre demande de devis. Pour faire supprimer vos données, répondez à ce message." });
}
export function mailClient(d: any) {
  return mail({ apercu: "Des diagnostiqueurs vérifiés de votre secteur vont vous contacter.", titre: "Votre demande de devis est bien envoyée",
    corps: p(`Bonjour ${esc(d.nom)},`) + p("Merci pour votre demande. Voici ce que nous avons transmis :") +
      fiche([["Logement", `${lib(d.type)} de ${d.surface} m²`], ["Commune", `${d.ville} (${d.cp})`], ["Projet", lib(d.op)], ["Diagnostics", (d.diags || []).map(lib).join(", ") || "Non précisé"], ["Délai", lib(d.delai)]]) +
      p("<b>La suite :</b> jusqu'à 3 diagnostiqueurs certifiés de votre secteur vont vous appeler ou vous écrire avec leur devis, en général sous 48 heures. Chacun a été vérifié dans l'annuaire officiel des diagnostiqueurs certifiés. Vous restez libre de choisir, sans engagement.") +
      encadre("En attendant, vérifiez si certains de vos diagnostics sont encore valables : inutile de payer deux fois.") + bouton("Vérifier mes diagnostics", `${SITE}/validite-diagnostics/`) + (d.annuler ? p(`Vous avez trouvé un diagnostiqueur ou changé d'avis ? <a href="${d.annuler}" style="color:inherit">Annuler ma demande</a>`) : ""),
    pied: "Vous avez reçu cet e-mail suite à votre demande de devis. Pour faire supprimer vos données, répondez à ce message." });
}
export function mailJeremyDevis(d: any, nbPros: number) {
  return mail({ apercu: `${d.ville} (${d.cp}), ${lib(d.type)} ${d.surface} m²`, titre: nbPros ? "Nouvelle demande de devis" : "⚠️ Demande sans diagnostiqueur",
    corps: (nbPros ? "" : encadre("<b>Aucun diagnostiqueur validé ne couvre cette commune.</b> Le client a été prévenu (réponse sous 48 heures). Appelle 2 ou 3 diagnostiqueurs du secteur : « J'ai un client à " + esc(d.ville) + " pour un " + esc((d.diags || []).map(lib).join(", ") || "diagnostic") + ". Inscrivez-vous gratuitement sur diagnostic-logement.fr, vos 3 premiers contacts sont offerts. » Dès qu'un pro est validé et que sa zone couvre la commune, il voit la demande dans son espace.", "#D7261E", "#FDECEA")) + fiche([["Projet", lib(d.op)], ["Logement", `${lib(d.type)} de ${d.surface} m²`], ["Commune", `${d.ville} (${d.cp})`], ["Construction", lib(d.annee)], ["Diagnostics", (d.diags || []).map(lib).join(", ") || "Non précisé"], ["Délai", lib(d.delai)], ["Nom", d.nom], ["Téléphone", d.tel], ["E-mail", d.email], ["Précisions", d.message], ["Pros prévenus", String(nbPros)]]) });
}
export function mailJeremyPro(pro: any, valider: string, refuser: string, annuaire: string) {
  return mail({ apercu: `${pro.nom}, certification ${pro.certif}`, titre: "Diagnostiqueur à valider",
    corps: p("Un diagnostiqueur attend sa validation :") + fiche([["Nom", pro.nom], ["Entreprise", pro.entreprise], ["E-mail", pro.email], ["Téléphone", pro.tel], ["Certification", pro.certif], ["SIRET", pro.siret || "non indiqué"], ["Code partenaire", pro.code_partenaire || "aucun"], ["Zone", pro.zone], ["Pièces déposées", String(pro.nbPieces ?? 0) + " (attestation de certification et assurance demandées)"]]) +
      (pro.pieces ? p(`<a href="${esc(pro.pieces)}" style="color:${VERT}">Voir ses pièces justificatives</a> (vous recevrez aussi un e-mail quand les 2 pièces obligatoires seront arrivées).`) : "") +
      p(`Vérifiez son nom ou son numéro dans <a href="${esc(annuaire)}" style="color:${VERT}">l'annuaire officiel des diagnostiqueurs</a>, puis :`) +
      `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td>${bouton("Valider", valider)}</td><td style="padding-left:12px">${bouton("Refuser", refuser, "#B3261E")}</td></tr></table>` });
}
