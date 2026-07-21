// End-of-session recap. 'flashcard' mode never grades anything, so it
// gets a simpler "cards reviewed" message instead of a score, and the
// "only wrong answers" restart options are disabled.
export default function SummaryScreen({ mode, results, queueLength, onRestart, onQuit }) {
  const hasScoring = mode !== 'flashcard'
  const correctCount = results.filter((r) => r.correct).length
  const total = results.length
  const wrongCount = total - correctCount

  return (
    <div className="summary-card">
      <p className="field-label">Session terminée</p>

      {hasScoring ? (
        <p className="summary-score">
          {correctCount} / {total}
        </p>
      ) : (
        <p className="summary-score">{queueLength} cartes</p>
      )}

      <p style={{ color: 'var(--ink-soft)', fontSize: 14 }}>
        {!hasScoring
          ? 'Session de flashcards terminée.'
          : wrongCount === 0
            ? 'Toutes les réponses étaient correctes.'
            : `${wrongCount} réponse(s) à retravailler.`}
      </p>

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={() => onRestart({ onlyWrong: false, shuffled: false })}>
          Relancer les questions (même ordre)
        </button>
        <button
          className="btn"
          onClick={() => onRestart({ onlyWrong: true, shuffled: false })}
          disabled={!hasScoring || wrongCount === 0}
        >
          Relancer uniquement les erreurs (même ordre)
        </button>
        <button className="btn" onClick={() => onRestart({ onlyWrong: false, shuffled: true })}>
          Mélanger et tout relancer
        </button>
        <button
          className="btn"
          onClick={() => onRestart({ onlyWrong: true, shuffled: true })}
          disabled={!hasScoring || wrongCount === 0}
        >
          Mélanger et relancer les erreurs
        </button>
        <button className="btn btn-ghost" onClick={onQuit}>
          Quitter la session
        </button>
      </div>
    </div>
  )
}
