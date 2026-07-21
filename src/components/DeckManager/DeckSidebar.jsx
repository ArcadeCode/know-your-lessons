// Left column of DeckManager: lists all decks and exposes deck creation
// and file import entry points.
export default function DeckSidebar({
  decks,
  selectedDeckId,
  onSelectDeck,
  onCreateDeck,
  onImportClick,
  fileInputRef,
  onFileSelected
}) {
  return (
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
          onClick={() => onSelectDeck(deck.id)}
        >
          <span>{deck.name}</span>
        </button>
      ))}

      <div className="deck-sidebar-footer">
        <button className="btn btn-sm btn-primary" onClick={onCreateDeck}>
          + Paquet
        </button>
        <button className="btn btn-sm" onClick={onImportClick}>
          Importer
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.gz"
          className="visually-hidden"
          onChange={onFileSelected}
        />
      </div>
    </div>
  )
}
