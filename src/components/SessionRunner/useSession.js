import { useEffect, useState } from 'react'
import { listDecks, listCards } from '../../db.js'
import { compareAnswers } from '../../answerMatching.js'

function shuffle(arr) {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

// 'typed'     : the user types an answer, checked against the card (existing behavior)
// 'flashcard' : flip-to-reveal, no grading at all
// 'selfgrade' : flip-to-reveal, then the user judges themselves whether they knew it
export const SESSION_MODES = ['typed', 'flashcard', 'selfgrade']

// Owns the entire lifecycle of a study session: deck selection, the
// running queue, the current card's answer state, and the final summary.
// SessionRunner and its child screens are pure presentation on top of
// this hook.
export function useSession(onToast) {
  const [phase, setPhase] = useState('setup') // 'setup' | 'running' | 'summary'
  const [decks, setDecks] = useState([])
  const [selectedDeckIds, setSelectedDeckIds] = useState([])
  const [mode, setMode] = useState('typed')
  const [tolerant, setTolerant] = useState(true)

  const [queue, setQueue] = useState([])
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [mark, setMark] = useState(null) // { correct, distance } | null
  const [flipped, setFlipped] = useState(false)
  const [results, setResults] = useState([]) // [{ card, correct }]

  useEffect(() => {
    listDecks().then(setDecks)
  }, [])

  function toggleDeck(id) {
    setSelectedDeckIds((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    )
  }

  function startSession(cardList) {
    if (cardList.length === 0) {
      onToast('Ce paquet ne contient aucune fiche à réviser')
      return
    }
    setQueue(cardList)
    setIndex(0)
    setResults([])
    setAnswer('')
    setMark(null)
    setFlipped(false)
    setPhase('running')
  }

  async function handleStart() {
    if (selectedDeckIds.length === 0) {
      onToast('Sélectionne au moins un paquet')
      return
    }
    const allCards = (await Promise.all(selectedDeckIds.map((id) => listCards(id)))).flat()
    startSession(allCards)
  }

  function goNext() {
    if (index + 1 >= queue.length) {
      setPhase('summary')
      return
    }
    setIndex((i) => i + 1)
    setAnswer('')
    setMark(null)
    setFlipped(false)
  }

  // --- 'typed' mode ---

  function handleSubmitAnswer(e) {
    e.preventDefault()
    if (mark) {
      goNext()
      return
    }
    const current = queue[index]
    // The session-level toggle allows (or forbids) tolerant correction; if
    // disabled, everything is graded strictly. If enabled, each card
    // applies its own setting (tolerant by default, or strict for
    // short/precise answers like "1+1 ? -> 2").
    const effectiveMode = tolerant ? (current.matchMode === 'strict' ? 'strict' : 'tolerant') : 'strict'
    const result = compareAnswers(answer, current.answer, effectiveMode)
    setMark(result)
    setResults((prev) => [...prev, { card: current, correct: result.correct }])
  }

  // --- 'flashcard' / 'selfgrade' modes ---

  function flipCard() {
    setFlipped(true)
  }

  function handleSelfGrade(correct) {
    setResults((prev) => [...prev, { card: queue[index], correct }])
    goNext()
  }

  // --- summary / restart ---

  function restart({ onlyWrong, shuffled }) {
    let base = onlyWrong ? results.filter((r) => !r.correct).map((r) => r.card) : queue
    if (shuffled) base = shuffle(base)
    startSession(base)
  }

  function quitToSetup() {
    setPhase('setup')
    setQueue([])
    setResults([])
  }

  return {
    // setup
    decks,
    selectedDeckIds,
    toggleDeck,
    mode,
    setMode,
    tolerant,
    setTolerant,
    handleStart,
    // running
    phase,
    queue,
    index,
    answer,
    setAnswer,
    mark,
    flipped,
    flipCard,
    handleSubmitAnswer,
    handleSelfGrade,
    goNext,
    quitToSetup,
    // summary
    results,
    restart
  }
}
