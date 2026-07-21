import { FORMAT_VERSION } from '../db.js'

// Pure text <-> data format, no I/O (no file access, no compression).
// Mirrors the shape of Python's `json` module: a small namespace with a
// parse/stringify pair, kept deliberately dependency-free so it can be
// unit-tested in isolation from the browser file APIs used in csvFile.js.

const DECK_MARKER = '#kyl-deck:'

function parseCsvLine(line) {
  const fields = []
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (inQuotes) {
      if (c === '"') {
        if (line[i + 1] === '"') {
          cur += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cur += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      fields.push(cur)
      cur = ''
    } else {
      cur += c
    }
  }
  fields.push(cur)
  return fields
}

function escapeCsvField(value) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"'
  }
  return str
}

function normalizeMode(mode) {
  return mode === 'strict' ? 'strict' : 'tolerant'
}

function parseCardLines(lines) {
  const cards = []
  for (const line of lines) {
    if (line.length === 0) continue
    if (line.toLowerCase().startsWith('question,answer')) continue
    const [question, answer, mode] = parseCsvLine(line)
    if (question === undefined) continue
    cards.push({ question: question ?? '', answer: answer ?? '', matchMode: normalizeMode(mode) })
  }
  return cards
}

export const Csv = {
  // decks/cards -> CSV text (single deck). Every file starts with a
  // `#kyl-format-version:N` metadata line, then a `question,answer,mode` header.
  stringify(cards) {
    const lines = [`#kyl-format-version:${FORMAT_VERSION}`, 'question,answer,mode']
    for (const c of cards) {
      lines.push(
        `${escapeCsvField(c.question)},${escapeCsvField(c.answer)},${normalizeMode(c.matchMode)}`
      )
    }
    return lines.join('\r\n') + '\r\n'
  },

  // Multiple decks in a single file. Used by "export all decks" to avoid
  // triggering N simultaneous downloads, which browsers block or drop
  // past the first one.
  stringifyMulti(decksWithCards) {
    const lines = [`#kyl-format-version:${FORMAT_VERSION}`]
    for (const { deck, cards } of decksWithCards) {
      lines.push(`${DECK_MARKER}${String(deck.name ?? '').replace(/[\r\n]/g, ' ')}`)
      lines.push('question,answer,mode')
      for (const c of cards) {
        lines.push(
          `${escapeCsvField(c.question)},${escapeCsvField(c.answer)},${normalizeMode(c.matchMode)}`
        )
      }
    }
    return lines.join('\r\n') + '\r\n'
  },

  // CSV text -> decks/cards. Auto-detects single vs multi-deck files.
  // Returns either { decks: [{ name, cards }], cards: null } (multi-deck),
  // or { decks: null, cards: [...] } (single deck, including legacy v1
  // exports that have no `mode` column).
  parse(text) {
    const rawLines = text.split(/\r\n|\n|\r/)
    let i = 0
    if (rawLines[0] && rawLines[0].startsWith('#kyl-format-version:')) {
      i = 1
    }

    const hasDeckMarkers = rawLines.some((l) => l.startsWith(DECK_MARKER))

    if (!hasDeckMarkers) {
      return { decks: null, cards: parseCardLines(rawLines.slice(i)) }
    }

    const decks = []
    let current = null
    for (; i < rawLines.length; i++) {
      const line = rawLines[i]
      if (line.length === 0) continue
      if (line.startsWith(DECK_MARKER)) {
        current = { name: line.slice(DECK_MARKER.length).trim() || 'Paquet importé', cards: [] }
        decks.push(current)
        continue
      }
      if (!current) continue
      if (line.toLowerCase().startsWith('question,answer')) continue
      const [question, answer, mode] = parseCsvLine(line)
      if (question === undefined) continue
      current.cards.push({ question: question ?? '', answer: answer ?? '', matchMode: normalizeMode(mode) })
    }
    return { decks, cards: null }
  }
}
