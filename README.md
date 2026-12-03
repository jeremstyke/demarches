<div align="center">

<a href="https://pdfdemarches.fr"><img src="docs/og/accueil.png" alt="PDF Démarches" width="720"></a>

# PDF Démarches

**Toutes vos démarches administratives au même endroit. Gratuit, sans inscription, sans tracas.**

[**pdfdemarches.fr**](https://pdfdemarches.fr) · [Mon dossier](https://pdfdemarches.fr/mon-dossier/) · [Comprendre un courrier](https://pdfdemarches.fr/comprendre-un-courrier/) · [Préparer mon dossier](https://pdfdemarches.fr/pack/) · [Modèles de lettres](https://pdfdemarches.fr/modeles/)

![Gratuit](https://img.shields.io/badge/prix-gratuit-17784A)
![Sans inscription](https://img.shields.io/badge/inscription-facultative-1f4fd1)
![Fichiers traités sur l'appareil](https://img.shields.io/badge/fichiers-restent%20sur%20l'appareil-172033)
![Fait en France](https://img.shields.io/badge/fait%20en-France-E8C77C)

</div>

---

## Le problème

Un courrier de la CAF qu'on ne comprend pas. Une photo d'iPhone refusée par l'ANTS. Un PDF trop lourd pour France Travail. Une date limite de recours oubliée. Un dossier MDPH à monter pour un parent.

Les démarches en ligne se ressemblent toutes : **les bonnes pièces, au bon format, avant la bonne date.** PDF Démarches s'occupe de tout ça.

## Ce que fait le site

### 📌 Mon dossier, le cœur du site
Le suivi de toutes vos démarches en cours, en un seul endroit.
- **9 dossiers guidés** étape par étape : APL, MDPH, carte d'identité ou passeport, carte grise, France Travail, recours CAF, logement social, retraite, déménagement.
- **Dates limites** avec compte à rebours, et **rappels** dans l'agenda du téléphone ou **par e-mail** (3 jours avant et la veille).
- **Espace famille** : une liste par proche (un parent âgé, un enfant...).
- **Synchronisation chiffrée** entre téléphone et ordinateur avec un compte gratuit.

### 📩 Comprendre un courrier
On photographie le courrier, l'IA explique en mots simples ce qui est demandé, pour quand, et propose une réponse prête à envoyer. Un clic l'ajoute à Mon dossier avec sa date limite.

### 🗂️ Préparer mon dossier
La liste des pièces pour chaque démarche, chaque fichier converti, renommé et réduit à la taille acceptée par l'organisme, le tout dans un ZIP prêt à déposer.

### 🧰 Outils PDF et photo
Compresser un PDF (à 100 Ko, 500 Ko, 1 Mo...), photo en PDF, HEIC en JPG, fusionner, séparer, scanner un document avec le téléphone. **Tout se fait dans le navigateur : les fichiers ne quittent jamais l'appareil.**

### ✍️ Et aussi
- **22 modèles de lettres** à remplir : recours CAF et CPAM, remise de dette, préavis, attestation sur l'honneur...
- **10 calculateurs** : délai de recours, préavis de logement, indemnité de licenciement, salaire brut en net...
- **84 guides** pratiques et des pages dédiées à chaque organisme : CAF, ANTS, impôts, Ameli, France Travail, MDPH, MSA, URSSAF, retraite...
- **Créateur de CV** et lettre de motivation, gratuits.
- **Envoi de documents** par lien sécurisé et **Mes documents**, un coffre chiffré.

## Vos données restent les vôtres

| | |
|---|---|
| 📱 **Fichiers** | Réduits, convertis et assemblés **sur votre appareil**. Rien n'est envoyé sur Internet. |
| 🔐 **Compte** | Facultatif. Les documents gardés sont **chiffrés de bout en bout** avec votre clé secrète : nous ne pouvons pas les lire. |
| 📅 **Mon dossier** | Gardé dans votre navigateur. Avec un compte, synchronisé sous forme chiffrée. |
| ✉️ **Rappels e-mail** | Sur demande seulement, avec confirmation. L'adresse est effacée après la date limite, ou en un clic. |
| 🗑️ **RGPD** | Suppression du compte et de toutes les données en un clic, depuis l'espace compte. |

## Gratuit, vraiment

Tous les outils, Mon dossier, les rappels, les modèles et les guides sont gratuits. L'IA est offerte 2 fois par jour.

Le **compte complet** (9,99 € TTC pour 1 an, payé une seule fois, **sans abonnement ni renouvellement automatique**) ajoute l'IA sans limite et retire la publicité.

## Sous le capot

| Partie | Technologie |
|---|---|
| Site | HTML, CSS et JavaScript sans framework, pages statiques, hébergé sur GitHub Pages |
| Traitement des fichiers | [pdf-lib](https://pdf-lib.js.org), [PDF.js](https://mozilla.github.io/pdf.js/), [JSZip](https://stuk.github.io/jszip/), heic2any, dans le navigateur |
| Serveur | Fonctions Supabase Edge (Deno) et base Postgres |
| Chiffrement | Web Crypto (AES-GCM 256 bits, clé dérivée par PBKDF2) |
| E-mails | Resend |
| Paiement | Gumroad |

```
docs/       le site publié (pdfdemarches.fr)
backend/    fonctions serveur (rappels par e-mail, compte annuel)
```

Aucune étape de compilation : chaque page est un fichier HTML autonome, rapide à charger, même sur un vieux téléphone.

## Contact

Une question, une démarche à ajouter, un bug ? Écrivez à **contact@cvlibre.com**.

<div align="center">

Fait avec soin en Isère par **Jérémy Dacier-Jury**.

<sub>Site indépendant, non affilié aux administrations citées. Les informations sont vérifiées sur les sites officiels, mais seul l'organisme concerné fait foi.</sub>

</div>
