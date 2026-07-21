// Deck selection + mode selection + (mode-dependent) options, shown before
// a session starts. The mode picker is small and only used here, so it
// stays inline rather than becoming its own file.
export default function SetupScreen({
  decks,
  selectedDeckIds,
  onToggleDeck,
  mode,
  onChangeMode,
  tolerant,
  onChangeTolerant,
  onStart
}) {
  if (decks.length === 0) {
    return (
      <div className="empty-state">
        Crée d'abord un paquet dans l'onglet « Paquets » pour pouvoir lancer une session.
      </div>
    )
  }

  return (
    <div className="session-setup">
      <div>
        <p className="field-label">Paquets à réviser</p>
        <div className="deck-picker">
          {decks.map((deck) => (
            <button
              key={deck.id}
              className={`deck-picker-item${selectedDeckIds.includes(deck.id) ? ' selected' : ''}`}
              onClick={() => onToggleDeck(deck.id)}
              type="button"
            >
              <input type="checkbox" readOnly checked={selectedDeckIds.includes(deck.id)} tabIndex={-1} />
              {deck.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="field-label">Mode de révision</p>
        <div className="mode-picker">
          <label>
            <input type="radio" checked={mode === 'typed'} onChange={() => onChangeMode('typed')} />
            Réponse tapée (avec correction)
          </label>
          <label>
            <input type="radio" checked={mode === 'flashcard'} onChange={() => onChangeMode('flashcard')} />
            Flashcards simples (pas de saisie)
          </label>
          <label>
            <input type="radio" checked={mode === 'selfgrade'} onChange={() => onChangeMode('selfgrade')} />
            Auto-évaluation (je juge moi-même)
          </label>
        </div>
      </div>

      {mode === 'typed' && (
        <div className="session-options">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={tolerant}
              onChange={(e) => onChangeTolerant(e.target.checked)}
            />
            Autoriser la correction tolérante (s'applique aux fiches marquées « Tolérante »)
          </label>
        </div>
      )}

      <div>
        <button className="btn btn-primary" onClick={onStart}>
          Démarrer la session
        </button>
      </div>
    </div>
  )
}
