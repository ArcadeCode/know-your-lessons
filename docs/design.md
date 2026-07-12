# Design Know You Lessons (KYL)

KYL est une appli permettant la rédaction de fiches questions/réponses à la manière de flashcards. L'application permet aussi de lancer des questions et de demander à l'utilisateur de donner une réponse. Cette réponse doit être plus ou moins correcte pour réussir à apprendre les réponses.

## Plateformes cibles

- **Web (PWA)** : cible principale, installable sur Windows (Edge/Chrome) et iPad (Safari, ajout à l'écran d'accueil).
- Pas d'app native iOS/iPadOS (contrainte : pas de compte développeur Apple / signature d'app).
- Fonctionnement **offline-first** requis (utilisation possible sans connexion, sync différée).

## Onglet "gestion des paquets de flashcards"

Dans cet onglet l'utilisateur a la possibilité d'éditer des decks de flashcards, il peut aussi en importer depuis un fichier CSV ou d'autres formats comme celui d'Anki par exemple. Les decks seront stockés sous le format `.csv` avec l'ajout dans le header de la version du format utilisé.

## Onglet "démarrer une session"

Dans cet onglet l'utilisateur peut sélectionner des decks de flashcards et démarrer une session de questions à laquelle il devra répondre. Une fois la session lancée, l'utilisateur pourra répondre aux diverses questions ; à chaque réponse un algorithme va comparer la réponse de l'utilisateur à celle attendue : si les réponses coïncident tout est bon, sinon il y a erreur. Dans certains cas, et en fonction des paramètres de session, KYL peut décider d'être plus ou moins laxiste sur des réponses (par exemple un `s` oublié, ou une ponctuation).

A la fin d'une session l'utilisateur peut faire l'une de ces actions :
- Quitter la session
- Relancer les questions dans le même ordre.
- Relancer les questions n'ayant pas été correctement répondues dans le même ordre.
- Mélanger les questions et toutes les relancer.
- Mélanger les questions et relancer uniquement celles n'ayant pas été correctement répondues dans le même ordre.

## Stockage des données

### Format de fichier

- Format d'échange (export/import/backup) : **CSV compressé (gzip)**, encodage UTF-8, header versionné indiquant la version du format.
- Choix privilégié par rapport à un format propriétaire ou à une compression LZMA : le CSV reste lisible/portable indéfiniment, et `gzip` est nativement supporté par les navigateurs (API `CompressionStream`) sans dépendance externe, pour un gain de place suffisant vu le volume de données concerné (texte).

### Stockage local

- **IndexedDB** (via une lib comme Dexie.js) comme stockage de travail principal : rapide, gère de gros volumes, adapté à l'offline-first.
- `localStorage` écarté (capacité trop faible, API synchrone).
- Point d'attention iPad/Safari : IndexedDB peut être purgé par l'ITP (Intelligent Tracking Prevention) en cas d'inactivité prolongée si le site n'est pas installé en PWA — d'où l'importance de l'installation sur l'écran d'accueil.

### Garantie anti-perte : redondance multi-emplacement

Aucun stockage unique n'est infaillible (nettoyage navigateur, réinitialisation d'appareil, purge ITP, crash disque). La protection repose sur trois copies indépendantes :

1. **IndexedDB** — copie de travail locale, rapide, offline-first.
2. **Backup synchronisé sur Discord** — copie externe automatique (voir section dédiée).
3. **Export manuel** — bouton "Télécharger tous mes decks (.csv.gz)" pour une copie sur le disque de l'utilisateur, indépendante de tout. L'app peut suggérer périodiquement cet export via une notification discrète si l'utilisateur n'en a pas fait depuis longtemps.

## Sauvegarde synchronisée sur Discord

### Principe

Chaque modification (ajout/édition/suppression de carte, création de deck) écrit immédiatement en local (IndexedDB) puis met en file une synchronisation vers un salon Discord privé appartenant à l'utilisateur. La sync est **best-effort et asynchrone** : l'utilisateur ne doit jamais être bloqué par l'état du réseau ou de l'infrastructure de sync.

### Architecture "serveur privé de l'utilisateur"

Pour éviter un serveur central mutualisé (où tous les utilisateurs et leurs DBs cohabiteraient), le bot est conçu pour être invité sur le serveur Discord personnel de chaque utilisateur :

1. L'utilisateur crée ou utilise son propre serveur Discord.
2. L'app génère un lien d'invitation OAuth2 standard pour le bot, avec permissions minimales (`Manage Channels`, `Send Messages`, `Attach Files`, `Read Message History`).
3. L'utilisateur invite le bot sur son serveur.
4. Le bot crée automatiquement un salon dédié (`backup-<nom-app>`), ou le retrouve s'il existe déjà.
5. Le bot renvoie `guild_id` + `channel_id` à l'app, stockés côté client (IndexedDB).

Authentification : connexion de l'utilisateur via **OAuth2 Discord** dans la PWA, avec vérification que le `user_id` Discord a bien les droits admin sur le `guild_id` déclaré. Sert aussi d'authentification générale de l'app (pas de gestion de comptes/mots de passe propres).

