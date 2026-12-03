#!/usr/bin/env node
// Playtest harness: one persistent headless browser, teleports the player around the map,
// screenshots every stop and runs automated checks. Needs the dev server (started if absent).
//
//   node .claude/skills/playtest/playtest.mjs [--out DIR] [--only name,name] [--size 960x600]
//        [--zoom 1.0] [--list] [--checks-only] [--at x,z]
//
// Output: DIR/<stop>.png, DIR/report.json, and a summary on stdout. Uses window.__hako (dev only,
// src/world/core/debug.ts): store, layout, teleport(x,z), findPath, debug.frames.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]?.startsWith('--') ? true : (all[i + 1] ?? true)]] : acc), []),
)
const outDir = resolve(args.out ?? '/tmp/hakoniwa-playtest')
const [w, h] = (args.size ?? '960x600').split('x').map(Number)
const url = 'http://localhost:5173/'
const root = resolve(import.meta.dirname, '../../..')
mkdirSync(outDir, { recursive: true })

// name: [x, z] vantage point. The camera centres on the player, so stand where the subject is.
const STOPS = {
  spawn: [0, 10], 'big-tree': [0, -3], 'hall-statue': [0, 7], 'light-tree': [0, 18], 'market-hall': [0, 33],
  'hall-south-end': [0, 40], 'hall-bench-w': [-3.2, 13.8],
  'river-w': [-20, -10], 'river-e': [20, -10], 'tower-bridge': [-8, -10], 'elizabeth-tower': [-33, -4],
  pub: [-27, -1], 'double-decker': [-15, -4], cabs: [-12, 0], 'phone-boxes': [-7, -7], 'london-eye': [-20, 4],
  carousel: [-31, 5], 'ice-rink': [-23, 12], igloo: [-33, 14], 'warming-hut': [-12, 16.5],
  'chalet-street': [-20, 22], 'festive-arch': [-8, 22], 'xmas-cottage': [-32.9, 38], bandstand: [-19, 35],
  'snowman-family': [-23, 36], 'reindeer-pen': [-35, 24], 'sw-plaza': [-9, 31],
  kaminarimon: [10, -4.5], nakamise: [22, -4.5], shrine: [36, -3], 'ema-wall': [31.5, -3.5],
  'cocoa-hut': [16, 4], 'koi-pond': [22.5, 8], 'star-flyer': [34, 13], tunnel: [18, 10.5], 'gold-trees': [22, 16],
  izakaya: [22, 22], torii: [9.5, 22], vending: [10, 31.5], konbini: [33, 34], imagawayaki: [20.5, 36],
  'e-edge': [37, 20], 'w-edge': [-37, 5], 'se-corner': [37, 38], 'sw-corner': [-37, 38],
}

function findChromium() {
  const base = join(homedir(), '.cache/ms-playwright')
  if (!existsSync(base)) return undefined
  const dirs = readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  for (const d of dirs) for (const sub of ['chrome-linux64', 'chrome-linux-arm64', 'chrome-linux']) {
    const p = join(base, d, sub, 'chrome')
    if (existsSync(p)) return p
  }
}
if (args.list) { console.log(Object.keys(STOPS).join('\n')); process.exit(0) }

const up = async () => fetch(url).then((r) => r.ok).catch(() => false)
let dev
if (!(await up())) {
  dev = spawn('pnpm', ['dev', '--port', '5173', '--strictPort'], { cwd: root, detached: true, stdio: 'ignore' })
  for (let i = 0; i < 80 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500))
}
const stopDev = () => dev && process.kill(-dev.pid, 'SIGTERM')
const executablePath = findChromium()
if (!executablePath) { console.error('No cached chromium. Run: pnpm exec playwright-core install chromium'); stopDev(); process.exit(1) }

const report = { console: [], stops: {}, checks: {} }
let browser
try {
  browser = await chromium.launch({ executablePath, args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-sandbox'] })
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  let current = 'boot'
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && report.console.push({ at: current, type: m.type(), text: m.text().slice(0, 300) }))
  page.on('pageerror', (e) => report.console.push({ at: current, type: 'pageerror', text: e.message.slice(0, 300) }))
  await page.goto(url)
  await page.waitForSelector('canvas', { timeout: 60000 })
  await page.waitForFunction(() => window.__hako, { timeout: 30000 })
  const frames = () => page.evaluate(() => window.__hako.debug.frames)
  const waitFrames = async (n, timeout = 40000) => {
    const f0 = await frames()
    await page.waitForFunction((t) => window.__hako.debug.frames >= t, f0 + n, { timeout, polling: 200 }).catch(() => {})
  }
  await waitFrames(10)
  if (args.zoom) for (let i = 0; i < 4; i++) { await page.mouse.move(w / 2, h / 2); await page.mouse.wheel(0, -Number(args.zoom) * 100) }

  // ---- automated checks (in-page, no rendering needed) ----
  report.checks = await page.evaluate(() => {
    const { store, layout, findPath } = window.__hako
    const s = store.getState()
    const out = { colliders: Object.keys(s.colliders).length, interactables: Object.keys(s.interactables).length, unreachable: [], inRiver: [], overlaps: [] }
    const spawn = layout.playerSpawn
    for (const it of Object.values(s.interactables)) {
      const p = findPath(spawn.x, spawn.z, it.x, it.z)
      const last = p[p.length - 1]
      if (!p.length || Math.hypot(last.x - it.x, last.z - it.z) > it.r) out.unreachable.push(it.id)
      if (it.z < -11) out.inRiver.push(it.id)
    }
    const cs = Object.values(s.colliders)
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i], b = cs[j]
      const d = Math.hypot(a.x - b.x, a.z - b.z)
      if (d < Math.min(a.r, b.r) * 0.5 && a.r < 3 && b.r < 3) out.overlaps.push(`${a.id}~${b.id}`)
    }
    out.overlaps = out.overlaps.slice(0, 40)
    return out
  })
  if (!args['checks-only']) {
    const want = args.at ? { at: args.at.split(',').map(Number) } : args.only ? Object.fromEntries(String(args.only).split(',').map((n) => [n, STOPS[n]])) : STOPS
    for (const [name, pos] of Object.entries(want)) {
      if (!pos) { console.error('unknown stop', name); continue }
      current = name
      await page.evaluate(([x, z]) => window.__hako.teleport(x, z), pos)
      const t0 = Date.now(); const f0 = await frames()
      await waitFrames(7)
      await page.waitForTimeout(600)
      const f1 = await frames()
      const info = await page.evaluate(() => {
        const s = window.__hako.store.getState()
        return { player: s.player, nearbyNpc: s.nearbyNpc?.name ?? null, nearbyInteract: s.nearbyInteract?.prompt ?? null }
      })
      const file = join(outDir, `${name.replace(/[^\w-]/g, '_')}.png`)
      await page.screenshot({ path: file })
      report.stops[name] = { ...info, fps: +((f1 - f0) / ((Date.now() - t0) / 1000)).toFixed(2), file }
    }
  }
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ out: outDir, checks: report.checks, console: report.console.slice(0, 30), stops: Object.keys(report.stops).length }, null, 1))
} finally {
  await browser?.close()
  stopDev()
}
