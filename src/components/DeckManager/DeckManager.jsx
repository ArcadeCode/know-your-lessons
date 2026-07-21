import { useDeckManager } from './useDeckManager.js'
import DeckSidebar from './DeckSidebar.jsx'
import CardListToolbar from './CardListToolbar.jsx'
import CardRow from './CardRow.jsx'
import NewCardForm from './NewCardForm.jsx'

// Top-level screen for managing decks and their cards. State lives in
// useDeckManager; the deck header and export bar are small and used only
// here, so they stay inline rather than becoming their own files.
export default function DeckManager({ onToast }) {
  const dm = useDeckManager(onToast)
  const { selectedDeck, cards } = dm

  async function handleCreateDeck() {
    const name = prompt('Nom du nouveau paquet :')
    if (!name || !name.trim()) return
    await dm.createDeck(name)
  }

  async function handleRenameDeck() {
    if (!selectedDeck) return
    const name = prompt('Renommer le paquet :', selectedDeck.name)
    if (!name || !name.trim()) return
    await dm.renameDeck(name)
  }

  async function handleDeleteDeck() {
    if (!selectedDeck) return
    if (!confirm(`Supprimer le paquet "${selectedDeck.name}" et toutes ses fiches ?`)) return
    await dm.deleteDeck()
  }

  async function handleBulkDelete() {
    if (dm.selectedCardIds.size === 0) return
    if (!confirm(`Supprimer ${dm.selectedCardIds.size} fiche(s) sélectionnée(s) ?`)) return
    await dm.bulkDelete()
  }

  return (
    <div className="deck-layout">
      <DeckSidebar
        decks={dm.decks}
        selectedDeckId={dm.selectedDeckId}
        onSelectDeck={dm.setSelectedDeckId}
        onCreateDeck={handleCreateDeck}
        onImportClick={dm.openFilePicker}
        fileInputRef={dm.fileInputRef}
        onFileSelected={dm.handleFileSelected}
      />

      <div className="deck-panel">
        {!selectedDeck && (
          <div className="empty-state">Crée un paquet pour commencer à rédiger tes fiches.</div>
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
              <button className="btn btn-sm" onClick={dm.exportDeck}>Exporter ce paquet (.csv.gz)</button>
              <button className="btn btn-sm" onClick={dm.exportAllDecks}>
                Exporter tous les paquets (1 fichier)
              </button>
            </div>

            {cards.length === 0 && (
              <div className="empty-state">Ce paquet ne contient encore aucune fiche.</div>
            )}

            {cards.length > 0 && (
              <CardListToolbar
                allSelected={dm.allSelected}
                onToggleAll={dm.toggleSelectAll}
                selectedCount={dm.selectedCardIds.size}
                onSetMode={dm.bulkSetMode}
                onBulkDelete={handleBulkDelete}
                onClearSelection={dm.clearSelection}
              />
            )}

            {cards.map((card) => (
              <CardRow
                key={card.id}
                card={card}
                isSelected={dm.selectedCardIds.has(card.id)}
                onToggleSelect={dm.toggleCardSelection}
                onFieldChange={dm.updateCardField}
                onBlur={dm.persistCard}
                onChangeMode={dm.changeCardMode}
                onDelete={dm.deleteCard}
              />
            ))}

            <NewCardForm onSubmit={dm.addCard} />
          </>
        )}
      </div>
    </div>
  )
}
