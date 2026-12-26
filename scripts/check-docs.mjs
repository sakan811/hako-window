#!/usr/bin/env node
// Docs that name things the code does not have are how an agent starts inventing. This fails on any file, script, flag,
// `LAYOUT` / `P` / `__hako` key, id or code identifier that a doc, skill or agent file names and the repo does not define,
// and on what every session loads growing past its budget.   node scripts/check-docs.mjs   (part of `pnpm verify`)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { entries, read } from './entries.mjs'
import { root, sources } from './sources.mjs'

const problems = []
const text = (p) => readFileSync(join(root, p), 'utf8')
const under = (d, re) => readdirSync(join(root, d), { recursive: true }).filter((f) => re.test(f)).map((f) => join(d, f))
const docs = ['CLAUDE.md', 'README.md', 'src/CLAUDE.md', ...under('docs', /\.md$/), ...under('.claude', /\.md$/)]
const scripts = [...under('.claude', /\.mjs$/), ...under('scripts', /\.mjs$/)]

// ---- what exists ----
const layoutFile = 'src/world/core/layout.ts'
const LAYOUT = new Set(entries(`/${layoutFile}`, read(join(root, layoutFile))).filter((e) => e.kind === 'layout').map((e) => e.key))
const P = new Set([...text('src/world/core/palette.ts').matchAll(/^ {2}(\w+):/gm)].map((m) => m[1]))
const HAKO = new Set([...text('src/world/core/debug.ts').matchAll(/^ {6}(\w+)(?:,|:)/gm)].map((m) => m[1]))
const RUN = new Set([...Object.keys(JSON.parse(text('package.json')).scripts), 'exec', 'install', 'add', 'remove'])
const idsIn = (kind, ...files) => new Set(files.flatMap((f) => entries(`/${f}`, read(join(root, f))).filter((e) => e.kind === kind).map((e) => e.key.split(' ')[0])))
const IDS = {
  selectNpc: idsIn('npc', ...under('src/world/characters', /(npcs\/\w+|npcData|staffData)\.ts$/)),
  enterSection: idsIn('district', 'src/world/core/sections.ts'),
  enter: idsIn('room', 'src/world/core/interiors.ts'),
  playSight: idsIn('event', 'src/world/core/sights.ts'),
}
const flagsOf = (p) => new Set(['help', ...[...(/^(?:#!.*\n)?((?:\/\/.*\n)+)/.exec(text(p))?.[1] ?? '').matchAll(/--([a-z][\w-]*)/g)].map((m) => m[1])])
// every word in the code, its comments left out: an identifier is real only if code uses it
const code = [...sources().map((f) => readFileSync(f, 'utf8')), ...scripts.map(text), ...under('src', /\.css$/).map(text), ...['vite.config.ts', 'package.json', 'tsconfig.app.json', '.oxlintrc.json', '.claude/settings.json'].map(text)].join('\n')
const words = new Set(code.replace(/^\s*(\/\/|\/?\*).*$/gm, '').match(/\w+/g))

// ---- what docs may name although the repo does not have it ----
const PLANNED = /^src\/maps\// // the split for a second map, not made yet
const ELSEWHERE = new Set([
  'pointLight', // three / R3F
  'noUncheckedIndexedAccess', // a TypeScript option that is off, and said to be
  'nearbyNpc', // a leftover the bug hunter looks for
])
const BASES = ['', 'src', 'src/world', 'docs', '.claude/skills', '.claude/skills/playtest']

for (const d of docs) {
  text(d).split('\n').forEach((line, i) => {
    const fail = (msg) => problems.push(`${d}:${i + 1}  ${msg}`)
    for (const [, p] of line.matchAll(/`((?:[\w.-]+\/)+[\w.-]+\.(?:tsx?|mjs|md|sh))(?::\d+)?`/g))
      if (!PLANNED.test(p) && ![...BASES, dirname(d)].some((b) => existsSync(join(root, b, p)))) fail(`names ${p}, which does not exist`)
    for (const [, k] of line.matchAll(/\bLAYOUT\.(\w+)/g)) if (!LAYOUT.has(k)) fail(`LAYOUT has no ${k}`)
    for (const [, k] of line.matchAll(/(?<![\w.])P\.(\w+)/g)) if (!P.has(k)) fail(`the palette has no P.${k}`)
    for (const [, k] of line.matchAll(/__hako\.(\w+)/g)) if (!HAKO.has(k)) fail(`window.__hako has no ${k}`)
    for (const [, f, id] of line.matchAll(/\b(selectNpc|enterSection|enter|playSight)\('([\w-]+)'\)/g)) if (id !== 'id' && !IDS[f].has(id)) fail(`${f}: no "${id}"; find the real one with pnpm where`)
    for (const [, k] of line.matchAll(/(?:`|^|&& )pnpm (?:-s )?([a-z][\w:]*)/g)) if (!RUN.has(k)) fail(`package.json has no script "${k}"`)
    for (const [, s, rest] of line.matchAll(/([\w.-]+\.mjs)((?:(?!\.mjs)[^`#])*)/g)) {
      const file = scripts.find((f) => f.endsWith(`/${s}`))
      if (!file) { fail(`names ${s}, which does not exist`); continue }
      const known = flagsOf(file)
      for (const [, k] of rest.matchAll(/(?:^|[\s[])--([a-z][\w-]*)/g)) if (!known.has(k)) fail(`${s} has no --${k}`)
    }
    // `camelCase`, `camelCase()`, `UPPER_CASE`: a name in the code
    for (const [, k] of line.matchAll(/`([a-z]+[A-Z]\w*|[A-Z]+_[A-Z_]+)(?:\([^`]*\))?`/g)) if (!words.has(k) && !ELSEWHERE.has(k)) fail(`names ${k}, which no code uses`)
  })
}

// ---- flags: a script accepts only what the comment at its top names (parseArgs), so every flag it reads must be there ----
for (const s of scripts) {
  const t = text(s)
  if (!/\bparseArgs\(\)/.test(t)) continue
  const known = flagsOf(s)
  for (const [, a, b] of t.matchAll(/\bargs(?:\.([a-z]\w*)|\['([\w-]+)'\])/g)) if (!known.has(a ?? b)) problems.push(`${s}  reads --${a ?? b} but the comment at its top does not name it`)
}

// ---- budgets (bytes; about 4 to a token) ----
const heads = under('.claude', /(SKILL|agents\/[\w-]+)\.md$/)
const described = heads.reduce((n, f) => n + (/^description: (.*)$/m.exec(text(f))?.[1].length ?? 0), 0)
const size = (f) => statSync(join(root, f)).size
const BUDGETS = [
  ['what every session loads (CLAUDE.md and all descriptions)', size('CLAUDE.md') + described, 13_500],
  ['src/CLAUDE.md', size('src/CLAUDE.md'), 5_000],
  ...heads.filter((f) => f.endsWith('SKILL.md')).map((f) => [f, size(f), 7_000]),
  ...under('docs', /\.md$/).map((f) => [f, size(f), 13_500]),
]
for (const [what, n, max] of BUDGETS) if (n > max) problems.push(`${what}: ${n} bytes, over the budget of ${max}; move detail to a doc that is read on demand`)

if (problems.length) {
  console.error(`docs: ${new Set(problems).size} problem(s)\n` + [...new Set(problems)].map((p) => `  ${p}`).join('\n'))
  process.exit(1)
}
console.log(`docs: ok (${docs.length} files, ${scripts.length} scripts)`)
