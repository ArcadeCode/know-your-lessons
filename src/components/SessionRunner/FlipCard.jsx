import LatexPreview from '../Latex/LatexPreview.jsx'

// Shared UI for 'flashcard' and 'selfgrade' modes: show the question,
// flip to reveal the answer, then either move on (flashcard) or grade
// yourself (selfgrade).
export default function FlipCard({ card, mode, flipped, onFlip, onNext, onSelfGrade, isLast }) {
  return (
    <div className="study-card flip-card">
      <p className="study-question">
        <LatexPreview text={card.question} />
      </p>

      {flipped && (
        <div className="flip-answer">
          <p className="field-label">Réponse</p>
          <p className="study-answer">
            <LatexPreview text={card.answer} />
          </p>
        </div>
      )}

      {!flipped ? (
        <button className="btn btn-primary" onClick={onFlip}>
          Retourner la carte
        </button>
      ) : mode === 'flashcard' ? (
        <button className="btn btn-primary" onClick={onNext}>
          {isLast ? 'Terminer' : 'Carte suivante'}
        </button>
      ) : (
        <div className="self-grade-buttons">
          <button className="btn btn-danger" onClick={() => onSelfGrade(false)}>
            Je ne savais pas ✗
          </button>
          <button className="btn btn-correct" onClick={() => onSelfGrade(true)}>
            Je savais ✓
          </button>
        </div>
      )}
    </div>
  )
}
