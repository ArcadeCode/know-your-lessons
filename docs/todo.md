# Todo List

## How to Use This File
This file tracks all tasks and improvements for the project. Each task is organized by category for better organization and prioritization.

**Format:**
- Use `- [ ]` for incomplete tasks and `- [x]` for completed ones
- Add a brief, clear description of the task
- Move completed tasks to their respective **Completed** section
- Update the file regularly to keep track of progress

**Categories:**
- **Bug Fixes**: Issues that need to be resolved
- **Enhancements**: Improvements to existing features
- **Features**: New functionality to implement
- **Documentation**: Docs, comments, or guides to write
- **Refactoring**: Code cleanup and optimization
- **Testing**: Tests to write or improve
- **DevOps**: Build, CI/CD, and infrastructure tasks

---

## Bug & others Fixes
- [ ] When adding a new Card with only the question or the answer field wrote and pressing "Ajouter" the card will not be saved and all work on will be deleted, need refactor to add uncompleted cards and show them in `SessionRunner` only if completed.
- [ ] Fast access LaTex button in `MathLiveFormulaComposer.jsx` doesn't always work as intended and sometime just don't work.

## Enhancements
- [ ] Add a complete "edit card" button to have a better editing space and remove unused visual informations on the screen.
- [ ] The phone interface need a better responsive design, especially need DeckManager component. 
- [ ] Added the flashcard reminder utility using the "KYL Manager" discord bot.
- [ ] `CTRL+Z` and `CTRL+Y` shortcuts when editing cards.
- [ ] When raw editing a card their isn't action button, the user doesn't know if his change has been accepted, this feel not good.
- [ ] The user cannot choose Cards order and Decks order.
- [ ] Add to the "Aperçu" button an icon.

## Features
### v3 specific (actual)
- [ ] `db.js` : migration V2 → V3, adding `deletedAt` field to `decks` and `cards`.
- [ ] `csv.js` : support for `deletedAt` column + header lines `#kyl-revision:` and `#kyl-hash:`, migration of V2 files without this field.
- [ ] New "Trash" tab: list of deleted items, restore, automatic purge after 30 days.
- [ ] New "Cloud Management" component: link with KYL Manager (pairing by token), sync indicator per deck.
- [ ] Pull → merge → push logic on app side (merge by `updatedAt`, handle `409` conflict).
- [ ] Sync queue (`syncQueue` IndexedDB), debounce, exponential backoff, retry on `online`/`visibilitychange`.
- [ ] KYL Manager (separate repository): setup Discord bot (slash commands `/addsync`, `/listsync`, `/rmsync`, `/archive`, `/restore`, `/log`, `/diff`) and HTTPS (`POST /pair`, `GET /health`, `GET /sync`, `POST /sync`).

### v4+ specific (future proof)
- [ ] `.kyl` format (zip archive, `manifest.json`, snapshots per deck).
- [ ] Shared library `@kyl/format` (TypeScript), used by KYL App and KYL Manager.
- [ ] Add an simple description field for each decks.
- [ ] Add decks folders, an folder can have a name, a description and a color.
- [ ] Add "MCQ" cards to provide a new type of answer.
- [ ] Add "Link columns" cards to provide a new type of answer where multiple columns need to be linked between each other.

### Unspecified to a format version
- [ ] Anki `.apkg` import/export.
- [ ] Photo/OCR -> LaTeX formula recognition.

## Documentation
- [x] `docs/design.md` updated for v3 format.
- [ ] Documenter l'API de KYL Manager (endpoints HTTP + commandes slash) sur sa propre page, une fois le dépôt du bot créé.


## Testing
- [ ] Need TESTING A LOT ! Add a test utility.
- [ ] Test each component.
- [ ] Test the CSV parsing, serializer, and other features.
- [ ] Test the send/get DB to "KYL Manager".
- [ ] Test "KYL Manager" management.

## DevOps
- [ ] Add a simple linter.
- [ ] When tests will be set, add test running session to github actions.

---

## Completed
### Bug & others Fixes
- [x] LaTex view doesn't work.
- [X] Rectify LaTex editor view to be able to see something on the screen and not the big keyboard.
### Enhancements
- [x] Adding LaTex editing and view system.
- [x] Add icon to the tab.
### Refactoring
- [x] Gosh refactoring this monstrosity of files and folder is our priority !