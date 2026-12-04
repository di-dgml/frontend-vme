# Frontend VME

Application Nuxt 4. Node.js 22 ou supérieur.

```sh
npm ci
npm run prepare:types
npm run dev
```

L’API réelle est celle du dépôt `di-dgml/vme`, branche `refonte-backend`, installée dans `C:\DEV\VME\backend-api`. Copier `.env.example` vers `.env` : `NUXT_API_ORIGIN=http://127.0.0.1:8280`. Le navigateur communique uniquement avec le relais Nuxt ; les sessions HttpOnly et les protections CSRF Laravel sont conservées. Le backend historique Blade du dossier parent ne fournit pas ce contrat API.

L’environnement local de recette utilise PostgreSQL 18 sur `127.0.0.1:55432`, dans une instance isolée. Les identifiants et clés restent dans les fichiers locaux ignorés par Git. Depuis `backend-api`, lancer les deux commandes suivantes dans deux terminaux PowerShell :

```powershell
& C:\DEV\VME\.runtime\php84\php.exe artisan serve --host=127.0.0.1 --port=8280
& C:\DEV\VME\.runtime\php84\php.exe artisan queue:work --sleep=1 --tries=1 --timeout=120
```

Après un redémarrage de Windows, démarrer d’abord l’instance PostgreSQL locale si elle est arrêtée :

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\pg_ctl.exe' -D C:\DEV\VME\.runtime\postgres-data -l C:\DEV\VME\.runtime\postgres.log start
```

Depuis `frontend-vme`, `npm run dev` ouvre l’application sur `http://127.0.0.1:4280`. Pour servir la version compilée :

```powershell
$env:NUXT_API_ORIGIN='http://127.0.0.1:8280'
$env:HOST='127.0.0.1'
$env:PORT='4280'
node .output/server/index.mjs
```

Les courriels de recette utilisent le transport Laravel `array` : aucune livraison externe n’est effectuée. Configurer un transport SMTP réel dans l’environnement de déploiement pour les activations et réinitialisations.

## Interface

Le thème `app/assets/cbm-theme.css` reprend les couleurs et principes visuels observés sur CBM : Montserrat, en-tête tricolore, navigation marine, sélection verte, surfaces claires et contrôles arrondis. La photographie de connexion a été fournie par l’utilisateur. Les illustrations SVG d’inventaire et de valorisation ont été créées pour VME ; le logo VME et les licences des polices sont conservés.

Les tableaux défilent horizontalement dans une région accessible au clavier. Les formulaires, cartes, filtres et menus se réorganisent selon la largeur. Les impressions métier gardent leur mise en page documentaire.

## Statistiques et habilitations

Chaque rôle rejoint son tableau de bord après connexion ou changement de rôle : administration sur `/admin`, opérateurs et validateurs sur `/tableau-de-bord`. Le tableau personnel présente les projets à compléter de l’utilisateur, la file de validation autorisée, ses projets validés et ses notifications. Les compteurs utilisent les totaux paginés Laravel ; aucune donnée d’administration n’est chargée pour un rôle opérateur. Le logo et l’entrée « Tableau de bord » ramènent à l’espace du rôle actif.

`/admin/statistiques` agrège toutes les pages des listes et projets validés accessibles à l’administration. Filtres combinés par année de validation, domaine, section, unité et recherche ; évolution mensuelle ou trimestrielle, comparaison annuelle, classement des unités, export CSV et impression. Les montants sont calculés en centimes avec BigInt. Les résultats incomplets ou incohérents sont refusés. Pour de très gros volumes, remplacer la collecte paginée par des agrégats serveur ; la collecte est limitée à 1 000 pages par domaine.

`/admin/roles` présente les rôles disponibles et leur matrice de responsabilités. Les droits affichés sont l’intersection du rôle actif détenu et des permissions renvoyées par l’API. Les attributions restent effectuées par les routes existantes de gestion des utilisateurs et contrôlées côté Laravel. Aucun rôle arbitraire n’est créé côté navigateur.

## PWA

Servir en HTTPS (ou localhost) pour l’installation. Le manifeste fournit des icônes PNG 192 et 512 pixels et une icône maskable. Android/Edge/Chrome proposent l’installation lorsqu’elle est disponible ; sur iOS, utiliser Partager → Sur l’écran d’accueil.

Le service worker ne stocke que la page publique hors connexion, son CSS et ses icônes. Aucun HTML authentifié, aucune réponse API, aucune donnée métier n’est mis en cache. Les opérations métier exigent Internet. Le HTML reste `private, no-store` et le service worker est servi avec `no-cache`. Une nouvelle version du worker attend une action explicite de mise à jour pour éviter de recharger un formulaire en cours : incrémenter `VERSION` dans `public/sw.js` lors d’une livraison PWA.

## Vérifications

```sh
npm run prepare:types
npm test
npm run typecheck
npm run lint
npm run build
```

Les tests couvrent notamment la précision des montants, la collecte intégrale des pages, les filtres, l’export CSV, le périmètre du rôle actif et l’absence de cache API dans la PWA.

`npm run test:integration` exécute la recette HTTP contre Nuxt et Laravel réellement démarrés. Elle nécessite les comptes locaux définis dans `../.runtime/acceptance-accounts.json`, crée des données de recette avec un suffixe unique et vérifie les droits, le CSRF, les référentiels, les calculs, les circuits de validation/refus, les exports, les contrats/factures, les notifications, l’import asynchrone et une sauvegarde chiffrée. Elle est limitée à localhost ; ne pas la lancer sur des données de production. Les rapports sont enregistrés dans `../.runtime/acceptance-http-report.json` et `acceptance-state.json`.

La recette du 4 décembre 2026 a utilisé le backend `refonte-backend` au commit `8519a697aaaae8c446fdceb6b4ef5b05cbb80a13` : 287 tests Laravel (2 482 assertions), contrôle Pint et 74 réponses HTTP contrôlées réussis, y compris import terminé, vérification d’intégrité et téléchargement d’une sauvegarde chiffrée. Les 192 tests frontend, ESLint, TypeScript et Prettier passent également. Les 60 écrans ont été parcourus dans Edge avec les données réelles à 320 px ; sept écrans représentatifs de tableaux et détails ont également été contrôlés à 768 et 1 440 px, sans débordement ni alerte. Les statistiques affichent les valorisations validées réellement persistées ; le filtre matières a été vérifié dans le navigateur. Les essais publics d’activation et réinitialisation vérifient l’affichage sans jeton ; les scénarios avec jeton sont couverts par les tests Laravel, sans livraison SMTP externe.
