import React, { useMemo } from 'react'
import katex from 'katex'

// Splits mixed content like "text $inline$ text $$block$$" and renders
// each math segment through KaTeX, leaving plain text untouched.
function renderMixedLatex(text) {
  const str = String(text ?? '')
  const parts = []
  const regex = /\$\$([^$]+)\$\$|\$([^$]+)\$/g
  let lastIndex = 0
  let match
  let key = 0

  while ((match = regex.exec(str)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', content: str.slice(lastIndex, match.index), key: key++ })
    }
    const isBlock = match[1] !== undefined
    const tex = isBlock ? match[1] : match[2]
    let html
    try {
      html = katex.renderToString(tex, { throwOnError: false, displayMode: isBlock })
    } catch {
      html = null
    }
    parts.push({ type: 'math', html, raw: tex, key: key++ })
    lastIndex = regex.lastIndex
  }

  if (lastIndex < str.length) {
    parts.push({ type: 'text', content: str.slice(lastIndex), key: key++ })
  }

  return parts
}

// Read-only renderer for question/answer text that may contain inline or
// block LaTeX. Used in the deck editor preview and during study sessions.
export default function LatexPreview({ text, className }) {
  const parts = useMemo(() => renderMixedLatex(text), [text])

  return (
    <span className={className}>
      {parts.map((part) =>
        part.type === 'text' ? (
          <React.Fragment key={part.key}>{part.content}</React.Fragment>
        ) : part.html ? (
          <span key={part.key} dangerouslySetInnerHTML={{ __html: part.html }} />
        ) : (
          // Invalid LaTeX: fall back to showing the raw source so the
          // author notices something is wrong instead of silently hiding it.
          <code key={part.key} className="latex-error">
            ${part.raw}$
          </code>
        )
      )}
    </span>
  )
}
