import LatexField from '../Latex/LatexField.jsx'

// A single editable card row: checkbox, question/answer fields, correction
// mode select, and delete action.
export default function CardRow({
  card,
  isSelected,
  onToggleSelect,
  onFieldChange,
  onBlur,
  onChangeMode,
  onDelete
}) {
  return (
    <div className={`card-row${isSelected ? ' is-selected' : ''}`}>
      <input
        type="checkbox"
        className="card-select"
        checked={isSelected}
        onChange={() => onToggleSelect(card.id)}
        aria-label="Sélectionner cette fiche"
      />

      <LatexField
        value={card.question}
        onChange={(value) => onFieldChange(card.id, 'question', value)}
        onBlur={() => onBlur(card)}
        ariaLabel="Question"
      />

      <LatexField
        value={card.answer}
        onChange={(value) => onFieldChange(card.id, 'answer', value)}
        onBlur={() => onBlur(card)}
        ariaLabel="Réponse"
      />

      <select
        className="mode-select"
        value={card.matchMode === 'strict' ? 'strict' : 'tolerant'}
        onChange={(e) => onChangeMode(card, e.target.value)}
        aria-label="Type de correction"
        title="Type de correction attendue en session"
      >
        <option value="tolerant">Tolérante</option>
        <option value="strict">Exacte</option>
      </select>

      <div className="card-row-actions">
        <button className="btn btn-sm btn-ghost btn-danger" onClick={() => onDelete(card)}>
          Suppr.
        </button>
      </div>
    </div>
  )
}
