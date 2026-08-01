# Design Know You Lessons (KYL)

KYL est une appli permettant la rédaction de fiches questions/réponses à la manière de flashcards. L'application permet aussi de lancer des questions et de demander à l'utilisateur de donner une réponse. Cette réponse doit être plus ou moins correcte pour réussir à apprendre les réponses.

> Dans la suite de ce fichier, nous considérons **KYL Manager** comme étant le nom du bot Discord du projet Know Your Lessons, et **KYL App** comme étant le nom de l'application PWA du projet Know Your Lessons.

## Plateformes cibles

- **Web (PWA)** : cible principale, installable sur Windows (Edge/Chrome) et iPad (Safari, ajout à l'écran d'accueil).
- Pas d'app native iOS/iPadOS (contrainte : pas de compte développeur Apple / signature d'app).
- Fonctionnement **offline-first** requis (utilisation possible sans connexion, sync différée).

## Feuille de route des formats

- **V1 → V2** (fait) : CSV + gzip, header versionné, colonne `mode` (correction stricte/tolérante) ajoutée en V2.
- **V3** (en cours, ce document) : toujours CSV + gzip, mais le format évolue pour supporter la synchronisation multi-appareils via KYL Manager (voir plus bas). Reste volontairement un format transitoire et stable, pas de rework structurel majeur.
- **V4** (reporté, non détaillé ici) : passage au format `.kyl` (archive zip via JSZip, `manifest.json` + `decks/deck-<id>.kyl.gz`). Objectif : snapshots par deck plutôt qu'un fichier unique, réduction du volume échangé à chaque sync, et bibliothèque partagée `@kyl/format` (TypeScript) utilisée à la fois par KYL App et KYL Manager (qui passera lui aussi en TypeScript à cette occasion). **Ce passage n'est pas planifié à court terme** : la V3 est conçue pour être stable et vivre telle quelle tant que le besoin de `.kyl` ne devient pas pressant, plutôt que d'être une version bancale de transition rapide.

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

## Onglet "corbeille" (nouveau en V3)

Les fiches et paquets supprimés ne sont pas effacés immédiatement (voir "Suppressions et tombstones" plus bas). Cet onglet liste les éléments supprimés au cours des 30 derniers jours, avec pour chacun :
- La date de suppression et le temps restant avant purge définitive.
- Une action « Restaurer » qui annule la suppression.

Passé 30 jours, un élément est purgé définitivement par KYL App (voir "Purge" plus bas) et disparaît de cet onglet comme du reste de l'app.

## Stockage des données

### Format de fichier

- Format d'échange (export/import/backup) : **CSV compressé (gzip)**, encodage UTF-8, header versionné indiquant la version du format.
- Choix privilégié par rapport à un format propriétaire ou à une compression LZMA : le CSV reste lisible/portable indéfiniment, et `gzip` est nativement supporté par les navigateurs (API `CompressionStream`) sans dépendance externe, pour un gain de place suffisant vu le volume de données concerné (texte).

### Stockage local

- **IndexedDB** (via Dexie.js) comme stockage de travail principal : rapide, gère de gros volumes, adapté à l'offline-first.
- `localStorage` écarté (capacité trop faible, API synchrone).
- Point d'attention iPad/Safari : IndexedDB peut être purgé par l'ITP (Intelligent Tracking Prevention) en cas d'inactivité prolongée si le site n'est pas installé en PWA — d'où l'importance de l'installation sur l'écran d'accueil.

### Garantie anti-perte : redondance multi-emplacement

Aucun stockage unique n'est infaillible (nettoyage navigateur, réinitialisation d'appareil, purge ITP, crash disque). La protection repose sur trois copies indépendantes :

1. **IndexedDB** — copie de travail locale, rapide, offline-first.
2. **Backup synchronisée sur Discord** — copie externe automatique via KYL Manager (voir section dédiée).
3. **Export manuel** — bouton "Télécharger tous mes decks (.csv.gz)" pour une copie sur le disque de l'utilisateur, indépendante de tout. L'app peut suggérer périodiquement cet export via une notification discrète si l'utilisateur n'en a pas fait depuis longtemps.

## Suppressions et tombstones (V3)

Pour permettre à la fois la restauration locale (corbeille 30 jours) et une synchronisation multi-appareils sûre, la suppression d'une carte ou d'un deck n'est jamais immédiate : c'est un **soft delete**.

