#!/usr/bin/env node
// Deterministic guard for the CLAUDE.md rules that used to be prose only (a rule corrected twice becomes a script).
// Zero dependencies, runs in well under a second:  node scripts/check-conventions.mjs   (also `pnpm check:rules`)
import { existsSync, lstatSync, readdirSync, readFileSync, readlinkSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const root = join(import.meta.dirname, '..')
const rel = (p) => relative(root, p).split(sep).join('/')
const walk = (dir, out = []) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}
const src = walk(join(root, 'src')).filter((f) => /\.(ts|tsx)$/.test(f))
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

// agents: Sonnet or Haiku only, always pinned, never Opus, never an Agent tool
const agentDir = join(root, '.claude/agents')
if (existsSync(agentDir)) {
  for (const f of readdirSync(agentDir).filter((n) => n.endsWith('.md'))) {
    const p = join(agentDir, f)
    const head = readFileSync(p, 'utf8').split('---')[1] ?? ''
    const model = /^model:\s*(\S+)/m.exec(head)?.[1]
    if (model !== 'haiku' && model !== 'sonnet') fail(p, 0, `model must be pinned to haiku or sonnet (got ${model ?? 'none'})`)
    if (/^tools:.*\bAgent\b/m.test(head)) fail(p, 0, 'subagents must not have the Agent tool')
  }
}

// one source of truth for every agent: the entry files and skill folders must stay symlinks
for (const [link, target] of [['AGENTS.md', 'CLAUDE.md'], ['GEMINI.md', 'CLAUDE.md'], ['.agents/skills', '../.claude/skills'], ['.agent/skills', '../.claude/skills']]) {
  const p = join(root, link)
  let ok = false
  try { ok = lstatSync(p).isSymbolicLink() && readlinkSync(p) === target } catch { /* missing */ }
  if (!ok) fail(p, 0, `must be a symlink to ${target}`)
}

// pnpm only
if (existsSync(join(root, 'package-lock.json'))) fail(join(root, 'package-lock.json'), 0, 'use pnpm; delete package-lock.json')
if (existsSync(join(root, 'yarn.lock'))) fail(join(root, 'yarn.lock'), 0, 'use pnpm; delete yarn.lock')

if (problems.length) {
  console.error(`conventions: ${problems.length} problem(s)\n` + problems.map((p) => `  ${p}`).join('\n'))
  process.exit(1)
}
console.log(`conventions: ok (${src.length} source files, agents, lockfile)`)
