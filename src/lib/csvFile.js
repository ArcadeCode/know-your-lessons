import { Csv } from './csv.js'

// File-level I/O built on top of Csv: gzip compression, browser download,
// and the file-picker import flow. Csv itself never touches the DOM or
// browser APIs — that separation is what makes Csv testable on its own.

async function gzipText(text) {
  const bytes = new TextEncoder().encode(text)
  const cs = new CompressionStream('gzip')
  const writer = cs.writable.getWriter()
  writer.write(bytes)
  writer.close()
  const compressed = await new Response(cs.readable).arrayBuffer()
  return new Blob([compressed], { type: 'application/gzip' })
}

async function gunzipToText(blobOrArrayBuffer) {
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

export async function exportDeckAsFile(deckName, cards) {
  const blob = await gzipText(Csv.stringify(cards))
  triggerDownload(blob, `${sanitizeFilename(deckName)}.csv.gz`)
}

export async function exportAllDecksAsSingleFile(decksWithCards) {
  const blob = await gzipText(Csv.stringifyMulti(decksWithCards))
  triggerDownload(blob, 'kyl-tous-les-paquets.csv.gz')
}

export async function importFile(file) {
  const buffer = await file.arrayBuffer()
  const text =
    isGzip(buffer) || file.name.endsWith('.gz')
      ? await gunzipToText(buffer)
      : new TextDecoder('utf-8').decode(buffer)
  return Csv.parse(text)
}
