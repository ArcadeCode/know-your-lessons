// Inserts an already-composed LaTeX expression (typically the output of a
// MathLive <math-field>) into a plain textarea at the cursor position,
// wrapped in `$...$` so LatexPreview picks it up as math.
export function insertLatexAtCursor(textareaEl, currentValue, latex) {
    const value = String(currentValue ?? '')
    const start = textareaEl?.selectionStart ?? value.length
    const end = textareaEl?.selectionEnd ?? value.length
    const before = value.slice(0, start)
    const after = value.slice(end)

    const wrapped = `$${latex}$`
    const newValue = before + wrapped + after
    const newCursor = start + wrapped.length

    return { newValue, newCursor }
}
