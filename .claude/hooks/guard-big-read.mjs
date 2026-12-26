#!/usr/bin/env node
// PreToolUse hook for Read, and for Bash `cat <file>`: a big source file opened whole costs 8,000 to 20,000 tokens for one
// fact. Denies that once and answers with the file's outline, so the next call reads the right lines.
// Reads with an offset or limit always pass. Any trouble here lets the call through.
import { existsSync, statSync } from 'node:fs'
import { isAbsolute, join, relative, sep } from 'node:path'
import { outline, read } from '../../scripts/entries.mjs'

const MAX = 30_000 // bytes, about 8,000 tokens
const root = join(import.meta.dirname, '../..')

/** The big source file in the repo at `p`, or nothing. */
function big(p, cwd) {
  const file = isAbsolute(p) ? p : join(cwd, p)
  const rel = relative(root, file)
  if (rel.startsWith('..') || rel.includes('node_modules') || !/\.(tsx?|mjs|css)$/.test(rel) || !existsSync(file)) return
  if (statSync(file).size > MAX) return { file, rel: rel.split(sep).join('/') }
}

try {
  let text = ''
  for await (const chunk of process.stdin) text += chunk
  const { tool_name: tool, tool_input: input, cwd = root } = JSON.parse(text)
  let hit
  if (tool === 'Read') hit = input.offset || input.limit || input.allow_large ? undefined : big(input.file_path, cwd)
  // only a plain `cat file ...`: piped or redirected, it does not land in the conversation
  else if (tool === 'Bash') {
    const m = /(?:^|[;&]\s*)cat((?:\s+[\w./~-]+)+)\s*(?:$|[;&\n])/.exec(input.command)
    hit = m?.[1].trim().split(/\s+/).map((p) => big(p, cwd)).find(Boolean)
  }
  if (hit) {
    const lines = read(hit.file)
    const reason = `${hit.rel} is ${lines.length} lines (${Math.round(statSync(hit.file).size / 1000)} KB). Read only the range you need (offset + limit), or run: pnpm where <word>. If you really need all of it, read it in ranges.\n${outline(`/${hit.rel}`, lines, 45).join('\n')}`
    console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason } }))
  }
} catch { /* never stand in the way of a read */ }
