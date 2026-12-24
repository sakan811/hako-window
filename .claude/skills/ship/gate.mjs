#!/usr/bin/env node
// The local CI gate: picks the checks a change needs from the files it touches, runs them, and stamps the exact git tree that passed.
//   node .claude/skills/ship/gate.mjs            run every check the diff against origin/main needs, then stamp the tree
//   node .claude/skills/ship/gate.mjs --plan     print which checks would run and why, run nothing
//   node .claude/skills/ship/gate.mjs --all      run everything, whatever changed
//   node .claude/skills/ship/gate.mjs --check    exit 0 only if HEAD is ready to merge: the stamped tree, committed, on top of origin/main
// Browser checks run three at a time (the most 4 cores take) against one dev server
// (about 3.5 minutes for everything, 2 s for docs). Exit 1 on any failure; logs go to --out.
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ensureDev, parseArgs, root } from '../playtest/harness.mjs'

const args = parseArgs()
const PLAY = '.claude/skills/playtest'
const URL_ = 'http://localhost:5173'
const BASE = 'origin/main'
const git = (a, env) => execFileSync('git', a, { cwd: root, encoding: 'utf8', env: { ...process.env, ...env } }).trim()
const die = (msg) => { console.error(`gate: ${msg}`); process.exit(1) }
const stampFile = resolve(root, git(['rev-parse', '--git-path', 'hako-gate.json']))

/** The tree a commit of everything in the working copy would have, without touching the real index. */
function workingTree() {
  const dir = mkdtempSync(join(tmpdir(), 'hako-index-'))
  try {
    const env = { GIT_INDEX_FILE: join(dir, 'index') }
    git(['read-tree', 'HEAD'], env)
    git(['add', '-A'], env)
    return git(['write-tree'], env)
  } finally { rmSync(dir, { recursive: true, force: true }) }
}

if (args.check) {
  const branch = git(['branch', '--show-current'])
  if (!branch || branch === 'main' || branch === 'master') die(`on ${branch || 'a detached HEAD'}; ship from a feature branch`)
  git(['fetch', '--quiet', 'origin', 'main']) // main may have moved while the gate ran
  if (git(['status', '--porcelain'])) die('uncommitted changes: commit them (or remove them) first')
  if (git(['rev-list', '--count', `HEAD..${BASE}`]) !== '0') die(`${BASE} has moved: merge it in, then run the gate again`)
  if (git(['rev-list', '--count', `${BASE}..HEAD`]) === '0') die(`no commits on top of ${BASE}: nothing to ship`)
  const stamp = existsSync(stampFile) ? JSON.parse(readFileSync(stampFile, 'utf8')) : null
  if (stamp?.tree !== git(['rev-parse', 'HEAD^{tree}'])) die('HEAD is not the tree that passed: run the gate again')
  if (stamp.base !== git(['rev-parse', BASE])) die(`the gate ran against an older ${BASE}: run it again`)
  console.log(`gate: ready to merge ${git(['rev-parse', '--short', 'HEAD'])} (passed: ${stamp.checks.join(', ')})`)
  process.exit(0)
}

// ---- what changed, and so what has to run ----
const files = [...new Set([
  ...git(['diff', '--name-only', '-z', '--no-renames', git(['merge-base', BASE, 'HEAD'])]).split('\0'),
  ...git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
])].filter(Boolean)
if (!files.length && !args.all) die(`nothing changed against ${BASE}`)

