// LaTeX templates grouped by category. MathLive's own virtual keyboard
// already covers most of these (fractions, exponents, greek letters,
// operators...), so only the "Physique" group is actually surfaced as
// quick-insert chips in MathLiveFormulaComposer (vectors, time
// derivatives, ℏ... which are less discoverable from the standard
// keyboard). The rest of the file is kept in case more quick shortcuts
// are needed later.
//
// The `■` character marks the cursor position within a template; it is
// stripped before the template is inserted into a live math-field.
export const LATEX_SYMBOL_GROUPS = [
    {
        label: 'Basique',
        symbols: [
            { label: 'a/b', tex: '\\frac{■}{}' },
            { label: 'xⁿ', tex: 'x^{■}' },
            { label: 'xₙ', tex: 'x_{■}' },
            { label: '√x', tex: '\\sqrt{■}' },
            { label: 'ⁿ√x', tex: '\\sqrt[n]{■}' },
            { label: '( )', tex: '\\left(■\\right)' },
        ],
    },
    {
        label: 'Lettres grecques',
        symbols: [
            { label: 'α', tex: '\\alpha' },
            { label: 'β', tex: '\\beta' },
            { label: 'γ', tex: '\\gamma' },
            { label: 'δ', tex: '\\delta' },
            { label: 'Δ', tex: '\\Delta' },
            { label: 'θ', tex: '\\theta' },
            { label: 'λ', tex: '\\lambda' },
            { label: 'μ', tex: '\\mu' },
            { label: 'π', tex: '\\pi' },
            { label: 'σ', tex: '\\sigma' },
            { label: 'φ', tex: '\\varphi' },
            { label: 'ω', tex: '\\omega' },
            { label: 'Ω', tex: '\\Omega' },
        ],
    },
    {
        label: 'Opérateurs',
        symbols: [
            { label: 'Σ', tex: '\\sum_{■}^{}' },
            { label: 'Π', tex: '\\prod_{■}^{}' },
            { label: '∫', tex: '\\int_{■}^{}' },
            { label: '∬', tex: '\\iint' },
            { label: 'lim', tex: '\\lim_{■ \\to }' },
            { label: 'd/dx', tex: '\\frac{d}{dx}■' },
            { label: '∂', tex: '\\partial ■' },
        ],
    },
    {
        label: 'Physique',
        symbols: [
            { label: 'v⃗', tex: '\\vec{■}' },
            { label: 'x̂', tex: '\\hat{■}' },
            { label: 'ẋ', tex: '\\dot{■}' },
            { label: 'ẍ', tex: '\\ddot{■}' },
            { label: '∇', tex: '\\nabla' },
            { label: 'ℏ', tex: '\\hbar' },
            { label: '∞', tex: '\\infty' },
            { label: '°', tex: '■^\\circ' },
        ],
    },
    {
        label: 'Relations',
        symbols: [
            { label: '≈', tex: '\\approx' },
            { label: '≠', tex: '\\neq' },
            { label: '≤', tex: '\\leq' },
            { label: '≥', tex: '\\geq' },
            { label: '∝', tex: '\\propto' },
            { label: '≡', tex: '\\equiv' },
            { label: '∼', tex: '\\sim' },
        ],
    },
    {
        label: 'Ensembles & flèches',
        symbols: [
            { label: '∈', tex: '\\in' },
            { label: '∉', tex: '\\notin' },
            { label: '⊂', tex: '\\subset' },
            { label: '∪', tex: '\\cup' },
            { label: '∩', tex: '\\cap' },
            { label: '∅', tex: '\\emptyset' },
            { label: '→', tex: '\\rightarrow' },
            { label: '⇒', tex: '\\Rightarrow' },
            { label: '↔', tex: '\\leftrightarrow' },
        ],
    },
]
