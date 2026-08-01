# Know You Lessons (KYL)

PWA de rédaction et de révision de flashcards. Stockage local (IndexedDB) + import/export CSV compressé.

> [!NOTE]
> Usage of Sonnet 5 was used to make this project.

> ![WARNING]
> Currently KYL doesn't support i18n, all the interface is only in French.

## Démarrer en développement

```bash
pnpm install
pnpm dev
```

Ouvre l'URL affichée (par défaut `http://localhost:5173`).

## Builder pour la production

```bash
pnpm build
pnpm preview   # pour tester le build localement
```

Le dossier `dist/` contient l'app prête à déployer (Netlify, Vercel, GitHub Pages, un simple serveur statique...).

**Important pour la PWA** : le Service Worker (installation, offline) ne s'active que servi en **HTTPS** (ou en `localhost`). Un simple double-clic sur `dist/index.html` (protocole `file://`) ne suffit pas.

## Ce qui est implémenté

- **Onglet Paquets** : créer/renommer/supprimer un paquet, ajouter/éditer/supprimer des fiches question/réponse, édition LaTeX (KaTeX + MathLive), actions groupées.
- **Import/Export CSV** : export d'un paquet ou de tous les paquets en `.csv.gz` (header versionné), import d'un fichier `.csv` ou `.csv.gz`.
- **Onglet Session** : trois modes de révision (réponse tapée, flashcard simple, auto-évaluation), correction stricte ou tolérante (accents, casse, ponctuation, `s` final, distance de Levenshtein), affichage de la réponse attendue en cas d'erreur.
- **Fin de session** : quitter / relancer même ordre / relancer les erreurs même ordre / mélanger et tout relancer / mélanger et relancer les erreurs.
- **PWA installable** : manifest + Service Worker (précache de l'app shell, fonctionnement offline puisque tout repose sur IndexedDB).

## En cours (V3)

- **Tombstones** : suppression douce des fiches/paquets (`deletedAt`), onglet Corbeille avec restauration sur 30 jours, purge automatique locale passé ce délai.
- **Sync Discord** : liaison à un serveur Discord privé via le bot **KYL Manager** (dépôt séparé), synchronisation multi-appareils selon un modèle pull → merge → push avec révision (compteur + hash).
- **Format CSV étendu** : `#kyl-format-version:3`, en-têtes de révision/hash, colonne `deletedAt`.

## Prévu plus tard (V4+)

- Passage au format `.kyl` (archive zip, `manifest.json`, snapshots par deck) — reporté volontairement, la V3 est pensée pour être stable en attendant.
- Bibliothèque partagée `@kyl/format` (TypeScript), utilisée par KYL App et KYL Manager.
- Import/export au format Anki (`.apkg`).
- Reconnaissance de formules mathématiques par photo (OCR → LaTeX) et saisie manuscrite en session.
- Cartes QCM, cartes à colonnes liées.

## Notes techniques

- **Stockage** : IndexedDB via [Dexie](https://dexie.org/) (`src/db.js`).
- **Format d'échange** : CSV + gzip via l'API navigateur native `CompressionStream`/`DecompressionStream` (`src/lib/csv.js`, `src/lib/csvFile.js`), pas de dépendance externe.
- **Correction des réponses** : `src/answerMatching.js`, normalisation (accents/ponctuation/casse) + tolérance sur le `s` final + distance de Levenshtein plafonnée.
- **Typographie** : polices système uniquement (pas de Google Fonts), pour rester cohérent avec l'objectif offline-first et éviter toute dépendance réseau au chargement.
- Aucune dépendance à un backend propre à l'app : l'app fonctionne entièrement côté client, la sync Discord passe par le bot KYL Manager (dépôt séparé).

## Icônes

Les icônes `public/icons/icon-192.png` et `icon-512.png` sont des placeholders générés simplement (motif de fiche bristol). À remplacer par une identité visuelle définitive si besoin.