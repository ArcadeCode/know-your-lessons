import React, { useEffect, useState, useCallback, useRef } from 'react'
import {
  listDecks,
  listCards,
  createDeck,
  renameDeck,
  deleteDeck,
  addCard,
  updateCard,
  deleteCard,
  deleteCards,
  setCardsMatchMode
} from '../db.js'
import { exportDeckAsFile, exportAllDecksAsSingleFile, importFile } from '../csv.js'

export default function DeckManager({ onToast }) {
  const [decks, setDecks] = useState([])
  const [selectedDeckId, setSelectedDeckId] = useState(null)
  const [cards, setCards] = useState([])
  const [selectedCardIds, setSelectedCardIds] = useState(new Set())
  const [newQuestion, setNewQuestion] = useState('')
  const [newAnswer, setNewAnswer] = useState('')
  const [newMode, setNewMode] = useState('tolerant')
  const fileInputRef = useRef(null)

  const refreshDecks = useCallback(async () => {
    const d = await listDecks()
    setDecks(d)
    return d
  }, [])

  const refreshCards = useCallback(async (deckId) => {
    if (!deckId) {
      setCards([])
      return
    }
    setCards(await listCards(deckId))
  }, [])

  useEffect(() => {
    refreshDecks().then((d) => {
      if (d.length > 0) setSelectedDeckId(d[0].id)
    })
  }, [refreshDecks])

  useEffect(() => {
    refreshCards(selectedDeckId)
    setSelectedCardIds(new Set())
  }, [selectedDeckId, refreshCards])

  const selectedDeck = decks.find((d) => d.id === selectedDeckId) || null

  async function handleCreateDeck() {
    const name = prompt('Nom du nouveau paquet :')
    if (!name || !name.trim()) return
    const deck = await createDeck(name)
    await refreshDecks()
    setSelectedDeckId(deck.id)
  }

  async function handleRenameDeck() {
    if (!selectedDeck) return
    const name = prompt('Renommer le paquet :', selectedDeck.name)
    if (!name || !name.trim()) return
    await renameDeck(selectedDeck.id, name)
    await refreshDecks()
  }

  async function handleDeleteDeck() {
    if (!selectedDeck) return
    if (!confirm(`Supprimer le paquet "${selectedDeck.name}" et toutes ses fiches ?`)) return
    await deleteDeck(selectedDeck.id)
    const d = await refreshDecks()
    setSelectedDeckId(d[0]?.id ?? null)
  }

  async function handleAddCard(e) {
    e.preventDefault()
    if (!selectedDeckId || !newQuestion.trim() || !newAnswer.trim()) return
    await addCard(selectedDeckId, newQuestion.trim(), newAnswer.trim(), newMode)
    setNewQuestion('')
    setNewAnswer('')
    setNewMode('tolerant')
    await refreshCards(selectedDeckId)
  }

  function handleUpdateCard(cardId, field, value) {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, [field]: value } : c)))
  }

  async function handleBlurCard(card) {
    await updateCard(card.id, { question: card.question, answer: card.answer })
  }

  async function handleChangeCardMode(card, mode) {
    handleUpdateCard(card.id, 'matchMode', mode)
    await updateCard(card.id, { matchMode: mode })
  }

  async function handleDeleteCard(card) {
    await deleteCard(card.id, card.deckId)
    await refreshCards(selectedDeckId)
  }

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

  async function handleBulkDelete() {
    if (selectedCardIds.size === 0) return
    if (!confirm(`Supprimer ${selectedCardIds.size} fiche(s) sélectionnée(s) ?`)) return
    await deleteCards([...selectedCardIds], selectedDeckId)
    setSelectedCardIds(new Set())
    await refreshCards(selectedDeckId)
  }

  async function handleBulkSetMode(mode) {
    if (selectedCardIds.size === 0) return
    await setCardsMatchMode([...selectedCardIds], mode, selectedDeckId)
    await refreshCards(selectedDeckId)
    onToast(
      mode === 'strict'
        ? 'Correction exacte appliquée à la sélection'
        : 'Correction tolérante appliquée à la sélection'
    )
  }

  async function handleExportDeck() {
    if (!selectedDeck) return
    await exportDeckAsFile(selectedDeck.name, cards)
    onToast('Paquet exporté (.csv.gz)')
  }

  async function handleExportAll() {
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

  async function handleImportClick() {
    fileInputRef.current?.click()
  }

  async function handleImportFile(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const parsed = await importFile(file)

      if (parsed.decks) {
        // Fichier multi-paquets (ex. généré par "exporter tous les paquets")
        let totalCards = 0
        let lastDeckId = null
        for (const d of parsed.decks) {
          const deck = await createDeck(d.name)
          for (const c of d.cards) {
            if (c.question.trim() || c.answer.trim()) {
              await addCard(deck.id, c.question, c.answer, c.matchMode)
              totalCards++
            }
          }
          lastDeckId = deck.id
        }
        await refreshDecks()
        setSelectedDeckId(lastDeckId)
        onToast(`${parsed.decks.length} paquet(s) et ${totalCards} fiche(s) importés`)
        return
      }

      if (parsed.cards.length === 0) {
        onToast('Aucune fiche trouvée dans ce fichier')
        return
      }
      const deckName = file.name.replace(/\.(csv|csv\.gz|gz)$/i, '')
      const deck = await createDeck(deckName)
      for (const c of parsed.cards) {
        if (c.question.trim() || c.answer.trim()) {
          await addCard(deck.id, c.question, c.answer, c.matchMode)
        }
      }
      await refreshDecks()
      setSelectedDeckId(deck.id)
      onToast(`${parsed.cards.length} fiche(s) importée(s) dans "${deckName}"`)
    } catch (err) {
      console.error(err)
      onToast("Échec de l'import : fichier illisible")
    }
  }

  const allSelected = cards.length > 0 && selectedCardIds.size === cards.length

  return (
    <div className="deck-layout">
      <div className="deck-sidebar">
        {decks.length === 0 && (
          <div style={{ padding: 16, fontSize: 13, color: 'var(--ink-soft)' }}>
            Aucun paquet pour l'instant.
          </div>
        )}
        {decks.map((deck) => (
          <button
            key={deck.id}
            className={`deck-list-item${deck.id === selectedDeckId ? ' active' : ''}`}
            onClick={() => setSelectedDeckId(deck.id)}
          >
            <span>{deck.name}</span>
          </button>
        ))}
        <div className="deck-sidebar-footer">
          <button className="btn btn-sm btn-primary" onClick={handleCreateDeck}>
            + Paquet
          </button>
          <button className="btn btn-sm" onClick={handleImportClick}>
            Importer
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.gz"
            className="visually-hidden"
            onChange={handleImportFile}
          />
        </div>
      </div>

      <div className="deck-panel">
        {!selectedDeck && (
          <div className="empty-state">
            Crée un paquet pour commencer à rédiger tes fiches.
          </div>
        )}

        {selectedDeck && (
          <>
            <div className="deck-panel-header">
              <h2 className="deck-panel-title">{selectedDeck.name}</h2>
              <div className="deck-panel-actions">
                <button className="btn btn-sm" onClick={handleRenameDeck}>Renommer</button>
                <button className="btn btn-sm btn-danger" onClick={handleDeleteDeck}>Supprimer</button>
              </div>
            </div>

            <div className="import-export-bar" style={{ marginBottom: 18 }}>
              <button className="btn btn-sm" onClick={handleExportDeck}>Exporter ce paquet (.csv.gz)</button>
              <button className="btn btn-sm" onClick={handleExportAll}>
                Exporter tous les paquets (1 fichier)
              </button>
            </div>

            {cards.length === 0 && (
              <div className="empty-state">Ce paquet ne contient encore aucune fiche.</div>
            )}

            {cards.length > 0 && (
              <div className="list-toolbar">
                <label className="select-all-label">
                  <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} />
                  Tout sélectionner
                </label>

                {selectedCardIds.size > 0 && (
                  <div className="bulk-toolbar" role="toolbar" aria-label="Actions groupées">
                    <span className="bulk-count">{selectedCardIds.size} sélectionnée(s)</span>
                    <button className="btn btn-sm" onClick={() => handleBulkSetMode('tolerant')}>
                      Marquer tolérante
                    </button>
                    <button className="btn btn-sm" onClick={() => handleBulkSetMode('strict')}>
                      Marquer exacte
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={handleBulkDelete}>
                      Supprimer la sélection
                    </button>
                    <button className="btn btn-sm btn-ghost" onClick={() => setSelectedCardIds(new Set())}>
                      Désélectionner
                    </button>
                  </div>
                )}
              </div>
            )}

            {cards.map((card) => (
              <div className={`card-row${selectedCardIds.has(card.id) ? ' is-selected' : ''}`} key={card.id}>
                <input
                  type="checkbox"
                  className="card-select"
                  checked={selectedCardIds.has(card.id)}
                  onChange={() => toggleCardSelection(card.id)}
                  aria-label="Sélectionner cette fiche"
                />
                <textarea
                  className="card-field"
                  value={card.question}
                  onChange={(e) => handleUpdateCard(card.id, 'question', e.target.value)}
                  onBlur={() => handleBlurCard(card)}
                  aria-label="Question"
                />
                <textarea
                  className="card-field"
                  value={card.answer}
                  onChange={(e) => handleUpdateCard(card.id, 'answer', e.target.value)}
                  onBlur={() => handleBlurCard(card)}
                  aria-label="Réponse"
                />
                <select
                  className="mode-select"
                  value={card.matchMode === 'strict' ? 'strict' : 'tolerant'}
                  onChange={(e) => handleChangeCardMode(card, e.target.value)}
                  aria-label="Type de correction"
                  title="Type de correction attendue en session"
                >
                  <option value="tolerant">Tolérante</option>
                  <option value="strict">Exacte</option>
                </select>
                <div className="card-row-actions">
                  <button className="btn btn-sm btn-ghost btn-danger" onClick={() => handleDeleteCard(card)}>
                    Suppr.
                  </button>
                </div>
              </div>
            ))}

            <form className="new-card-form" onSubmit={handleAddCard}>
              <span className="card-punch" aria-hidden="true" />
              <div>
                <p className="field-label">Nouvelle question</p>
                <textarea
                  className="card-field"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="Question…"
                />
              </div>
              <div>
                <p className="field-label">Réponse attendue</p>
                <textarea
                  className="card-field"
                  value={newAnswer}
                  onChange={(e) => setNewAnswer(e.target.value)}
                  placeholder="Réponse…"
                />
              </div>
              <div>
                <p className="field-label">Correction</p>
                <select
                  className="mode-select"
                  value={newMode}
                  onChange={(e) => setNewMode(e.target.value)}
                >
                  <option value="tolerant">Tolérante</option>
                  <option value="strict">Exacte</option>
                </select>
              </div>
              <div className="card-row-actions">
                <button type="submit" className="btn btn-sm btn-primary">Ajouter</button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
