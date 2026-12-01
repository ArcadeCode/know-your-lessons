// Normalise une chaîne : minuscule, accents retirés, ponctuation retirée,
// espaces multiples réduits.
export function normalize(str) {
    return String(str ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // retire les accents
        .toLowerCase()
        .replace(/[.,;:!?'"()\-_/\\]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
}

// Distance de Levenshtein classique.
function levenshtein(a, b) {
    const m = a.length
    const n = b.length
    if (m === 0) return n
    if (n === 0) return m
    const dp = new Array(n + 1)
    for (let j = 0; j <= n; j++) dp[j] = j
    for (let i = 1; i <= m; i++) {
        let prev = dp[0]
        dp[0] = i
        for (let j = 1; j <= n; j++) {
            const tmp = dp[j]
            dp[j] = Math.min(
                dp[j] + 1, // suppression
                dp[j - 1] + 1, // insertion
                prev + (a[i - 1] === b[j - 1] ? 0 : 1), // substitution
            )
            prev = tmp
        }
    }
    return dp[n]
}

// Retire un `s` final isolé sur chaque mot (pluriel oublié/ajouté).
function stripTrailingS(str) {
    return str
        .split(' ')
        .map((word) => (word.length > 1 && word.endsWith('s') ? word.slice(0, -1) : word))
        .join(' ')
}

/**
 * Compare la réponse de l'utilisateur à la réponse attendue.
 * mode: 'strict' | 'tolerant'
 * Retourne { correct: boolean, distance: number }
 */
export function compareAnswers(userAnswer, expectedAnswer, mode = 'tolerant') {
    const rawUser = String(userAnswer ?? '').trim()
    const rawExpected = String(expectedAnswer ?? '').trim()

    if (mode === 'strict') {
        return { correct: rawUser === rawExpected, distance: rawUser === rawExpected ? 0 : -1 }
    }

    const nUser = stripTrailingS(normalize(rawUser))
    const nExpected = stripTrailingS(normalize(rawExpected))

    if (nUser === nExpected) return { correct: true, distance: 0 }

    const distance = levenshtein(nUser, nExpected)
    const threshold = toleranceThreshold(nExpected.length)
    return { correct: distance <= threshold, distance }
}

// Tolérance proportionnelle à la longueur de la réponse attendue.
// Sur une réponse très courte (ex. "2" pour 1+1), une distance de 1 suffit
// à transformer n'importe quel caractère en n'importe quel autre : autoriser
// une tolérance dans ce cas rendrait quasiment toute réponse "correcte".
// On exige donc une correspondance exacte (après normalisation) en dessous
// de 3 caractères, et on ne tolère qu'une seule faute jusqu'à 8 caractères.
function toleranceThreshold(expectedLength) {
    if (expectedLength <= 2) return 0
    if (expectedLength <= 8) return 1
    return Math.floor(expectedLength / 8)
}