const TOOLING = /^(package\.json|pnpm-lock\.yaml|vite\.config\.ts|tsconfig.*\.json|index\.html)$|^\.claude\/skills\/(playtest|ship)\/.*\.mjs$/
// only the HUD, sound and page styles can leave the world itself alone
const WORLD = /^src\/(?!ui\/|audio\/|index\.css$)/
const RULES = [
  // [check, why, files that call for it]
  ['build', 'the production bundle', /^(src|public)\/|^vercel\.json$/],
  ['audits', 'geometry, colliders, routes', WORLD],
  ['sim', 'what people do', WORLD],
  ['logic', 'camera, following, rooms, keys', /^src\//],
  ['phone', 'touch HUD', /^src\//],
]
const picked = RULES.map(([id, why, re]) => {
  const hit = files.find((f) => re.test(f)) ?? files.find((f) => TOOLING.test(f))
  return { id, why, hit: args.all ? '--all' : hit }
}).filter((r) => r.hit)
const need = new Set(picked.map((r) => r.id))
console.log(`gate: ${files.length} changed file(s) against ${BASE}`)
console.log('  verify  conventions, typecheck, lint (always)')
for (const r of picked) console.log(`  ${r.id.padEnd(7)} ${r.why} (${r.hit})`)
if (files.some((f) => /^(src|public)\/(?!audio\/)/.test(f))) {
  console.log('  LOOK    this change may be visible: open screenshots of it too, no script here judges looks')
}
if (args.plan) process.exit(0)

// ---- run ----
const out = resolve(typeof args.out === 'string' ? args.out : join(tmpdir(), 'hako-gate'))
rmSync(join(out, 'logs'), { recursive: true, force: true })
mkdirSync(join(out, 'logs'), { recursive: true })
const failures = []
const children = new Set()

function run(name, cmd, argv, judge) {
  return new Promise((done) => {
    const t0 = Date.now()
    let text = ''
    const child = spawn(cmd, argv, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
    children.add(child)
    child.stdout.on('data', (d) => { text += d })
    child.stderr.on('data', (d) => { text += d })
    const finish = (code) => {
      children.delete(child)
      const log = join(out, 'logs', `${name}.log`)
      writeFileSync(log, text)
      let problems = []
      if (code !== 0) problems = text.split('\n').filter((l) => /^\s*FAIL|\berror\b|Error:|^conventions:|^ {2}\S+:\d+ /.test(l)).slice(0, 12)
      if (code !== 0 && !problems.length) problems = [`exit ${code}`]
      try { problems.push(...(judge?.() ?? [])) } catch (e) { problems.push(`no readable report: ${e.message}`) }
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name} (${((Date.now() - t0) / 1000).toFixed(0)} s)${problems.length ? `  ${log}` : ''}`)
      for (const p of problems) console.log(`       ${p.trim().slice(0, 240)}`)
      if (problems.length) failures.push(name)
      done()
    }
    child.on('error', (e) => { text += e.message; finish(1) })
    child.on('close', finish)
  })
}

/** playtest.mjs exits 0 on most audit findings, so read its report: these counts are 0 on a clean map. */
function judgeAudits(dir, sections) {
  return () => {
    const r = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))
    const bad = []
    for (const id of sections) {
      const s = r.sections[id]
      if (!s?.geometry || !s.collision || !s.zfight || !s.invariants) { bad.push(`${id}: audits did not run`); continue }
      const lists = {
        'walkable void': s.geometry.voids, unsupported: s.geometry.unsupported, 'rail leak': s.collision.leaks, 'z-fight': s.zfight.hits,
        invariant: s.invariants.results.filter((x) => !x.ok), unreachable: s.checks.unreachable, 'in the river': s.checks.inRiver, 'collider overlap': s.checks.overlaps,
      }
      for (const [what, list] of Object.entries(lists)) if (list.length) bad.push(`${id}: ${list.length} ${what}, first ${JSON.stringify(list[0]).slice(0, 160)}`)
    }
    return [...bad, ...consoleErrors(r)]
  }
}
const consoleErrors = (r) => r.console.filter((c) => c.type !== 'warning').slice(0, 5).map((c) => `console ${c.type} at ${c.at}: ${c.text}`)

const start = Date.now()
const tree = workingTree()
const base = git(['rev-parse', BASE])
rmSync(stampFile, { force: true }) // an earlier pass says nothing about this run
await run('verify', 'pnpm', ['verify'])
if (!failures.length && need.has('build')) await run('build', 'pnpm', ['build'])

const browser = ['audits', 'sim', 'logic', 'phone'].filter((c) => need.has(c))
if (!failures.length && browser.length) {
  const up = await fetch(URL_).then(() => true, () => false)
  if (up) die('port 5173 is in use: that server may serve another tree or stale modules. Stop it, then run the gate again')
  const jobs = []
  const play = (name, argv, judge) => {
    const dir = join(out, name)
    rmSync(dir, { recursive: true, force: true })
    jobs.push(() => run(name, process.execPath, [`${PLAY}/playtest.mjs`, ...argv, '--no-shots', '--out', dir], judge(dir)))
  }
  // longest jobs first, so none is left running alone at the end
  if (need.has('phone')) for (const id of ['p320', 'l844']) jobs.push(() => run(`phone-${id}`, process.execPath, [`${PLAY}/phone.mjs`, '--only', id, '--no-shots', '--out', join(out, `phone-${id}`)]))
  if (need.has('logic')) {
    // the last part is "everything the others do not name", so a new test always lands somewhere
    const parts = ['^rabbit: (pub|xmas|warming|double)', '^(watch|controls)']
    for (const [i, re] of [...parts, `^(?!${parts.map((p) => p.replace('^', '')).join('|')})`].entries()) {
      play(`logic-${i + 1}`, ['--logic', '--tests', re], (dir) => () => consoleErrors(JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))))
    }
  }
  const sections = [...readFileSync(join(root, 'src/world/core/sections.ts'), 'utf8').matchAll(/^ {4}id: '([\w-]+)',$/gm)].map((m) => m[1])
  if (!sections.length) die('found no section ids in core/sections.ts')
  if (need.has('audits')) {
    for (let i = 0; i < 3; i++) {
      const ids = sections.filter((_, n) => n % 3 === i)
      if (ids.length) play(`audits-${i + 1}`, ['--audits', '--section', ids.join(',')], (dir) => judgeAudits(dir, ids))
    }
  }
  if (need.has('sim')) for (const id of sections) jobs.push(() => run(`sim-${id}`, process.execPath, [`${PLAY}/sim.mjs`, '--section', id]))

  // the server runs detached, so it has to be stopped by hand, even when the signal comes while it is still starting
  const starting = ensureDev(URL_)
  const quit = async () => { for (const c of children) c.kill('SIGTERM'); (await starting).stop(); process.exit(1) }
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, quit)
  const dev = await starting
  try {
    await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()() }))
  } finally { dev.stop() }
}

const secs = ((Date.now() - start) / 1000).toFixed(0)
if (failures.length) die(`FAILED in ${secs} s: ${failures.join(', ')}`)
if (workingTree() !== tree) die('files changed while the gate ran: run it again')
writeFileSync(stampFile, JSON.stringify({ tree, base, checks: ['verify', ...need], at: new Date().toISOString() }))
console.log(`gate: passed in ${secs} s, tree ${tree.slice(0, 10)} stamped`)
