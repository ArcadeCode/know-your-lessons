# KYL Storage Format

This document describes the on-disk/exchange format used by KYL for
decks and cards: the CSV-based format written and read by
`src/lib/csv.js`, compressed with gzip by `src/lib/csvFile.js`. This is
the format used for:

- Manual export/import (`.csv.gz` files downloaded/uploaded by the user)
- The planned Discord backup payload (same format, sent as an attachment)

It is **not** the same as the IndexedDB schema (`src/db.js`), which is
the local working copy used while the app runs. The CSV format is the
portable, versioned interchange format that both the app and any
external tool (including the Discord bot) need to agree on.

## Versioning mechanism

Every file starts with a metadata line identifying the format version:

```
#kyl-format-version:N
```

This line is optional on read for backward compatibility (see v1
below), but the app always writes it. The current version written by
the app is tracked by the `FORMAT_VERSION` constant in `src/db.js`.

Readers are expected to remain permanently backward-compatible: a file
exported by an older version of the app (or handed to a user's manual
backup years ago) must still parse correctly, even after the app has
moved on to newer versions. This is what guarantees the "manual
export" tier of the anti-data-loss strategy actually holds up over
time.

## Version 1

**Status:** legacy, read-only support (no longer written by the app).

### Header

The version line is optional. A v1 file may or may not start with:

```
#kyl-format-version:1
```

Files with no version header at all are also treated as v1 by the
parser, for files produced before versioning existed.

### Structure

Single-deck file, plain CSV (line endings `\r\n`), UTF-8, with an
optional header row:

```
question,answer
```

Followed by one line per card:

```
<question>,<answer>
```

### Fields

| Field    | Type   | Notes                                    |
|----------|--------|-------------------------------------------|
| question | string | CSV-escaped (quoted if it contains `,`, `"`, or newlines) |
| answer   | string | CSV-escaped, same rules                   |

There is no per-card correction mode in v1. When a v1 file is parsed
by the current app, every card is defaulted to `matchMode: 'tolerant'`
(see "Compatibility" below).

### Example

```
#kyl-format-version:1
question,answer
What is the capital of France?,Paris
"2 + 2 = ?",4
```

## Version 2 (current)

**Status:** current format, actively written and read by the app.

### What changed from v1

Adds a third column, `mode`, storing the per-card correction mode
(`strict` or `tolerant`). This mirrors the `matchMode` field added to
the `cards` table in IndexedDB (see `src/db.js`, `db.version(1)` with
a `mode` column comment referencing this bump). No other structural
change was made — v2 is v1 plus one column.

### Header

```
#kyl-format-version:2
```

Always written by the app; required to be readable, but the parser
does not currently reject a missing header — it falls back to
treating the content as v1/legacy input.

### Structure

**Single-deck export**, plain CSV (`\r\n` line endings), UTF-8, with a
header row:

```
question,answer,mode
```

Followed by one line per card:

```
<question>,<answer>,<mode>
```

**Multi-deck export** ("export all decks" — used to avoid triggering
multiple simultaneous file downloads), same file but with deck
boundaries marked inline:

```
#kyl-format-version:2
#kyl-deck:<deck name>
question,answer,mode
<question>,<answer>,<mode>
...
#kyl-deck:<next deck name>
question,answer,mode
...
```

- `#kyl-deck:<name>` marks the start of a new deck; everything until
  the next marker (or end of file) belongs to that deck.
- The deck name is taken verbatim after the marker, with any `\r`/`\n`
  stripped (deck names cannot span multiple lines).
- If a deck marker's name is empty after trimming, the parser falls
  back to a default name ("Paquet importé" — "Imported deck").

### Fields

| Field    | Type                  | Notes                                                   |
|----------|-----------------------|----------------------------------------------------------|
| question | string                | CSV-escaped                                              |
| answer   | string                | CSV-escaped                                              |
| mode     | `strict` \| `tolerant`| Defaults to `tolerant` if empty/unrecognized on read      |

### CSV escaping rules (v1 and v2)

- Fields containing `,`, `"`, or a line break are wrapped in double
  quotes.
- A literal `"` inside a quoted field is escaped as `""`.
- Parsing is hand-rolled in `Csv`/`parseCsvLine` (no external CSV
  library), consistent with the project's preference for
  dependency-free, browser-native handling.

### Example (single deck)

```
#kyl-format-version:2
question,answer,mode
What is the capital of France?,Paris,tolerant
"1 + 1 = ?",2,strict
```

### Example (multi-deck)

```
#kyl-format-version:2
#kyl-deck:Geography
question,answer,mode
What is the capital of France?,Paris,tolerant
#kyl-deck:Math basics
question,answer,mode
"1 + 1 = ?",2,strict
```

## Compression

Both versions are stored uncompressed as text internally, but are
always gzip-compressed for actual storage/transfer:

- Compression/decompression uses the browser-native
  `CompressionStream`/`DecompressionStream` APIs (`src/lib/csvFile.js`)
  — no external gzip library.
- File extension: `.csv.gz`.
- Detection on import is by gzip magic bytes (`1f 8b`) or by filename
  suffix (`.gz`), not by trusting the extension alone.
- A plain, non-gzipped `.csv` file is also accepted on import — it is
  decoded directly as UTF-8 text without attempting decompression.

## Compatibility summary

| Reading a file that is... | Behavior |
|---|---|
| v1, no version header | Parsed as legacy: no `mode` column expected, every card defaults to `matchMode: 'tolerant'` |
| v1, with `#kyl-format-version:1` header | Same as above; the header is read but doesn't change parsing behavior beyond skipping the line |
| v2, single-deck | Parsed with `mode` column; unrecognized/missing mode values default to `tolerant` |
| v2, multi-deck (`#kyl-deck:` markers present) | Parsed into a list of `{ name, cards }` decks instead of a flat card list |

The parser (`Csv.parse` in `src/lib/csv.js`) auto-detects multi-deck
vs single-deck files by checking for the presence of any
`#kyl-deck:` line, so no version-specific branching is needed for that
distinction — it works the same way regardless of whether the file is
v1 or v2.

## Notes for external implementations (e.g. the Discord bot)

- Always check for the `#kyl-format-version:N` header first; treat its
  absence as v1.
- Never assume a fixed column count from the header row alone — v1 has
  2 data columns, v2 has 3. Branch on the version number, not on
  counting commas.
- An unrecognized/future version number should be treated as "unknown
  schema" rather than guessed at — safest behavior is to store/forward
  the payload as an opaque blob rather than attempting to parse it,
  unless the implementation has been explicitly updated to understand
  that version.
- This document only covers versions that exist in the app today (v1,
  v2). A future JSON-based format (planned for a post-release rework
  to support MCQ cards, linked-column cards, deck folders, and
  spaced-repetition metadata) is out of scope here and will warrant
  its own versioned document when implemented.