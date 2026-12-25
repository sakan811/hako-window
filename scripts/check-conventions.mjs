#!/usr/bin/env node
// Deterministic guard for the CLAUDE.md rules that used to be prose only (a rule corrected twice becomes a script).
// Zero dependencies, runs in well under a second:  node scripts/check-conventions.mjs   (also `pnpm check:rules`)
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, statSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { root, sources } from './sources.mjs'

const rel = (p) => relative(root, p).split(sep).join('/')
const src = sources()
const problems = []
const fail = (file, line, msg) => problems.push(`${rel(file)}${line ? `:${line}` : ''}  ${msg}`)

for (const f of src) {
  const r = rel(f)
  const lines = readFileSync(f, 'utf8').split('\n')
  lines.forEach((text, i) => {
    const n = i + 1
    // shared helpers live in core/math.ts: import them, never redefine a top-level copy
    if (r !== 'src/world/core/math.ts' && /^(export )?(const|function) (clamp01|lerp|ease|smoothstep|easeTo)\b/.test(text)) fail(f, n, 'redefines a core/math.ts helper; import it')
    // sim/ is pure data and logic: no React, no three
    if (r.startsWith('src/world/sim/') && /from '(react|three|@react-three\/[^']+|@react-three\/drei)'/.test(text)) fail(f, n, 'sim/ must not import react or three (characters/ only draws)')
    // colours come from P.* tokens (core/palette.ts)
    if (r !== 'src/world/core/palette.ts' && !r.startsWith('src/ui/') && /['"`]#[0-9a-fA-F]{6}['"`]/.test(text)) fail(f, n, 'hard-coded hex colour; use a P.* token')
    // walkStraight ignores colliders: only gates and arrivals (director.ts) may use it
    if (!['src/world/sim/core.ts', 'src/world/sim/director.ts'].includes(r) && /\bwalkStraight\(/.test(text)) fail(f, n, 'walkStraight inside the map ignores colliders; use goTo')
  })
}

// agents: always pinned to a model that fits the work (docs/agents/models-and-agents.md), never an Agent tool
const agentDir = join(root, '.claude/agents')
if (existsSync(agentDir)) {
  for (const f of readdirSync(agentDir).filter((n) => n.endsWith('.md'))) {
    const p = join(agentDir, f)
    const head = readFileSync(p, 'utf8').split('---')[1] ?? ''
    const model = /^model:\s*(\S+)/m.exec(head)?.[1]
    if (!['haiku', 'sonnet', 'opus'].includes(model)) fail(p, 0, `model must be pinned to haiku, sonnet or opus (got ${model ?? 'none'})`)
    if (/^tools:.*\bAgent\b/m.test(head)) fail(p, 0, 'subagents must not have the Agent tool')
  }
}

// one source of truth for every agent: the entry files and skill folders must stay symlinks
for (const [link, target] of [['AGENTS.md', 'CLAUDE.md'], ['.agents/skills', '../.claude/skills']]) {
  const p = join(root, link)
  let ok = false
  try { ok = lstatSync(p).isSymbolicLink() && readlinkSync(p) === target } catch { /* missing */ }
  if (!ok) fail(p, 0, `must be a symlink to ${target}`)
}

// docs must not name files that are gone: a stale path sends the next reader looking for something that does not exist
const docs = ['CLAUDE.md', 'README.md', ...['docs', '.claude'].flatMap((d) => readdirSync(join(root, d), { recursive: true }).filter((f) => f.endsWith('.md')).map((f) => join(d, f)))]
const BASES = ['', 'src', 'src/world', 'docs', '.claude/skills', '.claude/skills/playtest']
const PLANNED = /^src\/maps\// // the split for a second map, not made yet
for (const d of docs) {
  readFileSync(join(root, d), 'utf8').split('\n').forEach((text, i) => {
    for (const [, p] of text.matchAll(/`((?:[\w.-]+\/)+[\w.-]+\.(?:tsx?|mjs|md|sh))(?::\d+)?`/g)) {
      if (!PLANNED.test(p) && ![...BASES, dirname(d)].some((b) => existsSync(join(root, b, p)))) fail(join(root, d), i + 1, `names ${p}, which does not exist`)
    }
  })
}

// size budgets: what is read in every session, by every agent, stays short; a source file stays small enough to open whole
const BUDGETS = [['CLAUDE.md', 9_000], ...src.map((f) => [rel(f), 72_000])]
for (const [f, max] of BUDGETS) {
  const { size } = statSync(join(root, f))
  if (size > max) fail(join(root, f), 0, `${size} bytes, over its budget of ${max}: ${f === 'CLAUDE.md' ? 'move detail to docs/' : 'split it'}`)
}

// pnpm only
if (existsSync(join(root, 'package-lock.json'))) fail(join(root, 'package-lock.json'), 0, 'use pnpm; delete package-lock.json')
if (existsSync(join(root, 'yarn.lock'))) fail(join(root, 'yarn.lock'), 0, 'use pnpm; delete yarn.lock')

if (problems.length) {
  console.error(`conventions: ${problems.length} problem(s)\n` + problems.map((p) => `  ${p}`).join('\n'))
  process.exit(1)
}
console.log(`conventions: ok (${src.length} source files, agents, lockfile)`)