Isolation : le bot n'a accès qu'aux serveurs où il a été explicitement invité ; aucune donnée partagée entre utilisateurs côté serveur (bot stateless).

### Format de sync

- Un message Discord = un deck. Le bot **édite** la pièce jointe du message existant à chaque mise à jour du deck (pas de re-post), en s'appuyant sur le `message_id` stocké côté client.
- Payload envoyé au bot : CSV.gz du deck modifié uniquement (pas de resync complète de tous les decks).

### File d'attente et gestion de la disponibilité du bot

Le bot (petit serveur/VPS ou fonction serverless) n'est pas garanti disponible en permanence (redémarrage, crash, veille d'hébergeur gratuit). La sync est conçue pour tolérer ces interruptions :

- **Table `syncQueue` dans IndexedDB** (persistante, survit à la fermeture de l'app et à l'offline) :
  `{ id, deckId, timestamp, payload, status: 'pending' | 'syncing' | 'failed', attempts, lastAttemptAt }`
  Un deck modifié plusieurs fois écrase l'entrée précédente dans la queue (seul le dernier état est synchronisé).
- **Debounce** (~3-5s) après la dernière modification avant de déclencher une tentative de sync.
- **Ping de santé** (`/health`) avant tentative d'upload complet.
- **Backoff exponentiel** en cas d'échec (5s, 15s, 1min, 5min, plafonné ~15-30min), retenté indéfiniment tant que la queue contient des entrées non synchronisées.
- Re-tentative systématique au retour au premier plan (`visibilitychange`) et au retour de connexion (`online`).
- Le bot est **stateless** : `message_id`/`channel_id` par deck stockés uniquement côté client. Si le bot ne retrouve pas un `message_id` fourni (message/salon supprimé), il renvoie une erreur explicite et le front recrée un nouveau message.
- **Indicateur visible pour l'utilisateur** : état de sync par deck (synchronisé / en attente / non synchronisé depuis Xh), pour garantir la confiance dans la fiabilité du backup.

## Compatibilité Anki (V2 — non nécessaire pour le MVP)

- Import/export **découplés** du cœur de l'app (IndexedDB, format CSV interne, sync Discord) : modules indépendants `ankiToNative(file) → Deck[]` et `nativeToAnki(Deck[]) → Blob`, appelés uniquement depuis l'onglet "gestion des paquets".
- Format Anki (`.apkg`) : archive ZIP contenant une base SQLite (`collection.anki21`/`collection.anki2`) + fichiers média.
- Import : lecture du zip (`JSZip`), ouverture de la base SQLite en JS (`sql.js`, WASM), extraction des paires question/réponse pour les types de notes basiques (Basic, Basic + reversed). Les templates de notes plus complexes sont ignorés/aplatis.
- Export : génération d'une base SQLite minimale (`sql.js`) + zip, respectant le schéma minimal attendu par Anki pour un import basique.
- N'impacte ni le format de stockage interne, ni la sync Discord, ni le schéma de la queue.

## Saisie de texte scientifique par photo (V2 — non nécessaire pour le MVP)

Objectif : éviter à l'utilisateur d'écrire ses formules mathématiques/physiques en LaTeX à la main lors de la création de fiches, tout en conservant l'écriture manuscrite lors des réponses en session (comme lors d'un DS), ce qui favorise l'apprentissage plutôt que la simple saisie clavier.

### Côté création de fiche (question/réponse de référence)

- L'utilisateur prend une photo de sa formule manuscrite ou imprimée (via `<input type="file" accept="image/*" capture="environment">`, uniforme sur toutes les plateformes cibles).
- La photo est envoyée à un service de reconnaissance de texte mathématique (OCR spécialisé formules, type Mathpix ou équivalent) qui retourne le LaTeX correspondant.
- Le LaTeX généré est rendu visuellement via **KaTeX** et proposé à l'utilisateur pour validation/correction avant intégration à la fiche.
- Alternative gardée disponible : saisie manuelle directe en LaTeX pour les utilisateurs qui le préfèrent (formules courtes).

### Côté session (réponse de l'utilisateur)

- Volonté explicite de conserver une **saisie manuscrite** (à la manière d'un devoir surveillé) plutôt qu'une saisie clavier/LaTeX, pour favoriser la mémorisation motrice de l'écriture.
- Deux pistes possibles à trancher lors du design détaillé de cette fonctionnalité :
  - Saisie manuscrite directe à l'écran (tablette graphique tactile de l'iPad, via `<canvas>`) puis reconnaissance/comparaison à la réponse attendue.
  - Photo de la réponse écrite sur papier, envoyée au même pipeline OCR, puis comparaison du LaTeX obtenu à celui de la réponse de référence.
- La comparaison réponse utilisateur / réponse attendue devra réutiliser la logique de tolérance déjà prévue pour les réponses textuelles (variantes acceptables), adaptée à la comparaison d'expressions mathématiques (équivalence de formes, pas seulement égalité de chaîne).
- Module découplé du cœur de l'app, au même titre que la compatibilité Anki : n'impacte pas le format de stockage ni la sync.