import { useSession } from './useSession.js'
import SetupScreen from './SetupScreen.jsx'
import TypedAnswerCard from './TypedAnswerCard.jsx'
import FlipCard from './FlipCard.jsx'
import SummaryScreen from './SummaryScreen.jsx'

// Thin orchestrator: state and logic live in useSession. The "running"
// screen is just a small dispatch between TypedAnswerCard and FlipCard,
// so it stays inline here rather than becoming its own file.
export default function SessionRunner({ onToast }) {
  const session = useSession(onToast)

  if (session.phase === 'setup') {
    return (
      <SetupScreen
        decks={session.decks}
        selectedDeckIds={session.selectedDeckIds}
        onToggleDeck={session.toggleDeck}
        mode={session.mode}
        onChangeMode={session.setMode}
        tolerant={session.tolerant}
        onChangeTolerant={session.setTolerant}
        onStart={session.handleStart}
      />
    )
  }

  if (session.phase === 'running') {
    const current = session.queue[session.index]
    const isLast = session.index + 1 >= session.queue.length

    return (
      <div>
        <p className="session-progress">
          Question {session.index + 1} / {session.queue.length}
        </p>

        {session.mode === 'typed' ? (
          <TypedAnswerCard
            card={current}
            answer={session.answer}
            onChangeAnswer={session.setAnswer}
            mark={session.mark}
            onSubmit={session.handleSubmitAnswer}
            isLast={isLast}
          />
        ) : (
          <FlipCard
            card={current}
            mode={session.mode}
            flipped={session.flipped}
            onFlip={session.flipCard}
            onNext={session.goNext}
            onSelfGrade={session.handleSelfGrade}
            isLast={isLast}
          />
        )}

        <div className="session-footer">
          <button className="btn btn-sm btn-ghost" onClick={session.quitToSetup}>
            Quitter la session
          </button>
        </div>
      </div>
    )
  }

  // phase === 'summary'
  return (
    <SummaryScreen
      mode={session.mode}
      results={session.results}
      queueLength={session.queue.length}
      onRestart={session.restart}
      onQuit={session.quitToSetup}
    />
  )
}
