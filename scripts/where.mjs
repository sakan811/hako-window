#!/usr/bin/env node
// "Where is X?" in a few lines instead of opening the 60 KB data files:  pnpm where <word> [more words]
// Prints path:line of every matching NPC, layout entry, activity, event, room, district, tour stop, export and file.
// All the words must match (any case; "ice rink" also finds iceRink and ice-rink). --all lifts the 40-line limit. Reads the source as text, so it is never out of date.
import { readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { sources, root } from './sources.mjs'

const args = process.argv.slice(2)
const all = args.includes('--all')
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const words = args.filter((a) => !a.startsWith('-')).flatMap((a) => a.split(/\s+/)).map(plain).filter(Boolean)
if (!words.length) {
  console.log('usage: pnpm where <word> [more words] [--all]')
  process.exit(args.includes('--help') ? 0 : 2)
}
const hit = (s) => words.every((w) => plain(s).includes(w))

const KIND = [
  [/\/characters\/(npcs\/|npcData|staffData)/, 'npc'], [/\/sim\/people/, 'person'], [/\/interact\/activities/, 'activity'], [/\/core\/sights/, 'event'],
  [/\/core\/events/, 'beat'], [/\/core\/interiors/, 'room'], [/\/core\/sections/, 'district'], [/\/core\/tourStops/, 'tour stop'], [/\/core\/regions/, 'region'],
]
const found = []
for (const f of sources()) {
  const path = relative(root, f).split(sep).join('/')
  const base = path.split('/').pop().replace(/\.\w+$/, '')
  const lines = readFileSync(f, 'utf8').split('\n')
  if (hit(base)) found.push({ rank: plain(base) === words.join('') ? 0 : 2, at: path, kind: 'file', text: `${lines.length} lines` })
  const kind = KIND.find(([re]) => re.test(path))?.[1] ?? 'id'
  const inLayout = path.endsWith('/core/layout.ts') ? lines.findIndex((l) => l.startsWith('export const LAYOUT')) : Infinity
  lines.forEach((l, i) => {
    let m
    let k = ''
    let key = ''
    let text = l.trim()
    if ((m = /^export (?:default )?(?:async )?(?:const|let|function\*?|class|type|interface|enum) (\w+)/.exec(l))) [k, key] = ['export', m[1]]
    else if ((m = /^\s+(?:\{ )?id: (['`])(.+?)\1/.exec(l))) {
      // an entry: its id, and its name on this line or the next two
      const name = /\bname: (["'`])(.+?)\1/.exec(lines.slice(i, i + 3).join(' '))?.[2] ?? ''
      ;[k, key] = [kind, `${m[2]} ${name}`]
      if (/id: \S+,?$/.test(text)) text = `${text} ${name}`
    } else if ((m = /^ {2}'?([\w-]+)'?: \{ role:/.exec(l))) [k, key] = ['person', m[1]]
    else if (i > inLayout && (m = /^ {2}(\w+)(?::|,)/.exec(l))) [k, key] = ['layout', m[1]]
    if (k && hit(key)) found.push({ rank: plain(key) === words.join('') || plain(key.split(' ')[0]) === words.join('') ? 0 : k === 'export' ? 2 : 1, at: `${path}:${i + 1}`, kind: k, text: text.length > 150 ? `${text.slice(0, 147)}...` : text })
  })
}
found.sort((a, b) => a.rank - b.rank)
for (const r of all ? found : found.slice(0, 40)) console.log(`${r.at}  [${r.kind}] ${r.text}`)
if (!found.length) console.log(`nothing named "${args.join(' ')}"; try one word, or grep`)
else if (!all && found.length > 40) console.log(`... ${found.length - 40} more: add a word, or --all`)