- Chaque carte (et deck) gagne un champ `deletedAt` (`null` par défaut). Supprimer un élément revient à poser `deletedAt = <timestamp>` plutôt qu'à l'effacer réellement.
- Toutes les lectures actives (liste de decks, liste de cartes, session de révision) filtrent implicitement `deletedAt == null`.
- Le champ `deletedAt` est **inclus dans le format CSV V3** (nouvelle colonne sur chaque ligne de carte). Sans ça, une suppression resterait purement locale et un autre appareil pourrait faire réapparaître la carte lors d'une synchronisation ultérieure (résurrection).
- **Purge** : seule KYL App purge réellement (hard delete) les éléments dont `deletedAt` date de plus de 30 jours, au démarrage de l'app. KYL Manager ne purge jamais ses propres backups : les tombstones y restent indéfiniment. Avec un volume de données purement textuel, l'impact sur la taille des fichiers reste négligeable même sur plusieurs années d'usage.

Ce changement de schéma (ajout de `deletedAt`) accompagne le passage à `#kyl-format-version:3`, avec migration automatique des fichiers V2 importés (colonne absente → traitée comme `null`).

## Sauvegarde synchronisée sur Discord (KYL Manager)

### Principe

Chaque modification (ajout/édition/suppression de carte, création de deck) écrit immédiatement en local (IndexedDB) puis déclenche une synchronisation vers un salon Discord privé appartenant à l'utilisateur, via KYL Manager. La sync est **best-effort et asynchrone** : l'utilisateur ne doit jamais être bloqué par l'état du réseau ou de l'infrastructure de sync.

### Architecture "serveur privé de l'utilisateur"

1. L'utilisateur invite le bot KYL Manager sur son propre serveur Discord.
2. À son arrivée, le bot demande confirmation avant de créer un salon dédié (`kyl-sync`).
3. Dans KYL App, l'onglet "Gestion cloud" permet de lier l'appareil : l'utilisateur tape `/addsync` sur Discord, qui génère un token valable 5 minutes. Ce token est collé dans KYL App, qui l'échange contre des identifiants d'appareil persistants via `POST /pair`.
4. À partir de là, l'appareil est lié à la guilde. Toutes les commandes d'administration (lister/retirer des synchronisations, archiver, restaurer, consulter l'historique) se font **exclusivement via les commandes slash Discord**, jamais par l'app — voir "Pourquoi pas de gestion d'appareils côté app" plus bas.

### Modèle de synchronisation multi-appareils : pull → merge → push

KYL Manager ne fait jamais de fusion de données lui-même : seule KYL App a le droit de comprendre et manipuler la structure de la DB (cf. principe fondateur du projet). KYL Manager se contente de stocker une révision et de refuser les écritures incohérentes.

1. **Pull** : avant de pousser une modification, KYL App récupère la backup courante (`GET /sync`) : révision courante + contenu.
2. **Merge local** : KYL App fusionne ce contenu avec son IndexedDB local, carte par carte / deck par deck, en comparant les `updatedAt` (le plus récent gagne — *last write wins* au niveau enregistrement, pas au niveau fichier). Les tombstones (`deletedAt`) participent à cette fusion au même titre que les autres champs, ce qui évite qu'une carte supprimée sur un appareil réapparaisse via un autre appareil qui ne l'a pas encore vu supprimée.
3. **Push** : KYL App envoie le résultat fusionné (`POST /sync`) accompagné de la révision de base utilisée pour le merge.
4. **Contrôle optimiste côté KYL Manager** : si la révision courante côté serveur a changé depuis le pull (un autre appareil a pushé entre-temps), le push est refusé (`409`) et la réponse embarque directement la révision et le contenu courants, pour éviter un aller-retour supplémentaire. KYL App relance alors un merge avec ces données fraîches avant de retenter le push.

**Limite assumée** : si deux appareils modifient la *même* carte hors-ligne en même temps, la version perdante du merge est silencieusement écrasée. Ce compromis est jugé acceptable au vu de l'usage (édition rarement concurrente sur une même fiche) plutôt que d'implémenter une résolution de conflit complète (CRDT, UI de merge manuel), jugée disproportionnée (YAGNI).

### Identification d'une révision : compteur + hash

Chaque état accepté de la backup est identifié par :
- Un **compteur incrémental** (`revision`), stocké par guilde côté KYL Manager. Sert d'identifiant lisible pour l'utilisateur (`/log`, `/archive`, `/diff {12} {15}`) et de test rapide de concurrence.
- Un **hash du contenu** (SHA-256), stocké à chaque révision. Sert de garde-fou : si le compteur est correct mais le hash ne correspond pas à ce qui était attendu, KYL Manager signale une incohérence plutôt que d'accepter silencieusement une donnée corrompue.

En V3, compteur et hash sont portés par le **fichier CSV lui-même**, sous forme de lignes d'en-tête dédiées (aux côtés de `#kyl-format-version:3`), plutôt que par un manifeste séparé (qui n'existera qu'à partir du format `.kyl` en V4).

### Format de sync

- Un message Discord = un deck. Le bot **édite** la pièce jointe du message existant à chaque mise à jour du deck (pas de re-post), en s'appuyant sur le `message_id` stocké côté client.
- Payload envoyé au bot : CSV.gz du deck modifié uniquement (pas de resync complète de tous les decks), incluant tombstones et en-têtes de révision/hash.

### Endpoints HTTP

L'API HTTP de KYL Manager reste volontairement minimale : uniquement ce qui est nécessaire au flow pull → merge → push depuis KYL App. Toute opération d'administration ou d'inspection (lister/retirer un appareil, archiver, restaurer, consulter l'historique ou un diff) passe exclusivement par les commandes slash Discord — voir plus bas.

