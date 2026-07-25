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
- [ ] When adding a new Card with only the question or the answer field wrote and pressing "Ajouter" the card will not be saved and all work on will be deleted, need refacto to add uncompleted cards and show them in `SessionRunner` only if completed.

## Enhancements
- [ ] Add a complete "edit card" button to have a better editing space and remove unused visual informations on the screen.
- [ ] The phone interface need a better responsive design, especially need DeckManager component. 
- [ ] Added the flashcard reminder utility using the "KYL Manager" discord bot.

## Features
- [ ] Adding the Discord bot "KYL Manager" for storing all decks to Discord for multi-device usage.
- [ ] Add "MCQ" cards to provide a new type of answer.
- [ ] Add "Link columns" cards to provide a new type of answer where multiple columns need to be linked between the others.

## Documentation
- [ ] Yeah so... For now they're is no doc soooo we need to fix that.
- [ ] Add "KYL Manager" Api on his own page.

## Refactoring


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