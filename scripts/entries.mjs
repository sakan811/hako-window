// What a source file defines, as { line, kind, key, text }: shared by where.mjs (search and outline) and the big-file hook.
import { readFileSync } from 'node:fs'

const KIND = [
  [/\/characters\/(npcs\/|npcData|staffData)/, 'npc'], [/\/sim\/people/, 'person'], [/\/interact\/activities/, 'activity'], [/\/core\/sights/, 'event'],
  [/\/core\/events/, 'beat'], [/\/core\/interiors/, 'room'], [/\/core\/sections/, 'district'], [/\/core\/tourStops/, 'tour stop'], [/\/core\/regions/, 'region'],
]
export const read = (file) => readFileSync(file, 'utf8').split('\n')

/** `path` uses forward slashes. */
export function entries(path, lines) {
  const kind = KIND.find(([re]) => re.test(path))?.[1] ?? 'id'
  const inLayout = path.endsWith('/core/layout.ts') ? lines.findIndex((l) => l.startsWith('export const LAYOUT')) : Infinity
  const out = []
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
    else if ((m = /^ {2}\{ who: \[(.+?)\]/.exec(l))) [k, key] = ['talk', m[1]]
    else if (i > inLayout && (m = /^ {2}(\w+)(?::|,)/.exec(l))) [k, key] = ['layout', m[1]]
    if (k) out.push({ line: i + 1, kind: k, key, text })
  })
  return out
}

// for an outline: private top-level definitions, and the functions, frames and tests one level in
const TOP = /^(?:async )?(?:const|let|function\*?|class|type|interface) (\w+)/
const INNER = /^ {2,4}(?:(?:async )?function \w+|const \w+ = (?:async )?(?:\(.*?\)|\w+)(?:: [^=]+)? =>|use(?:Frame|Effect|LayoutEffect)\(|(?:async )?\w+\(.*\) \{$|await test\()/
const NOT = /^\s*(?:if|for|while|switch|catch|return)\b/

/** One line per definition (`12-80  text`), at most `max`: the longest stretches of code win, one-line constants go first. */
export function outline(path, lines, max = 60) {
  const listed = new Map(entries(path, lines).map((e) => [e.line, { ...e, depth: e.kind === 'export' ? 0 : 1 }]))
  lines.forEach((l, i) => {
    if (listed.has(i + 1)) return
    if (TOP.test(l)) listed.set(i + 1, { line: i + 1, text: l.trim(), depth: 0 })
    else if (INNER.test(l) && !NOT.test(l)) listed.set(i + 1, { line: i + 1, text: l.trim(), depth: 2 })
  })
  const list = [...listed.values()].sort((a, b) => a.line - b.line)
  list.forEach((e, i) => { e.end = (list.slice(i + 1).find((n) => n.depth <= e.depth)?.line ?? lines.length + 1) - 1 })
  const kept = [...list].sort((a, b) => b.end - b.line - (a.end - a.line)).slice(0, max).sort((a, b) => a.line - b.line)
  const rows = kept.map((e) => `${`${e.line}-${e.end}`.padEnd(10)}${e.depth ? '  ' : ''}${e.text.length > 90 ? `${e.text.slice(0, 87)}...` : e.text}`)
  if (list.length > kept.length) rows.push(`(${list.length - kept.length} shorter ones left out: --all)`)
  return rows
}
