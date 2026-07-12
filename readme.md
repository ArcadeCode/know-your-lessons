# Know You Lessons (KYL) — MVP

PWA de rédaction et de révision de flashcards. Ce dépôt correspond au **MVP** décrit dans `design.md` : stockage local (IndexedDB) + import/export CSV compressé. **Le bot Discord, la compatibilité Anki et la saisie photo/LaTeX (fonctionnalités V2) ne sont pas implémentés ici.**

> [!NOTE] Utilisation de l'IA
> Ce projet est vibe-codé avec Sonnet 5

## Démarrer en développement

```bash
npm install
npm run dev
```

Ouvre l'URL affichée (par défaut `http://localhost:5173`).

## Builder pour la production

```bash
npm run build
npm run preview   # pour tester le build localement
```

Le dossier `dist/` contient l'app prête à déployer (Netlify, Vercel, GitHub Pages, un simple serveur statique...).

**Important pour la PWA** : le Service Worker (installation, offline) ne s'active que servi en **HTTPS** (ou en `localhost`). Un simple double-clic sur `dist/index.html` (protocole `file://`) ne suffit pas.

## Ce qui est implémenté (MVP)

- **Onglet Paquets** : créer/renommer/supprimer un paquet, ajouter/éditer/supprimer des fiches question/réponse.
- **Import/Export CSV** : export d'un paquet ou de tous les paquets en `.csv.gz` (header versionné `#kyl-format-version:1`), import d'un fichier `.csv` ou `.csv.gz`.
- **Onglet Session** : sélection d'un ou plusieurs paquets, correction stricte ou tolérante (accents, casse, ponctuation, `s` final, petites fautes de frappe via distance de Levenshtein), affichage de la réponse attendue en cas d'erreur.
- **Fin de session** : quitter / relancer même ordre / relancer les erreurs même ordre / mélanger et tout relancer / mélanger et relancer les erreurs.
- **PWA installable** : manifest + Service Worker (précache de l'app shell, fonctionnement offline puisque tout repose sur IndexedDB).

## Ce qui n'est PAS dans ce MVP (prévu en V2, voir design.md)

- Synchronisation/backup automatique vers un salon Discord privé.
- Import/export au format Anki (`.apkg`).
- Reconnaissance de formules mathématiques par photo (OCR → LaTeX) et saisie manuscrite en session.

## Notes techniques

- **Stockage** : IndexedDB via [Dexie](https://dexie.org/) (`src/db.js`). Deux tables : `decks`, `cards`.
- **Format d'échange** : CSV + gzip via l'API navigateur native `CompressionStream`/`DecompressionStream` (`src/csv.js`), pas de dépendance externe.
- **Correction des réponses** : `src/answerMatching.js`, normalisation (accents/ponctuation/casse) + tolérance sur le `s` final + distance de Levenshtein plafonnée.
- **Typographie** : polices système uniquement (pas de Google Fonts), pour rester cohérent avec l'objectif offline-first et éviter toute dépendance réseau au chargement.
- Aucune dépendance à un backend : l'app fonctionne entièrement côté client.

## Icônes

Les icônes `public/icons/icon-192.png` et `icon-512.png` sont des placeholders générés simplement (motif de fiche bristol). À remplacer par une identité visuelle définitive si besoin.