| Endpoint | Rôle |
|---|---|
| `POST /pair` | Échange le token généré par `/addsync` contre des identifiants d'appareil persistants |
| `GET /health` | Ping de disponibilité avant tentative de sync |
| `GET /sync` | Pull : renvoie la révision courante + contenu de la backup active |
| `POST /sync` | Push : envoie le contenu fusionné avec la révision de base ; répond `409` + révision/contenu courants en cas de conflit |

Pas de `DELETE /unlink` : un appareil qui se déconnecte temporairement n'a pas besoin d'être "détaché" — il suffit de retélécharger la DB et de la réimporter manuellement au besoin. Le retrait définitif d'un appareil se fait via `/rmsync` sur Discord.

### File d'attente et gestion de la disponibilité du bot

Le bot (petit serveur/VPS ou fonction serverless) n'est pas garanti disponible en permanence (redémarrage, crash, veille d'hébergeur gratuit). La sync est conçue pour tolérer ces interruptions :

- **Table `syncQueue` dans IndexedDB** (persistante, survit à la fermeture de l'app et à l'offline) :
  `{ id, deckId, timestamp, payload, status: 'pending' | 'syncing' | 'failed', attempts, lastAttemptAt }`
  Un deck modifié plusieurs fois écrase l'entrée précédente dans la queue (seul le dernier état est synchronisé).
- **Debounce** (~3-5s) après la dernière modification avant de déclencher une tentative de sync.
- **Ping de santé** (`/health`) avant tentative d'upload complet.
- **Backoff exponentiel** en cas d'échec (5s, 15s, 1min, 5min, plafonné ~15-30min), retenté indéfiniment tant que la queue contient des entrées non synchronisées.
- Re-tentative systématique au retour au premier plan (`visibilitychange`) et au retour de connexion (`online`).
- **Indicateur visible pour l'utilisateur** : état de sync par deck (synchronisé / en attente / non synchronisé depuis Xh), pour garantir la confiance dans la fiabilité du backup.

Contrairement à la conception initiale, KYL Manager n'est **pas stateless** : il conserve un état persistant par guilde (révision courante, hash, appareils liés, historique des révisions archivées).

### Commandes slash Discord

Toutes les opérations d'administration de la synchronisation vivent exclusivement sur Discord (pas d'équivalent HTTP, voir plus haut) :

- `/addsync` : génère un nouveau moyen de lier un appareil à KYL Manager, valable 5 minutes.
- `/listsync` : liste toutes les synchronisations (appareils) établies.
- `/rmsync {}` : supprime une synchronisation par son index dans la liste.
- `/archive` : archive la backup courante, la déplace en position {n+1} et décale les éléments suivants. Une backup hors position {0} devient statique (téléchargeable, supprimable) mais ne peut plus être mise à jour.
- `/restore {}` : récupère une archive à la position {} et la remonte en tant que backup active. Nécessite une confirmation.
- `/log {}` : affiche la liste des {} dernières révisions de la base de données (par défaut les 10 dernières).
- `/diff {} {}` : affiche les différences entre deux révisions/archives (carte par carte). Reste volontairement un diff structuré simple en V3, sans tentative de juger automatiquement de la "mergeabilité" — jugé hors scope pour l'instant (YAGNI).

## Compatibilité Anki (V2+ — non nécessaire pour le MVP)

- Import/export **découplés** du cœur de l'app (IndexedDB, format CSV interne, sync Discord) : modules indépendants `ankiToNative(file) → Deck[]` et `nativeToAnki(Deck[]) → Blob`, appelés uniquement depuis l'onglet "gestion des paquets".
- Format Anki (`.apkg`) : archive ZIP contenant une base SQLite (`collection.anki21`/`collection.anki2`) + fichiers média.
- Import : lecture du zip (`JSZip`), ouverture de la base SQLite en JS (`sql.js`, WASM), extraction des paires question/réponse pour les types de notes basiques (Basic, Basic + reversed). Les templates de notes plus complexes sont ignorés/aplatis.
- Export : génération d'une base SQLite minimale (`sql.js`) + zip, respectant le schéma minimal attendu par Anki pour un import basique.
- N'impacte ni le format de stockage interne, ni la sync Discord, ni le schéma de la queue.

## Saisie de texte scientifique par photo (V2+ — non nécessaire pour le MVP)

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