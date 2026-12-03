# Reprise du Grand Jury du Canapé

Point de situation au 3 décembre 2026. La soirée est prévue le 12 décembre 2026.

## Configuration de la soirée

- Le commit initial de l’application est `0c57b1c` sur `main`. Le remote `origin` pointe vers le dépôt [nstopastuces-sys/missfrance](https://github.com/nstopastuces-sys/missfrance).
- La télévision est réservée à l’élection en direct sur TF1. Sur l’ordinateur, l’organisateur pilote la partie dans **Soirée** et présente les résultats dans **QR et classements**. Les invités scannent le QR code et votent sur leurs téléphones via le même Wi‑Fi. [Déroulement de la partie](README.md#piloter-la-partie)
- La partie de la soirée est configurée en mode `local` sur le port 3000. Le fichier `.env.local`, ignoré par Git, contient le code administrateur et l’adresse `APP_URL` utilisée par le QR code. Les données sont conservées dans `.data/soiree`.
- Les 31 candidates disposent chacune de quatre photos, soit 124 images stockées sur le PC. Depuis le bulletin, l’icône appareil photo ouvre la galerie. Dans **Candidates**, l’organisateur peut ajouter ou retirer des photos et remplacer la photo principale. Les deux premières photos officielles sont créditées à Benjamin Decoin / SIPA / TF1. [TF1+](https://www.tf1.fr/tf1/miss-france/news/miss-france-2027-decouvrez-les-portraits-des-31-candidates-regionales-a-lelection-35388753.html) · [Puremédias](https://www.ozap.com/diapo/miss-france-2027-decouvrez-les-photos-officielles-des-31-candidates/658086) · [Le Figaro](https://photo.lefigaro.fr/programme-tv/miss-france/miss-france-2027-photos-individuelles-officielles-des-31-candidates-20261116)
- Les 62 photos ajoutées ensuite proviennent de publications Instagram publiques, de portraits repris par RTL et de deux articles sur les élections régionales. Le fichier local `.data/soiree/galerie-sources-complement-2026-12-03.json` conserve les liens et crédits par photo. [Publications Instagram recensées par Aufeminin](https://www.aufeminin.com/culture/tele-dvd/miss-france-2027-on-connait-toutes-les-31-candidates-quelle-miss-regionale-va-succeder-a-hinaupoko-deveze-photos-2854921.html) · [RTL](https://www.rtl.fr/culture/medias-people/en-images-miss-france-2027-decouvrez-les-31-candidates-regionales-7900677619) · [Le Figaro](https://tvmag.lefigaro.fr/programme-tv/miss-france/miss-france-2027-apres-trois-tentatives-solene-videau-remporte-le-titre-de-miss-aquitaine-2026-20260516) · [L’Effervescent](https://www.leffervescent.net/portraits/miss-auvergne-2026-jai-envie-de-me-challenger-et-de-me-donner-un-nouvel-objectif/)
- Pour jouer à distance si le besoin se confirme, le code prévoit Vercel avec Upstash Redis. La configuration et les étapes de déploiement figurent dans le [README](README.md#héberger-à-distance-avec-vercel-et-upstash).

## Dernières vérifications

- Les neuf tests automatisés et le build de production, contrôle TypeScript compris, ont réussi le 3 décembre. Les 124 photos ont été vérifiées via le jeu et représentent environ 5,6 Mio au total. L’accueil et la connexion administrateur avaient également été vérifiés dans la démo.
- La répétition en mode Wi‑Fi a vérifié l’invitation, le vote, l’import d’un portrait, la clôture, les finalistes, le résultat final, l’export CSV et la réinitialisation. Un second essai a vérifié dans **QR et classements** le QR code, la mise à jour du nombre de votes, le classement provisoire à 15 points pour cinq finalistes trouvées, le podium à 33 points après révélation et le retour aux pronostics ouverts après réinitialisation. Les essais ont utilisé des données de test et des profils mobile et bureau dans Chrome.
- Les 30 votes simultanés du test local ont tous été enregistrés.

## Avant la soirée

1. Sur le réseau prévu pour la soirée, comparer l’adresse Wi‑Fi de l’ordinateur à `APP_URL` dans `.env.local`. Corriger l’URL si l’adresse a changé. Lancer ou relancer le serveur si nécessaire avec `npm.cmd run start:lan`.
2. Dans `/admin`, ajouter un pseudo d’essai dans **Participants**. Ouvrir **QR et classements**, scanner le QR code avec un téléphone sur le même Wi‑Fi et remettre un pronostic.
3. Depuis **Soirée**, clôturer les votes, annoncer les finalistes, enregistrer le résultat officiel puis le révéler. Vérifier l’affichage à chaque étape dans **QR et classements**.
4. Après l’essai, utiliser **Réinitialiser** dans **Soirée** et supprimer le pseudo d’essai. Ajouter les pseudos définitifs dans **Participants**.
