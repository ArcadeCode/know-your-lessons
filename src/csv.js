import { FORMAT_VERSION } from './db.js'

const DECK_MARKER = '#kyl-deck:'

// --- Parsing / écriture CSV minimal (gère les guillemets et virgules échappées) ---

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

// --- Écriture : un seul paquet ---

// Le fichier commence par une ligne de métadonnées `#kyl-format-version:N`
// puis un header standard `question,answer,mode`.
export function cardsToCsv(cards) {
  const lines = [`#kyl-format-version:${FORMAT_VERSION}`, 'question,answer,mode']
  for (const c of cards) {
    lines.push(
      `${escapeCsvField(c.question)},${escapeCsvField(c.answer)},${normalizeMode(c.matchMode)}`
    )
  }
  return lines.join('\r\n') + '\r\n'
}

// --- Écriture : plusieurs paquets dans un seul fichier ---
// (utilisé par "exporter tous les paquets" pour éviter de déclencher
// plusieurs téléchargements simultanés, souvent bloqués par le navigateur)

export function multiDeckToCsv(decksWithCards) {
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
}

// --- Lecture : détecte automatiquement un fichier mono-paquet ou multi-paquets ---
// Retourne soit { decks: [{ name, cards }], cards: null } (multi-paquets),
// soit { decks: null, cards: [...] } (mono-paquet, y compris les anciens
// exports v1 sans colonne `mode`).

export function parseImportedText(text) {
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

// --- Compression gzip native (API CompressionStream, supportée par les navigateurs cibles) ---

export async function gzipText(text) {
  const bytes = new TextEncoder().encode(text)
  const cs = new CompressionStream('gzip')
  const writer = cs.writable.getWriter()
  writer.write(bytes)
  writer.close()
  const compressed = await new Response(cs.readable).arrayBuffer()
  return new Blob([compressed], { type: 'application/gzip' })
}

export async function gunzipToText(blobOrArrayBuffer) {
  const ds = new DecompressionStream('gzip')
  const stream =
    blobOrArrayBuffer instanceof Blob
      ? blobOrArrayBuffer.stream()
      : new Response(blobOrArrayBuffer).body
  const decompressed = await new Response(stream.pipeThrough(ds)).arrayBuffer()
  return new TextDecoder().decode(decompressed)
}

function isGzip(buffer) {
  const bytes = new Uint8Array(buffer.slice(0, 2))
  return bytes[0] === 0x1f && bytes[1] === 0x8b
}

// --- Export vers un fichier téléchargeable ---

export async function exportDeckAsFile(deckName, cards) {
  const csv = cardsToCsv(cards)
  const blob = await gzipText(csv)
  const filename = `${sanitizeFilename(deckName)}.csv.gz`
  triggerDownload(blob, filename)
}

// Un seul fichier contenant tous les paquets : évite de déclencher N
// téléchargements simultanés (le navigateur bloque ou perd les téléchargements
// suivants quand plusieurs sont lancés d'un coup sans interaction dédiée).
export async function exportAllDecksAsSingleFile(decksWithCards) {
  const csv = multiDeckToCsv(decksWithCards)
  const blob = await gzipText(csv)
  triggerDownload(blob, 'kyl-tous-les-paquets.csv.gz')
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function sanitizeFilename(name) {
  return name.replace(/[^a-z0-9-_ÀÀ-ÿ ]/gi, '_').trim() || 'paquet'
}

// --- Import depuis un fichier choisi par l'utilisateur (.csv ou .csv.gz) ---

export async function importFile(file) {
  const buffer = await file.arrayBuffer()
  let text
  if (isGzip(buffer) || file.name.endsWith('.gz')) {
    text = await gunzipToText(buffer)
  } else {
    text = new TextDecoder('utf-8').decode(buffer)
  }
  return parseImportedText(text)
}
