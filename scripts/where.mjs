#!/usr/bin/env node
// "Where is X?" in a few lines instead of opening the 60 KB data files:  pnpm where <word> [more words]
// Prints path:line of every matching NPC, talk, layout entry, activity, event, room, district, tour stop, export and file.
//   pnpm where --outline <file>   what one file defines, with line ranges: read only the range you need
// All the words must match (any case; "ice rink" also finds iceRink and ice-rink). --all lifts the 40-line limit. Reads the source as text, so it is never out of date.
import { existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { entries, outline, read } from './entries.mjs'
import { sources, root } from './sources.mjs'

const args = process.argv.slice(2)
const all = args.includes('--all')
const at = args.indexOf('--outline')
if (at >= 0) {
  const want = args[at + 1] ?? ''
  const file = [want, join(root, want), ...sources().filter((f) => f.split(sep).join('/').endsWith(`/${want}`))].find((f) => want && existsSync(f))
  if (!file) { console.error(`no file "${want}"; find it with: pnpm where <word>`); process.exit(2) }
  const lines = read(file)
  console.log([`${relative(root, file).split(sep).join('/')}  ${lines.length} lines`, ...outline(file.split(sep).join('/'), lines, args.includes('--all') ? Infinity : 60)].join('\n'))
  process.exit(0)
}
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const words = args.filter((a) => !a.startsWith('-')).flatMap((a) => a.split(/\s+/)).map(plain).filter(Boolean)
if (!words.length) {
  console.log('usage: pnpm where <word> [more words] [--all]  |  pnpm where --outline <file> [--all]')
  process.exit(args.includes('--help') ? 0 : 2)
}
const hit = (s) => words.every((w) => plain(s).includes(w))

const found = []
for (const f of sources()) {
  const path = relative(root, f).split(sep).join('/')
  const base = path.split('/').pop().replace(/\.\w+$/, '')
  const lines = read(f)
  if (hit(base)) found.push({ rank: plain(base) === words.join('') ? 0 : 2, at: path, kind: 'file', text: `${lines.length} lines` })
  for (const e of entries(path, lines)) {
    if (!hit(e.key)) continue
    const exact = plain(e.key) === words.join('') || plain(e.key.split(' ')[0]) === words.join('')
    found.push({ rank: exact ? 0 : e.kind === 'talk' ? 3 : e.kind === 'export' ? 2 : 1, at: `${path}:${e.line}`, kind: e.kind, text: e.text.length > 150 ? `${e.text.slice(0, 147)}...` : e.text })
  }
}
found.sort((a, b) => a.rank - b.rank)
for (const r of all ? found : found.slice(0, 40)) console.log(`${r.at}  [${r.kind}] ${r.text}`)
if (!found.length) console.log(`nothing named "${args.join(' ')}"; try one word, or grep`)
else if (!all && found.length > 40) console.log(`... ${found.length - 40} more: add a word, or --all`)
