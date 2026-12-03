# Le Grand Jury du Canapé · Miss France 2027

Jeu de pronostics familial pour le 12 décembre 2026. Chaque joueur choisit un pseudo préparé par l’organisation, classe cinq des 31 candidates et peut modifier son Top 5 jusqu’à la clôture. Le jeu est indépendant de l’organisation Miss France.

L’état de la version locale, les vérifications réalisées et les étapes restantes sont consignés dans le [point de reprise](REPRISE.md).

## Essayer la démo

Sur une installation sans configuration locale, le serveur de développement active la démo. Utilise Node.js 22.13 ou plus récent et npm. Sous Windows, remplace `npm` par `npm.cmd` si PowerShell bloque les scripts.

```sh
npm ci
npm run dev
```

- [Jouer](http://localhost:3000) avec un des quatre pseudonymes de démonstration. Deux pronostics sont déjà remplis.
- [Administrer](http://localhost:3000/admin) avec le code `demo-canape`. L’onglet **QR et classements** rassemble le QR code et les résultats affichés au fil du jeu.

Les données de démo persistent dans `.data/demo`. Pour tester un build de production en démo sur une installation dédiée, copier `.env.example` vers `.env.local` et conserver `GAME_MODE=demo`.

## Organiser la soirée sur le Wi‑Fi

La télévision est réservée à l’élection en direct sur TF1. L’ordinateur héberge le jeu et affiche le QR code et les classements depuis l’administration. Les invités votent sur leurs téléphones, connectés au même Wi‑Fi que l’ordinateur.

1. Créer `.env.local` à partir de `.env.example` s’il n’existe pas encore, puis définir `GAME_MODE=local`.
2. Définir un `ADMIN_CODE` propre à la soirée, de 12 caractères minimum, et un `SESSION_SECRET` d’au moins 32 caractères. La commande suivante génère un secret aléatoire à copier dans `.env.local`.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Trouver l’adresse IPv4 de l’ordinateur sur le Wi‑Fi, par exemple avec `ipconfig` sous Windows. Dans `.env.local`, définir `APP_URL` avec cette adresse et le port, par exemple `APP_URL=http://192.168.1.32:3000`. Si l’adresse change, modifier `APP_URL` et redémarrer le serveur pour actualiser le QR code.
4. Construire l’application puis lancer le serveur. Garder l’ordinateur et le serveur allumés pendant le jeu.

   ```sh
   npm run build
   npm run start:lan
   ```

5. Sur l’ordinateur, ajouter `/admin` à l’adresse `APP_URL` et se connecter avec `ADMIN_CODE`. Ouvrir **QR et classements**, puis tester le scan depuis un téléphone connecté au même Wi‑Fi.

Sous Windows, si le pare-feu demande une autorisation, autoriser Node.js sur le réseau privé. Certains Wi‑Fi invités isolent les appareils et empêchent le jeu de les joindre.

Le mode soirée démarre avec les 31 candidates du cahier des charges et aucun participant. Les données de la partie, y compris les pronostics et les portraits, sont enregistrées dans `.data/soiree`. Pour les sauvegarder, arrêter le serveur et copier ce dossier. Utiliser un seul processus serveur avec ce stockage sur disque.

## Préparer le jury

1. Dans **Participants**, ajouter les pseudos et avatars. Le QR commun et les liens individuels donnent accès au choix du pseudo. Le navigateur mémorise le choix au moyen d’un cookie.
2. Dans **Candidates**, ouvrir une fiche, choisir une photo JPEG, PNG ou WebP de 3 Mio maximum et cliquer sur **Ajouter à la galerie**. Depuis le bulletin, l’icône appareil photo ouvre la galerie. La photo principale illustre la carte de vote et les classements.

## Piloter la partie

Utiliser **Soirée** pour faire avancer la partie et **QR et classements** pour montrer les résultats sur le même ordinateur.

| Dans l’onglet **Soirée** | Dans l’onglet **QR et classements** |
| --- | --- |
| Laisser les pronostics ouverts pendant les votes. | QR code d’invitation et nombre de pronostics remis. |
| Cliquer sur **Clôturer les pronostics**. | Favorites du jury. |
| Sélectionner cinq candidates puis cliquer sur **Annoncer les cinq finalistes**. | Finalistes et classement provisoire. |
| **Enregistrer le résultat officiel**, puis cliquer sur **Révéler le grand résultat**. | Podium, Top 5 officiel et classement complet après la révélation. |

Le QR code reste accessible à chaque étape. Les votes peuvent être rouverts jusqu’à l’annonce des cinq finalistes. Le classement provisoire attribue 3 points par finaliste trouvée. Après la révélation, s’ajoutent 10 points pour la gagnante exacte et 2 pour chacune des dauphines au bon rang. Le maximum est de 33 points. Les scores égaux partagent leur rang.

Dans **Soirée**, **Exporter le CSV** est disponible à tout moment. **Réinitialiser** demande une confirmation, efface les pronostics et les résultats et conserve les participants et les portraits.

## Héberger à distance avec Vercel et Upstash

Vercel Hobby et Upstash Redis Free permettent d’héberger un jeu familial à distance dans leurs quotas. Le lien reste à partager avec les invités. Le choix du pseudo permet à quiconque disposant du lien de rejoindre le jeu.

1. Créer une base Redis au forfait **Free** dans Upstash. Copier l’URL REST et le jeton standard depuis sa console.
2. Importer le dépôt GitHub dans Vercel avec le préréglage Next.js.
3. Définir les variables ci-dessous dans les paramètres du projet Vercel. Utiliser une base et des secrets distincts si une prévisualisation doit pouvoir modifier des données.
4. Déployer. Une fois l’URL de production connue, définir `APP_URL` avec cette URL HTTPS et redéployer pour que les QR codes montrent le bon domaine.

| Variable | Valeur |
| --- | --- |
| `GAME_MODE` | `upstash` |
| `UPSTASH_REDIS_REST_URL` | URL REST HTTPS de la base |
| `UPSTASH_REDIS_REST_TOKEN` | Jeton standard, côté serveur |
| `ADMIN_CODE` | Code choisi, au moins 12 caractères |
| `SESSION_SECRET` | Chaîne aléatoire d’au moins 32 caractères |
| `APP_URL` | URL HTTPS de production |

Les données et les portraits sont créés à la première utilisation. [Vercel et GitHub](https://vercel.com/docs/git/vercel-for-github) · [Variables Vercel](https://vercel.com/docs/environment-variables) · [Forfait Upstash](https://upstash.com/pricing/redis)

## Option Supabase

Si tu disposes déjà d’un projet Supabase dédié au jeu, exécute [la migration initiale](supabase/migrations/20261120130130_initial_game.sql) dans le SQL Editor du projet. Elle crée une table protégée par RLS et un bucket privé pour les portraits. Le serveur initialise les candidates de la liste à sa première connexion.

Sur Vercel ou dans `.env.local`, remplace `GAME_MODE` par `supabase` et renseigne `SUPABASE_URL` et `SUPABASE_SECRET_KEY`, avec la clé secrète serveur ou la clé historique `service_role`. Conserve les mêmes variables `ADMIN_CODE`, `SESSION_SECRET` et `APP_URL`. [Clés API Supabase](https://supabase.com/docs/guides/api/api-keys) · [Buckets Supabase](https://supabase.com/docs/guides/storage/buckets/fundamentals)

## Architecture et vérification

- Next.js App Router, TypeScript strict et Tailwind CSS. Le jeu et l’onglet **QR et classements** utilisent les mêmes règles de publication et de calcul des scores.
- Les réponses publiques masquent les pronostics des autres joueurs jusqu’à la clôture. L’administration utilise un cookie signé à durée limitée. Les clés de stockage restent côté serveur.
- L’état d’une partie est un instantané versionné. Les mises à jour partagées rejouent la commande si une écriture a gagné la course. En local, les écritures sont sérialisées et le fichier est remplacé atomiquement. Chaque pronostic a sa révision pour détecter une version modifiée sur un autre appareil.
- Le jeu et l’administration se rafraîchissent périodiquement. Le mode local charge les polices et les ressources graphiques depuis l’application.

```sh
npm test
npm run typecheck
npm run build
```
