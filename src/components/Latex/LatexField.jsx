import { useRef, useState } from 'react'
import MathLiveFormulaComposer from './MathLiveFormulaComposer.jsx'
import LatexPreview from './LatexPreview.jsx'
import { insertLatexAtCursor } from '../../lib/latex/insert.js'

// Drop-in replacement for a plain <textarea> on question/answer fields.
// Keeps free-text typing, and adds two optional aids:
// - a "Σ Formule" button that opens a MathLive formula composer (WYSIWYG)
// - an "Aperçu" button that shows the KaTeX-rendered result
// The user can always type raw LaTeX by hand (wrapped in $...$); MathLive
// is only an optional aid, never mandatory.
export default function LatexField({ value, onChange, onBlur, placeholder, ariaLabel }) {
  const textareaRef = useRef(null)
  const [showPreview, setShowPreview] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)

  function handleInsert(latex) {
    const el = textareaRef.current
    const { newValue, newCursor } = insertLatexAtCursor(el, value, latex)
    onChange(newValue)
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(newCursor, newCursor)
    })
  }

  return (
    <div className="latex-field">
      <div className="latex-field-toolbar">
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setComposerOpen((o) => !o)}
        >
          Σ Formule
        </button>
        <button
          type="button"
          className="btn btn-sm btn-ghost"
          onClick={() => setShowPreview((s) => !s)}
        >
          {showPreview ? 'Masquer aperçu' : 'Aperçu'}
        </button>
      </div>

      {composerOpen && (
        <MathLiveFormulaComposer onInsert={handleInsert} onClose={() => setComposerOpen(false)} />
      )}

      <textarea
        ref={textareaRef}
        className="card-field"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        aria-label={ariaLabel}
      />

      {showPreview && value && (
        <div className="latex-field-preview">
          <LatexPreview text={value} />
        </div>
      )}
    </div>
  )
}
