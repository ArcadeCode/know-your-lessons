import { useCallback, useEffect, useRef, useState } from 'react'
import {
  listDecks,
  listCards,
  createDeck as createDeckInDb,
  renameDeck as renameDeckInDb,
  deleteDeck as deleteDeckInDb,
  addCard as addCardInDb,
  updateCard as updateCardInDb,
  deleteCard as deleteCardInDb,
  deleteCards as deleteCardsInDb,
  setCardsMatchMode as setCardsMatchModeInDb
} from '../../db.js'
import { exportDeckAsFile, exportAllDecksAsSingleFile, importFile } from '../../lib/csvFile.js'

// Single hook backing the whole DeckManager screen: deck list + selection,
// cards of the selected deck, checkbox selection for bulk actions, and
// file import/export. Everything here is scoped to this screen only
// (nothing is reused elsewhere), hence living next to DeckManager.jsx
// rather than in a shared hooks/ folder.
export function useDeckManager(onToast) {
  // --- decks ---
  const [decks, setDecks] = useState([])
  const [selectedDeckId, setSelectedDeckId] = useState(null)

  const refreshDecks = useCallback(async () => {
    const list = await listDecks()
    setDecks(list)
    return list
  }, [])

  useEffect(() => {
    refreshDecks().then((list) => {
      if (list.length > 0) setSelectedDeckId(list[0].id)
    })
  }, [refreshDecks])

  const selectedDeck = decks.find((d) => d.id === selectedDeckId) || null

  async function createDeck(name) {
    const deck = await createDeckInDb(name)
    await refreshDecks()
    setSelectedDeckId(deck.id)
  }

  async function renameDeck(name) {
    if (!selectedDeck) return
    await renameDeckInDb(selectedDeck.id, name)
    await refreshDecks()
  }

  async function deleteDeck() {
    if (!selectedDeck) return
    await deleteDeckInDb(selectedDeck.id)
    const list = await refreshDecks()
    setSelectedDeckId(list[0]?.id ?? null)
  }

  // --- cards of the selected deck ---
  const [cards, setCards] = useState([])

  const refreshCards = useCallback(async () => {
    if (!selectedDeckId) {
      setCards([])
      return
    }
    setCards(await listCards(selectedDeckId))
  }, [selectedDeckId])

  useEffect(() => {
    refreshCards()
  }, [refreshCards])

  async function addCard(question, answer, matchMode) {
    if (!selectedDeckId || !question.trim() || !answer.trim()) return
    await addCardInDb(selectedDeckId, question.trim(), answer.trim(), matchMode)
    await refreshCards()
  }

  // Updates local state immediately so the textarea stays responsive; the
  // actual DB write happens on blur, see persistCard.
  function updateCardField(cardId, field, value) {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, [field]: value } : c)))
  }

  async function persistCard(card) {
    await updateCardInDb(card.id, { question: card.question, answer: card.answer })
  }

  async function changeCardMode(card, mode) {
    updateCardField(card.id, 'matchMode', mode)
    await updateCardInDb(card.id, { matchMode: mode })
  }

  async function deleteCard(card) {
    await deleteCardInDb(card.id, card.deckId)
    await refreshCards()
  }

  // --- checkbox selection for bulk actions ---
  const [selectedCardIds, setSelectedCardIds] = useState(new Set())

  // Reset selection whenever the visible deck changes.
  useEffect(() => {
    setSelectedCardIds(new Set())
  }, [selectedDeckId])

  function toggleCardSelection(cardId) {
    setSelectedCardIds((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) next.delete(cardId)
      else next.add(cardId)
      return next
    })
  }

  function toggleSelectAll() {
    setSelectedCardIds((prev) =>
      prev.size === cards.length ? new Set() : new Set(cards.map((c) => c.id))
    )
  }

  function clearSelection() {
    setSelectedCardIds(new Set())
  }

  const allSelected = cards.length > 0 && selectedCardIds.size === cards.length

  async function bulkDelete() {
    if (selectedCardIds.size === 0) return
    await deleteCardsInDb([...selectedCardIds], selectedDeckId)
    clearSelection()
    await refreshCards()
  }

  async function bulkSetMode(mode) {
    if (selectedCardIds.size === 0) return
    await setCardsMatchModeInDb([...selectedCardIds], mode, selectedDeckId)
    await refreshCards()
    onToast(
      mode === 'strict'
        ? 'Correction exacte appliquée à la sélection'
        : 'Correction tolérante appliquée à la sélection'
    )
  }

  // --- import / export ---
  const fileInputRef = useRef(null)

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  async function exportDeck() {
    if (!selectedDeck) return
    await exportDeckAsFile(selectedDeck.name, cards)
    onToast('Paquet exporté (.csv.gz)')
  }

  async function exportAllDecks() {
    const all = await listDecks()
    if (all.length === 0) {
      onToast('Aucun paquet à exporter')
      return
    }
    const withCards = await Promise.all(
      all.map(async (deck) => ({ deck, cards: await listCards(deck.id) }))
    )
    await exportAllDecksAsSingleFile(withCards)
    onToast('Tous les paquets ont été exportés dans un seul fichier')
  }

  async function importMultipleDecks(decksData) {
    let totalCards = 0
    let lastDeckId = null
    for (const d of decksData) {
      const deck = await createDeckInDb(d.name)
      for (const c of d.cards) {
        if (c.question.trim() || c.answer.trim()) {
          await addCardInDb(deck.id, c.question, c.answer, c.matchMode)
          totalCards++
        }
      }
      lastDeckId = deck.id
    }
    await refreshDecks()
    setSelectedDeckId(lastDeckId)
    onToast(`${decksData.length} paquet(s) et ${totalCards} fiche(s) importés`)
  }

  async function importSingleDeck(fileName, parsedCards) {
    if (parsedCards.length === 0) {
      onToast('Aucune fiche trouvée dans ce fichier')
      return
    }
    const deckName = fileName.replace(/\.(csv|csv\.gz|gz)$/i, '')
    const deck = await createDeckInDb(deckName)
    for (const c of parsedCards) {
      if (c.question.trim() || c.answer.trim()) {
        await addCardInDb(deck.id, c.question, c.answer, c.matchMode)
      }
    }
    await refreshDecks()
    setSelectedDeckId(deck.id)
    onToast(`${parsedCards.length} fiche(s) importée(s) dans "${deckName}"`)
  }

  async function handleFileSelected(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    try {
      const parsed = await importFile(file)
      if (parsed.decks) {
        await importMultipleDecks(parsed.decks)
      } else {
        await importSingleDeck(file.name, parsed.cards)
      }
    } catch (err) {
      console.error(err)
      onToast("Échec de l'import : fichier illisible")
    }
  }

  return {
    decks,
    selectedDeck,
    selectedDeckId,
    setSelectedDeckId,
    createDeck,
    renameDeck,
    deleteDeck,

    cards,
    addCard,
    updateCardField,
    persistCard,
    changeCardMode,
    deleteCard,

    selectedCardIds,
    allSelected,
    toggleCardSelection,
    toggleSelectAll,
    clearSelection,
    bulkDelete,
    bulkSetMode,

    fileInputRef,
    openFilePicker,
    exportDeck,
    exportAllDecks,
    handleFileSelected
  }
}
