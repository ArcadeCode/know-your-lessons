import { FORMAT_VERSION } from './db.js'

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

// Le fichier commence par une ligne de métadonnées `#kyl-format-version:N`
// puis un header standard `question,answer`.
export function cardsToCsv(cards) {
  const lines = [`#kyl-format-version:${FORMAT_VERSION}`, 'question,answer']
  for (const c of cards) {
    lines.push(`${escapeCsvField(c.question)},${escapeCsvField(c.answer)}`)
  }
  return lines.join('\r\n') + '\r\n'
}

export function csvToCards(text) {
  const lines = text.split(/\r\n|\n|\r/).filter((l) => l.length > 0)
  if (lines.length === 0) return { version: FORMAT_VERSION, cards: [] }

  let version = 1
  let startIndex = 0
  const versionMatch = lines[0].match(/^#kyl-format-version:(\d+)/)
  if (versionMatch) {
    version = parseInt(versionMatch[1], 10)
    startIndex = 1
  }

  // Ignore la ligne de header standard si présente.
  if (lines[startIndex] && lines[startIndex].toLowerCase().startsWith('question,answer')) {
    startIndex += 1
  }

  const cards = []
  for (let i = startIndex; i < lines.length; i++) {
    const [question, answer] = parseCsvLine(lines[i])
    if (question === undefined) continue
    cards.push({ question: question ?? '', answer: answer ?? '' })
  }
  return { version, cards }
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

export async function exportAllDecksAsFiles(decksWithCards) {
  // MVP : un fichier par deck, téléchargés successivement (pas de zip pour rester simple).
  for (const { deck, cards } of decksWithCards) {
    await exportDeckAsFile(deck.name, cards)
    // petite pause pour éviter que le navigateur bloque les téléchargements multiples
    await new Promise((r) => setTimeout(r, 150))
  }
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
  return csvToCards(text)
}
