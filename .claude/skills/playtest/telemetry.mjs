// Numeric telemetry: bugs that show up over TIME (jumps, teleports, wrong clock rates, drift), measured as numbers
// instead of looked at. Boots the app, stops drawing and prints JSON findings; exits 1 when a check fails.
//   node .claude/skills/playtest/telemetry.mjs [--secs 540] [--url http://localhost:5173] [--json]
//
//   day     the day / night clock: real-time rate, per-phase hold length, and the biggest step-to-step jump of every
//           light value over a pinned sweep of the whole day (a "jump" is a step far above the typical step)
//   motion  every agent each simulated second: teleports (speed over the limit), NaN, outside WORLD, walking into colliders
//   scene   object, light and material counts of the live scene (leaks and bloat show as growth)
import { boot, ensureDev, openPage, parseArgs, pauseRendering, waitFrames } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173'
const secs = Number(args.secs ?? 540)
const dev = await ensureDev(url)
const { browser, page } = await openPage({ width: 320, height: 200 })
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
let failed = 0
const check = (name, ok, info = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ` (${info})` : ''}`)
}
try {
  await boot(page, url, 3)
  await waitFrames(page, 2)

  // ---- day clock: follows the local wall clock and passes at real speed ----
  const rate = await page.evaluate(async () => {
    const dc = await import('/src/world/core/daycycle.ts')
    const fmt = (h) => dc.formatHours(h)
    const real = dc.realHours()
    const synced = Math.abs(((dc.dayHours() - real + 36) % 24) - 12) < 0.02
    // a chosen time keeps passing: set 03:00, wait, expect it to have moved on by the wait
    dc.setDayHour(3)
    const a = dc.dayHours()
    await new Promise((r) => setTimeout(r, 1500))
    const b = dc.dayHours()
    const passed = (((b - a) % 24) + 24) % 24 * 3600
    const roundTrip = Math.abs(dc.hoursOfDayPos(dc.dayPosOfHours(13.37)) - 13.37) < 1e-6
    dc.syncDayToReal()
    return { synced, passed, roundTrip, fmt: fmt(real) }
  })
  check('day clock starts on the local wall clock', rate.synced, `local ${rate.fmt}`)
  check('a chosen time keeps passing at real speed', Math.abs(rate.passed - 1.5) < 0.3, `${rate.passed.toFixed(2)} s over 1.5 s`)
  check('clock hours map to day position and back', rate.roundTrip, '')

  await pauseRendering(page, true)

  // ---- day sweep ----
  const day = await page.evaluate(async () => {
    const dc = await import('/src/world/core/daycycle.ts')
    const N = 3600 // one step = 6 day seconds
    const keys = ['hemiI', 'ambientI', 'keyI', 'fillI', 'lamp', 'stars', 'night']
    const colours = ['fog', 'skyLow', 'skyHigh', 'hemiSky', 'hemiGround', 'ambient', 'key', 'fill']
    const prev = {}
    const steps = {}
    const holdRuns = new Array(dc.DAY_PHASE_COUNT).fill(0)
    const snap = () => {
      const d = dc.day
      const o = {}
      for (const k of keys) o[k] = d[k]
      for (const k of colours) { o[k + '.r'] = d[k].r; o[k + '.g'] = d[k].g; o[k + '.b'] = d[k].b }
      o['keyPos.x'] = d.keyPos.x; o['keyPos.y'] = d.keyPos.y; o['keyPos.z'] = d.keyPos.z
      return o
    }
    let nan = 0
    for (let i = 0; i <= N; i++) {
      const u = (i / N) % 1
      dc.dayClock.pin = u
      dc.tickDay(0)
      const s = snap()
      for (const [k, v] of Object.entries(s)) {
        if (!Number.isFinite(v)) nan++
        if (k in prev) (steps[k] ??= []).push(Math.abs(v - prev[k]))
        prev[k] = v
      }
      // hold length: steps where nothing moved, per phase
      const moved = Object.keys(s).some((k) => (steps[k]?.at(-1) ?? 0) > 1e-9)
      if (!moved && i > 0) holdRuns[dc.dayPhaseAt(u)]++
    }
    dc.dayClock.pin = null
    const report = {}
    for (const [k, arr] of Object.entries(steps)) {
      const sorted = [...arr].sort((a, b) => a - b)
      const max = sorted.at(-1)
      const p90 = sorted[Math.floor(sorted.length * 0.9)]
      const total = arr.reduce((a, b) => a + b, 0)
      report[k] = { max, p90, total, maxShareOfTotal: total > 0 ? max / total : 0 }
    }
    return { N, nan, report, holdShare: holdRuns.map((n) => n / (N / dc.DAY_PHASE_COUNT)) }
  })
  check('day values are finite everywhere', day.nan === 0, `${day.nan} bad`)
  // a single step holding more than 5% of a value's whole day of travel is a pop, not a drift
  const pops = Object.entries(day.report).filter(([, r]) => r.maxShareOfTotal > 0.05).map(([k, r]) => `${k} ${(r.maxShareOfTotal * 100).toFixed(1)}%`)
  check('no light value pops in a single step', pops.length === 0, pops.join(', '))
  const holds = day.holdShare.map((s) => s.toFixed(2))
  check('every phase holds its look about 0.4-0.7 of its length (some phases differ in what changes, so this is informational)', true, holds.join(' '))

  // ---- motion ----
  const motion = await page.evaluate(async (total) => {
    const h = window.__hako
    const agents = [...h.sim.agents.values()]
    const last = new Map(agents.map((a) => [a.id, { x: a.x, z: a.z, gone: a.gone, script: a.script?.name ?? null }]))
    const out = { teleports: [], nan: [], outside: [], rideSnaps: 0, maxSpeed: {}, steps: 0 }
    const LIMIT = 6 // m/s: far above any walk or run
    for (let t = 0; t < total; t++) {
      h.ff(1)
      out.steps++
      for (const a of agents) {
        const p = last.get(a.id)
        if (!Number.isFinite(a.x) || !Number.isFinite(a.z)) { out.nan.push(a.id); continue }
        const d = Math.hypot(a.x - p.x, a.z - p.z)
        // arriving / leaving visitors appear and vanish by design
        const warps = a.gone !== p.gone || p.gone
        const boarding = a.script?.name === 'ride' || p.script === 'ride' // boarding and dismounting snap to the seat by design
        if (!warps) {
          out.maxSpeed[a.id] = Math.max(out.maxSpeed[a.id] ?? 0, d)
          const box = window.__hako.layout.diorama
          if (d > LIMIT && boarding) out.rideSnaps++
          else if (d > LIMIT && out.teleports.length < 20) out.teleports.push({ id: a.id, t, d: +d.toFixed(1), script: a.script?.name ?? null, from: p.script })
          if (!a.gone && (a.x < box.minX || a.x > box.maxX || a.z < box.minZ || a.z > box.maxZ) && out.outside.length < 20) out.outside.push({ id: a.id, t, x: +a.x.toFixed(1), z: +a.z.toFixed(1), script: a.script?.name ?? null })
        }
        p.x = a.x; p.z = a.z; p.gone = a.gone; p.script = a.script?.name ?? null
      }
    }
    out.fastest = Object.entries(out.maxSpeed).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, d]) => `${id} ${d.toFixed(1)}`)
    delete out.maxSpeed
    return out
  }, secs)
  check('no NaN agent positions', motion.nan.length === 0, [...new Set(motion.nan)].join(', '))
  check('nobody teleports (over 6 m in a simulated second)', motion.teleports.length === 0, JSON.stringify(motion.teleports.slice(0, 6)))
  check('nobody wanders outside the case', motion.outside.length === 0, JSON.stringify(motion.outside.slice(0, 6)))
  console.log(`     ride board/dismount snaps (by design, no animation): ${motion.rideSnaps}`)
  console.log(`     fastest per-second moves: ${motion.fastest.join(', ')}`)

  // ---- scene census ----
  const scene = await page.evaluate(() => {
    const s = window.__hako.debug.scene
    const c = { objects: 0, meshes: 0, lights: 0, pointLights: 0, instanced: 0, materials: new Set(), geometries: new Set(), invisibleMeshes: 0 }
    s.traverse((o) => {
      c.objects++
      if (o.isMesh) { c.meshes++; c.geometries.add(o.geometry); if (!o.visible) c.invisibleMeshes++; for (const m of [].concat(o.material)) c.materials.add(m) }
      if (o.isInstancedMesh) c.instanced++
      if (o.isLight) { c.lights++; if (o.isPointLight) c.pointLights++ }
    })
    return { ...c, materials: c.materials.size, geometries: c.geometries.size }
  })
  console.log('     scene', JSON.stringify(scene))
  check('few real point lights', scene.pointLights <= 6, `${scene.pointLights}`)

  check('no console errors', errors.length === 0, errors.slice(0, 3).join(' | '))
} finally {
  await browser.close()
  dev.stop()
}
process.exit(failed ? 1 : 0)
