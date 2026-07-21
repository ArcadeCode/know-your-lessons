import { useState } from 'react'
import LatexField from '../Latex/LatexField.jsx'

// Self-contained "add card" form. Owns its own draft state and resets
// itself after a successful submit, so the parent only needs to handle
// the final (question, answer, mode) triplet.
export default function NewCardForm({ onSubmit }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [mode, setMode] = useState('tolerant')

  function handleSubmit(e) {
    e.preventDefault()
    onSubmit(question, answer, mode)
    setQuestion('')
    setAnswer('')
    setMode('tolerant')
  }

  return (
    <form className="new-card-form" onSubmit={handleSubmit}>
      <span className="card-punch" aria-hidden="true" />

      <div>
        <p className="field-label">Nouvelle question</p>
        <LatexField
          value={question}
          onChange={setQuestion}
          placeholder="Question…"
          ariaLabel="Nouvelle question"
        />
      </div>

      <div>
        <p className="field-label">Réponse attendue</p>
        <LatexField
          value={answer}
          onChange={setAnswer}
          placeholder="Réponse…"
          ariaLabel="Nouvelle réponse"
        />
      </div>

      <div>
        <p className="field-label">Correction</p>
        <select className="mode-select" value={mode} onChange={(e) => setMode(e.target.value)}>
          <option value="tolerant">Tolérante</option>
          <option value="strict">Exacte</option>
        </select>
      </div>

      <div className="card-row-actions">
        <button type="submit" className="btn btn-sm btn-primary">
          Ajouter
        </button>
      </div>
    </form>
  )
}
