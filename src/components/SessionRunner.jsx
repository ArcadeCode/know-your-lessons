import React, { useEffect, useState } from 'react'
import { listDecks, listCards } from '../db.js'
import { compareAnswers } from '../answerMatching.js'

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export default function SessionRunner({ onToast }) {
  const [phase, setPhase] = useState('setup') // 'setup' | 'running' | 'summary'
  const [decks, setDecks] = useState([])
  const [selectedDeckIds, setSelectedDeckIds] = useState([])
  const [tolerant, setTolerant] = useState(true)

  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [mark, setMark] = useState(null) // { correct, distance } | null
  const [results, setResults] = useState([]) // [{ card, correct }]

  useEffect(() => {
    listDecks().then(setDecks)
  }, [])

  function toggleDeck(id) {
    setSelectedDeckIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    )
  }

  async function startSession(cardList) {
    if (cardList.length === 0) {
      onToast('Ce paquet ne contient aucune fiche à réviser')
      return
    }
    setQueue(cardList)
    setIndex(0)
    setResults([])
    setAnswer('')
    setMark(null)
    setPhase('running')
  }

  async function handleStart() {
    if (selectedDeckIds.length === 0) {
      onToast('Sélectionne au moins un paquet')
      return
    }
    const allCards = (
      await Promise.all(selectedDeckIds.map((id) => listCards(id)))
    ).flat()
    startSession(allCards)
  }

  function handleSubmitAnswer(e) {
    e.preventDefault()
    if (mark) {
      goNext()
      return
    }
    const current = queue[index]
    // La bascule de session autorise (ou non) la tolérance ; si elle est
    // désactivée, tout est corrigé strictement. Si elle est activée, chaque
    // fiche applique son propre réglage (tolérante par défaut, ou exacte
    // pour les réponses courtes/précises comme "1+1 ? -> 2").
    const effectiveMode = tolerant ? (current.matchMode === 'strict' ? 'strict' : 'tolerant') : 'strict'
    const result = compareAnswers(answer, current.answer, effectiveMode)
    setMark(result)
    setResults((prev) => [...prev, { card: current, correct: result.correct }])
  }

  function goNext() {
    if (index + 1 >= queue.length) {
      setPhase('summary')
      return
    }
    setIndex((i) => i + 1)
    setAnswer('')
    setMark(null)
  }

  function restart({ onlyWrong, shuffled }) {
    let base = onlyWrong
      ? results.filter((r) => !r.correct).map((r) => r.card)
      : queue
    if (shuffled) base = shuffle(base)
    startSession(base)
  }

  function quitToSetup() {
    setPhase('setup')
    setQueue([])
    setResults([])
  }

  if (phase === 'setup') {
    return (
      <div className="session-setup">
        {decks.length === 0 ? (
          <div className="empty-state">
            Crée d'abord un paquet dans l'onglet « Paquets » pour pouvoir lancer une session.
          </div>
        ) : (
          <>
            <div>
              <p className="field-label">Paquets à réviser</p>
              <div className="deck-picker">
                {decks.map((deck) => (
                  <button
                    key={deck.id}
                    className={`deck-picker-item${selectedDeckIds.includes(deck.id) ? ' selected' : ''}`}
                    onClick={() => toggleDeck(deck.id)}
                    type="button"
                  >
                    <input
                      type="checkbox"
                      readOnly
                      checked={selectedDeckIds.includes(deck.id)}
                      tabIndex={-1}
                    />
                    {deck.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="session-options">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={tolerant}
                  onChange={(e) => setTolerant(e.target.checked)}
                />
                Autoriser la correction tolérante (s'applique aux fiches marquées « Tolérante »)
              </label>
            </div>

            <div>
              <button className="btn btn-primary" onClick={handleStart}>
                Démarrer la session
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  if (phase === 'running') {
    const current = queue[index]
    return (
      <div>
        <p className="session-progress">
          Question {index + 1} / {queue.length}
        </p>
        <div className="study-card">
          {current.matchMode === 'strict' && (
            <span className="exact-tag">Réponse exacte attendue</span>
          )}
          <p className="study-question">{current.question}</p>
          <form className="answer-form" onSubmit={handleSubmitAnswer}>
            <input
              className="answer-input"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Ta réponse…"
              autoFocus
              disabled={!!mark}
            />
            <button type="submit" className="btn btn-primary">
              {mark ? (index + 1 >= queue.length ? 'Terminer' : 'Suivant') : 'Valider'}
            </button>
          </form>

          {mark && (
            <div className={`mark ${mark.correct ? 'correct' : 'incorrect'}`}>
              <span className="mark-symbol">{mark.correct ? '✓' : '✗'}</span>
              {mark.correct ? (
                <span>Correct</span>
              ) : (
                <span>
                  Réponse attendue : <span className="expected-answer">{current.answer}</span>
                </span>
              )}
            </div>
          )}
        </div>

        <div className="session-footer">
          <button className="btn btn-sm btn-ghost" onClick={quitToSetup}>
            Quitter la session
          </button>
        </div>
      </div>
    )
  }

  // phase === 'summary'
  const correctCount = results.filter((r) => r.correct).length
  const total = results.length
  const wrongCount = total - correctCount

  return (
    <div className="summary-card">
      <p className="field-label">Session terminée</p>
      <p className="summary-score">
        {correctCount} / {total}
      </p>
      <p style={{ color: 'var(--ink-soft)', fontSize: 14 }}>
        {wrongCount === 0
          ? 'Toutes les réponses étaient correctes.'
          : `${wrongCount} réponse(s) à retravailler.`}
      </p>

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={() => restart({ onlyWrong: false, shuffled: false })}>
          Relancer les questions (même ordre)
        </button>
        <button
          className="btn"
          onClick={() => restart({ onlyWrong: true, shuffled: false })}
          disabled={wrongCount === 0}
        >
          Relancer uniquement les erreurs (même ordre)
        </button>
        <button className="btn" onClick={() => restart({ onlyWrong: false, shuffled: true })}>
          Mélanger et tout relancer
        </button>
        <button
          className="btn"
          onClick={() => restart({ onlyWrong: true, shuffled: true })}
          disabled={wrongCount === 0}
        >
          Mélanger et relancer les erreurs
        </button>
        <button className="btn btn-ghost" onClick={quitToSetup}>
          Quitter la session
        </button>
      </div>
    </div>
  )
}
