import Dexie from 'dexie'

// Base locale IndexedDB — stockage de travail principal (offline-first).
// Le format d'échange (import/export) reste du CSV versionné, voir csv.js.
export const db = new Dexie('kyl')

db.version(1).stores({
  decks: 'id, name, updatedAt',
  cards: 'id, deckId, updatedAt, [deckId+order]',
  // Historique des sessions, utilisé pour proposer "relancer les questions
  // n'ayant pas été correctement répondues".
  sessions: 'id, createdAt'
})

export const FORMAT_VERSION = 1

export function newId() {
  return crypto.randomUUID()
}

export async function createDeck(name) {
  const deck = {
    id: newId(),
    name: name.trim(),
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
  await db.decks.add(deck)
  return deck
}

export async function renameDeck(deckId, name) {
  await db.decks.update(deckId, { name: name.trim(), updatedAt: Date.now() })
}

export async function deleteDeck(deckId) {
  await db.transaction('rw', db.decks, db.cards, async () => {
    await db.cards.where('deckId').equals(deckId).delete()
    await db.decks.delete(deckId)
  })
}

export async function listDecks() {
  return db.decks.orderBy('name').toArray()
}

export async function listCards(deckId) {
  return db.cards.where('deckId').equals(deckId).sortBy('order')
}

export async function addCard(deckId, question, answer) {
  const count = await db.cards.where('deckId').equals(deckId).count()
  const card = {
    id: newId(),
    deckId,
    question,
    answer,
    order: count,
    createdAt: Date.now(),
    updatedAt: Date.now()
  }
  await db.cards.add(card)
  await db.decks.update(deckId, { updatedAt: Date.now() })
  return card
}

export async function updateCard(cardId, changes) {
  await db.cards.update(cardId, { ...changes, updatedAt: Date.now() })
}

export async function deleteCard(cardId, deckId) {
  await db.cards.delete(cardId)
  await db.decks.update(deckId, { updatedAt: Date.now() })
}
