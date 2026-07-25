import { useEffect, useRef, useState } from 'react'
import 'mathlive'
import { LATEX_SYMBOL_GROUPS } from '../../lib/latex/symbols.js'

// Quick-insert chips: only the physics symbols, since those are the least
// discoverable ones in MathLive's default virtual keyboard layout.
const QUICK_CHIPS = LATEX_SYMBOL_GROUPS.find((g) => g.label === 'Physique')?.symbols ?? []

// Popover formula editor built on MathLive's <math-field> web component.
// Lets the user compose an expression visually (with MathLive's own
// virtual keyboard) instead of typing raw LaTeX, while still producing
// plain LaTeX as output.
export default function MathLiveFormulaComposer({ onInsert, onClose }) {
  const mfRef = useRef(null)
  const [isEmpty, setIsEmpty] = useState(true)

  useEffect(() => {
    const mf = mfRef.current
    if (!mf) return

    // We control the virtual keyboard visibility ourselves so it appears
    // as soon as the composer opens, even on desktop.
    mf.mathVirtualKeyboardPolicy = 'manual'

    const showKeyboard = () => window.mathVirtualKeyboard?.show()
    const hideKeyboard = () => window.mathVirtualKeyboard?.hide()
    const handleInput = () => setIsEmpty(mf.value.trim().length === 0)

    function handleGeometryChange() {
      const rect = window.mathVirtualKeyboard.boundingRect
      const appEl = document.querySelector('.app')
      if (appEl) {
        appEl.style.paddingBottom = rect.height > 0 ? `${rect.height}px` : ''
      }
      // Une fois la place réservée, on s'assure que le champ édité reste visible.
      if (rect.height > 0) {
        mf.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }
    }

    mf.addEventListener('focusin', showKeyboard)
    mf.addEventListener('input', handleInput)
    window.mathVirtualKeyboard.addEventListener('geometrychange', handleGeometryChange)

    // Open the keyboard right away when the composer mounts.
    mf.focus()
    showKeyboard()

    return () => {
      mf.removeEventListener('focusin', showKeyboard)
      mf.removeEventListener('input', handleInput)
      hideKeyboard()
    }
  }, [])

  function handleQuickInsert(tex) {
    mfRef.current?.insert(tex.replace('■', ''))
    mfRef.current?.focus()
  }

  function handleConfirm() {
    const latex = mfRef.current?.value?.trim()
    if (latex) onInsert(latex)
    onClose()
  }

  return (
    <div className="latex-composer">
      <div className="latex-composer-quick">
        {QUICK_CHIPS.map((sym) => (
          <button
            type="button"
            key={sym.label}
            className="latex-picker-symbol"
            title={sym.tex}
            onClick={() => handleQuickInsert(sym.tex)}
          >
            {sym.label}
          </button>
        ))}
      </div>

      {/* eslint-disable-next-line react/no-unknown-property */}
      <math-field ref={mfRef} class="latex-composer-field"></math-field>

      <div className="latex-composer-actions">
        <button type="button" className="btn btn-sm btn-ghost" onClick={onClose}>
          Annuler
        </button>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          disabled={isEmpty}
          onClick={handleConfirm}
        >
          Insérer
        </button>
      </div>
    </div>
  )
}
