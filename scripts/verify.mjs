#!/usr/bin/env node
// `pnpm verify`: conventions, docs, typecheck and lint, side by side (about 2 s). One line when all is well, else only the
// problems, at most 25 a step, so a pass or a failure costs an agent as little as possible to read.
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { root } from './sources.mjs'

const MAX = 25
const bin = (path, ...args) => [join(root, 'node_modules', path), ...args]
const STEPS = {
  conventions: ['scripts/check-conventions.mjs'],
  docs: ['scripts/check-docs.mjs'],
  typecheck: bin('typescript/bin/tsc', '-b', '--noEmit', '--pretty', 'false'),
  lint: bin('oxlint/bin/oxlint', '--deny-warnings', '--format', 'unix'),
}
const results = await Promise.all(Object.entries(STEPS).map(([name, args]) => new Promise((done) => {
  let text = ''
  const child = spawn(process.execPath, args, { cwd: root })
  child.stdout.on('data', (d) => { text += d })
  child.stderr.on('data', (d) => { text += d })
  child.on('close', (code) => done({ name, code, lines: text.split('\n').filter((l) => l.trim()) }))
})))
const bad = results.filter((r) => r.code !== 0)
for (const { name, code, lines } of bad) {
  console.log(`FAIL ${name}${lines.length ? '' : ` (exit ${code}, no output)`}`)
  for (const l of lines.slice(0, MAX)) console.log(`  ${l.trim()}`)
  if (lines.length > MAX) console.log(`  ... ${lines.length - MAX} more lines`)
}
if (bad.length) process.exit(1)
console.log(`verify: ok (${results.map((r) => r.name).join(', ')})`)
