import LatexPreview from '../Latex/LatexPreview.jsx'

// 'typed' mode: the user types an answer, submits, and gets an
// instant correct/incorrect mark against the expected answer.
export default function TypedAnswerCard({ card, answer, onChangeAnswer, mark, onSubmit, isLast }) {
  return (
    <div className="study-card">
      {card.matchMode === 'strict' && <span className="exact-tag">Réponse exacte attendue</span>}

      <p className="study-question">
        <LatexPreview text={card.question} />
      </p>

      <form className="answer-form" onSubmit={onSubmit}>
        <input
          className="answer-input"
          value={answer}
          onChange={(e) => onChangeAnswer(e.target.value)}
          placeholder="Ta réponse…"
          autoFocus
          disabled={!!mark}
        />
        <button type="submit" className="btn btn-primary">
          {mark ? (isLast ? 'Terminer' : 'Suivant') : 'Valider'}
        </button>
      </form>

      {mark && (
        <div className={`mark ${mark.correct ? 'correct' : 'incorrect'}`}>
          <span className="mark-symbol">{mark.correct ? '✓' : '✗'}</span>
          {mark.correct ? (
            <span>Correct</span>
          ) : (
            <span>
              Réponse attendue :{' '}
              <span className="expected-answer">
                <LatexPreview text={card.answer} />
              </span>
            </span>
          )}
        </div>
      )}
    </div>
  )
}
