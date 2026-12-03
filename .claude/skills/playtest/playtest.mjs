#!/usr/bin/env node
// Playtest harness: one persistent headless browser, teleports the player around the map,
// screenshots every stop and runs automated checks. Needs the dev server (started if absent).
//
//   node .claude/skills/playtest/playtest.mjs [--out DIR] [--only name,name] [--size 960x600]
//        [--zoom 1.0] [--list] [--checks-only] [--at x,z] [--logic] [--no-shots]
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
  if (args.logic) {
    report.logic = []
    const key = (k) => page.keyboard.press(k)
    const st = () => page.evaluate(() => { const s = window.__hako.store.getState(); return { player: s.player, emote: s.emote, seat: !!s.seat, photo: s.photo, pov: s.pov, muted: s.muted, dialogue: s.dialogue ? { speaker: s.dialogue.speaker, n: s.dialogue.lines.length, choices: !!s.dialogue.choices } : null, nearbyNpc: s.nearbyNpc?.id ?? null, nearbyInteract: s.nearbyInteract?.id ?? null, moveTarget: s.moveTarget } })
    const go = async (x, z, n = 4) => { await page.evaluate(([a, b]) => { window.__hako.store.setState({ dialogue: null }); window.__hako.teleport(a, b) }, [x, z]); await waitFrames(n); }
    const test = async (name, fn) => {
      current = `logic:${name}`
      const errs0 = report.console.filter((c) => c.type !== 'warning' && !/ERR_CONNECTION_REFUSED/.test(c.text)).length
      let ok = true, detail = ''
      try { detail = (await fn()) ?? '' } catch (e) { ok = false; detail = String(e.message ?? e).slice(0, 300) }
      const newErrs = report.console.filter((c) => c.type !== 'warning' && !/ERR_CONNECTION_REFUSED/.test(c.text)).length - errs0
      if (newErrs) { ok = false; detail += ` [${newErrs} console error(s)]` }
      report.logic.push({ name, ok, detail })
      console.error(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`)
    }
    const expect = (c, msg) => { if (!c) throw new Error(msg) }

    // pure data/logic checks (no rendering needed)
    await test('movement: WORLD bounds clamp', () => page.evaluate(() => {
      const { resolveMovement } = window.__hako
      for (const [x, z] of [[-99, 0], [99, 0], [0, -99], [0, 99]]) {
        const o = resolveMovement(x, z, 0.4)
        if (Math.abs(o.x) > 40.01 || o.z < -11.01 || o.z > 41.01) return Promise.reject(new Error(`(${x},${z}) -> (${o.x},${o.z})`))
      }
      return 'ok'
    }))
    await test('npcs: spots/waypoints clear of colliders, reachable from spawn', () => page.evaluate(() => {
      const { store, npcs, findPath, layout } = window.__hako
      const cs = Object.values(store.getState().colliders)
      const bad = []
      const ids = new Set()
      for (const n of npcs) {
        if (ids.has(n.id)) bad.push(`dup id ${n.id}`)
        ids.add(n.id)
        const pts = n.route.kind === 'idle' ? [n.route] : n.route.points
        for (const p of pts) {
          if (p.z < -10.5) bad.push(`${n.id} in river (${p.x},${p.z})`)
          if (Math.abs(p.x) > 40 || p.z > 41) bad.push(`${n.id} out of world (${p.x},${p.z})`)
          const hit = cs.find((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r * 0.6 && Math.hypot(c.x - p.x, c.z - p.z) > 0.05)
          if (hit) bad.push(`${n.id} on collider (${p.x},${p.z}) ~ ${hit.id}@${hit.x.toFixed(1)},${hit.z.toFixed(1)} r${hit.r}`)
          const path = findPath(layout.playerSpawn.x, layout.playerSpawn.z, p.x, p.z)
          const last = path[path.length - 1]
          if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 1.5) bad.push(`${n.id} unreachable (${p.x},${p.z})`)
        }
      }
      return bad.length ? Promise.reject(new Error(bad.slice(0, 8).join('; '))) : `${npcs.length} npcs ok`
    }))

    // interactables: walk up, press E, expect a response and a clean stand-up for benches
    const its = await page.evaluate(() => Object.values(window.__hako.store.getState().interactables).map((i) => ({ id: i.id, x: i.x, z: i.z, r: i.r, prompt: i.prompt })))
    for (const it of its) {
      await test(`interact: ${it.id}`, async () => {
        const spot = await page.evaluate(([ix, iz, ir]) => {
          const { resolveMovement } = window.__hako
          for (let rad = 0.3; rad < ir; rad += 0.3) for (let a = 0; a < 16; a++) {
            const x = ix + Math.cos(a * Math.PI / 8) * rad, z = iz + Math.sin(a * Math.PI / 8) * rad
            const o = resolveMovement(x, z, 0.4)
            if (Math.hypot(o.x - x, o.z - z) < 0.01 && Math.hypot(x - ix, z - iz) < ir - 0.05) return { x, z }
          }
          return null
        }, [it.x, it.z, it.r])
        expect(spot, 'no free standing spot inside its interact range')
        await go(spot.x, spot.z)
        let s = await st()
        expect(s.nearbyInteract, `no prompt near its own position: spot ${spot.x.toFixed(1)},${spot.z.toFixed(1)} player ${s.player.x.toFixed(1)},${s.player.z.toFixed(1)} it ${it.x},${it.z} r${it.r} seat=${s.seat} dlg=${!!s.dialogue}`)
        const wasNearest = s.nearbyInteract === it.id
        await key('KeyE'); await waitFrames(5)
        s = await st()
        if (it.id.startsWith('bench-') && wasNearest && s.dialogue) return 'E went to a nearby NPC first (NPC has priority over benches)'
        if (it.id.startsWith('bench-') && wasNearest) {
          for (let i = 0; i < 6 && !s.seat; i++) { await waitFrames(2); s = await st() }
          expect(s.seat, `bench did not seat the player (emote=${s.emote}, player ${s.player.x.toFixed(1)},${s.player.z.toFixed(1)})`)
          await key('KeyE'); await waitFrames(4)
          s = await st(); expect(!s.seat && s.emote !== 'sit', 'could not stand up')
        }
        return wasNearest ? 'ok' : `nearest was ${s.nearbyInteract} (overlapping ranges)`
      })
    }

    // idle NPCs: stand beside them, talk, read all lines, answer any question, dialogue closes
    const idleNpcs = await page.evaluate(() => window.__hako.npcs.filter((n) => n.route.kind === 'idle').map((n) => ({ id: n.id, name: n.name, x: n.route.x, z: n.route.z })))
    for (const n of idleNpcs) {
      await test(`npc: ${n.id}`, async () => {
        let s
        for (const [dx, dz] of [[0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [1.3, 0], [0, 1.3]]) {
          await go(n.x + dx, n.z + dz, 5)
          s = await st()
          if (s.nearbyNpc === n.id) break
        }
        expect(s.nearbyNpc === n.id, `prompt shows ${s.nearbyNpc ?? 'nothing'} instead of ${n.id}`)
        await key('KeyE'); await page.waitForTimeout(400)
        s = await st(); expect(s.dialogue && s.dialogue.speaker === n.name, `dialogue speaker ${s.dialogue?.speaker}`)
        for (let i = 0; i < 30 && s.dialogue; i++) {
          await key(s.dialogue.choices ? 'Digit1' : 'KeyE'); await key(s.dialogue.choices ? 'Digit1' : 'KeyE'); await page.waitForTimeout(250)
          s = await st()
        }
        expect(!s.dialogue, 'dialogue never closed')
      })
    }

    await test('controls: emotes 1/2/3 toggle and walking cancels', async () => {
      await go(0, 10)
      for (const [k, e] of [['Digit1', 'wave'], ['Digit2', 'dance'], ['Digit3', 'sit']]) {
        await key(k); expect((await st()).emote === e, `${k} did not set ${e}`)
        await key(k); expect((await st()).emote === null, `${k} did not toggle off`)
      }
    })
    await test('controls: photo mode P toggles and Escape leaves', async () => {
      await key('KeyP'); expect((await st()).photo, 'P did not enter photo')
      await key('Escape'); expect(!(await st()).photo, 'Escape did not leave photo')
    })
    await test('controls: street view V toggles', async () => {
      await key('KeyV'); await waitFrames(2); expect((await st()).pov, 'V did not enter pov')
      await key('KeyV'); await waitFrames(2); expect(!(await st()).pov, 'V did not leave pov')
    })
    await test('controls: M mutes and unmutes', async () => {
      const a = (await st()).muted
      await key('KeyM'); expect((await st()).muted !== a, 'M did nothing')
      await key('KeyM'); expect((await st()).muted === a, 'M did not restore')
    })
    await test('controls: click-to-move reaches a nearby target', async () => {
      await go(0, 10)
      await page.evaluate(() => window.__hako.store.getState().setMoveTarget({ x: 2, z: 7 }))
      await waitFrames(30)
      const s = await st()
      expect(Math.hypot(s.player.x - 2, s.player.z - 7) < 1.2, `ended at (${s.player.x.toFixed(1)},${s.player.z.toFixed(1)})`)
    })
    await test('controls: walking into the north river edge stops at the world bound', async () => {
      await go(0, -9)
      await page.keyboard.down('KeyW'); await waitFrames(25); await page.keyboard.up('KeyW')
      expect((await st()).player.z >= -11.01, 'walked into the river')
    })
    const failed = report.logic.filter((t) => !t.ok)
    report.logicSummary = { total: report.logic.length, failed: failed.length }
  }
  if (!args['checks-only'] && !args['no-shots']) {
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
  if (report.logicSummary) { console.log(`logic: ${report.logicSummary.total - report.logicSummary.failed}/${report.logicSummary.total} passed`); report.logic.filter((t) => !t.ok).forEach((t) => console.log(`  FAIL ${t.name}: ${t.detail}`)) }
  console.log(JSON.stringify({ out: outDir, checks: report.checks, console: report.console.slice(0, 30), stops: Object.keys(report.stops).length }, null, 1))
  if (report.logicSummary?.failed) process.exitCode = 1
} finally {
  await browser?.close()
  stopDev()
}
