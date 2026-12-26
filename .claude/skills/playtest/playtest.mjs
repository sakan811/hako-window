#!/usr/bin/env node
// Playtest harness: one persistent headless browser, points the free camera at vantage points around the map,
// screenshots every stop and runs automated checks. Needs the dev server (started if absent).
//
//   node .claude/skills/playtest/playtest.mjs [--out DIR] [--only name,name] [--size 960x600] [--dpr 1] [--keep-dev]
//        [--zoom 38] [--list] [--checks-only] [--at x,z[,zoom[,yaw]]] [--logic] [--collision] [--invariants] [--zfight] [--geometry] [--no-shots]
//        [--fast] [--metrics] [--no-png]   (--fast: fewer settle frames; --metrics: per-stop numbers in report.json and a table on stdout;
//                                          --no-png: keep no PNGs, for number-only runs: add --metrics --fast --no-png --size 640x400)
//        [--url http://localhost:5181/]   (another dev server, e.g. of a second worktree)
//        [--section prague,vienna]   (audits and data tests: only these sections; default all nine)
//        [--hour 4.5]   (hold the day clock at this hour for the tour)
//        [--verbose]   (also print what is not a failure: steps, small floats, walkable solids, INFO lines; report.json always has them)
//        [--draw]   (paint frames even without screenshots; off by default, it makes a GPU-less run ~5x slower)
//        [--tests 'regex']   (--logic: only the tests whose name matches, e.g. 'rabbit: pub'; see reference.md for the parallel split)
//        [--audits]   (= --checks-only --geometry --collision --zfight --invariants: every in-page audit, in every section)
//
// The app mounts one section at a time (core/rabbit.ts) and the overview hub has no colliders or props at all, so the audits
// and the --logic placement tests enter each section in turn and check only that section's ground, people and activities.
//
// Speed: render scale is pinned to --dpr (default 1, not App's auto 2x); runs without screenshots use a 640x400
// viewport; the in-page audits run first with rendering paused (no frame competes for the 2 CPUs), then rendering
// resumes for --logic and the tour. --keep-dev leaves a dev server it started running for the next run.
//
// Output: DIR/<stop>.png, DIR/report.json (with `world`: colliders, activities and NPC routes, for read-only agents),
// and a summary on stdout. Uses window.__hako (dev only, src/world/core/debug.ts): store, layout,
// look(x, z, zoom?, yaw?, pitch?), selectNpc(id), camera(), findPath, resolveMovement, npcs, npcPoses, activities,
// debug.frames, debug.scene.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { boot, ensureDev, frames as framesOf, goTo, openPage, parseArgs, pauseRendering, timer, waitFrames as waitFramesOf } from './harness.mjs'
import * as audit from './audits/index.mjs'
import { logicSuite } from './logic.mjs'
import { ROOMS, STOPS } from './stops.mjs'

/** Numbers for one stop: renderer load, pixel statistics of the frame (64x40 downsample) and the people near the focus. */
async function stopMetrics(page, buf, type) {
  const b64 = buf.toString('base64')
  return page.evaluate(async ([data, mime]) => {
    const img = new Image(); img.src = `data:image/${mime};base64,${data}`; await img.decode()
    const W = 64, H = 40, c = document.createElement('canvas'); c.width = W; c.height = H
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H)
    const d = g.getImageData(0, 0, W, H).data
    let sum = 0, dark = 0, hot = 0; const grid = new Array(9).fill(0), cnt = new Array(9).fill(0); let edge = 0, edgeN = 0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, l = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255
      sum += l; if (l < 0.06) dark++; if (l > 0.93) hot++
      const k = Math.floor(y / (H / 3)) * 3 + Math.floor(x / (W / 3)); grid[k] += l; cnt[k]++
      if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) { edge += l; edgeN++ }
    }
    const n = W * H, r = (v) => +v.toFixed(3), H5 = window.__hako, f = H5.store.getState().focus, i = H5.debug.info
    const near = [...H5.sim.agents.values()].filter((a) => !a.gone && Math.hypot(a.x - f.x, a.z - f.z) < 14).length
    return {
      luma: r(sum / n), dark: r(dark / n), hot: r(hot / n), edgeLuma: r(edge / edgeN), grid3x3: grid.map((v, k) => r(v / cnt[k])),
      calls: i?.render.calls, tris: i?.render.triangles, geoms: i?.memory.geometries, tex: i?.memory.textures, npcsNear: near,
    }
  }, [b64, type])
}
function printMetrics(stops) {
  const rows = Object.entries(stops)
  console.log('stop'.padEnd(26) + 'fps  luma dark  hot   edge  calls tris   npcs')
  for (const [n, s] of rows) console.log(n.padEnd(26) + [s.fps, s.luma, s.dark, s.hot, s.edgeLuma, s.calls, s.tris, s.npcsNear].map((v) => String(v ?? '-').padEnd(5)).join(' '))
  const flag = rows.filter(([, s]) => s.dark > 0.5 || s.hot > 0.15 || s.luma < 0.08)
  if (flag.length) console.log('outliers (dark>50% | hot>15% | luma<0.08): ' + flag.map(([n]) => n).join(', '))
}

const args = parseArgs()
if (args.audits) Object.assign(args, { 'checks-only': true, geometry: true, collision: true, zfight: true, invariants: true })
const shots = !args['checks-only'] && !args['no-shots']
const outDir = resolve(args.out ?? '/tmp/hako-window-playtest')
const [w, h] = (args.size ?? (shots ? '960x600' : '640x400')).split('x').map(Number)
// the audits measure props one by one, so they switch scenery/StaticBatch.tsx off
const url = `${args.url ?? 'http://localhost:5173/'}${args.audits || args.geometry || args.collision || args.zfight ? '?batch=off' : ''}`
mkdirSync(outDir, { recursive: true })

/** Default tour zoom (CameraRig's ZOOM_DEFAULT is 38); --zoom overrides it for stops that do not set their own. */
const TOUR_ZOOM = Number(args.zoom ?? 38)

if (args.list) { console.log(Object.keys(STOPS).join('\n')); process.exit(0) }

const tick = timer()
const dev = await ensureDev(url, { keep: !!args['keep-dev'] })
tick(dev.started ? 'dev server started' : 'dev server reused')

const report = { console: [], stops: {}, checks: {} }
let browser
try {
  const opened = await openPage({ width: w, height: h, dpr: Number(args.dpr ?? 1), draw: shots || !!args.draw })
  browser = opened.browser
  const page = opened.page
  let current = 'boot'
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && report.console.push({ at: current, type: m.type(), text: m.text().slice(0, 300) }))
  page.on('pageerror', (e) => report.console.push({ at: current, type: 'pageerror', text: e.message.slice(0, 300) }))
  const frames = () => framesOf(page)
  const waitFrames = (n, timeout) => waitFramesOf(page, n, timeout)
  // rabbit holes (core/rabbit.ts): wait until the veil has closed and opened again with `id` ('' = outside) as the room
  const waitUntilRoom = async (id, n = 80) => {
    for (let i = 0; i < n; i++) {
      const r = await page.evaluate(() => ({ id: window.__hako.rabbit.id, phase: window.__hako.rabbit.phase }))
      if (r.id === id && r.phase === 'steady') return true
      await waitFrames(1)
    }
    return false
  }
  // Enter a section and wait until its lazy chunk is mounted and its colliders have settled. An empty section is an error:
  // every placement check would pass on it.
  // Wall-clock limit, not frames: while the chunk loads the scene is nearly empty and frames fly by.
  const goSection = async (id, ms = 90000) => {
    if (await page.evaluate(() => window.__hako.rabbit.id)) { await page.evaluate(() => window.__hako.leave()); await waitUntilRoom('') }
    let last = -1, seen
    for (const t0 = Date.now(); Date.now() - t0 < ms; ) {
      const r = await page.evaluate((id) => {
        const { rabbit, debug, store, enterSection } = window.__hako
        if (rabbit.section !== id && rabbit.phase === 'steady') enterSection(id)
        return { at: `${rabbit.section || 'hub'}/${rabbit.id}/${rabbit.phase} -> ${rabbit.next.section}/${rabbit.next.id}`, there: rabbit.section === id && !rabbit.id && rabbit.phase === 'steady' && !!debug.scene?.getObjectByName(`section-${id}`), count: Object.values(store.getState().colliders).filter((c) => c.r !== 0.4).length } // not the r 0.4 bodies of people, which come and go
      }, id)
      seen = r
      if (r.there && r.count > 0 && r.count === last) return r.count
      last = r.there ? r.count : -1
      await waitFrames(1)
    }
    throw new Error(`section ${id} never mounted with colliders (last seen: ${JSON.stringify(seen)})`)
  }
  const goHub = async () => {
    for (let i = 0; i < 80; i++) {
      const r = await page.evaluate(() => { const { rabbit, stepOut } = window.__hako; if (rabbit.phase !== 'steady') return 'busy'; return stepOut() ? 'busy' : 'hub' })
      if (r === 'hub') return
      await waitFrames(1)
    }
    throw new Error('never got back to the overview hub')
  }
  // In-page helpers for the mounted section, as window.__audit: its walkable bounds, which points it owns, and a flood fill
  // over the real movement code (0.25 m cells) from its largest open area.
  const prepareAudit = (id) => page.evaluate(audit.prepareAudit, id)
  const allSections = await (async () => { await page.goto(url); await page.waitForFunction(() => window.__hako?.sections, null, { timeout: 180000 }); return page.evaluate(() => window.__hako.sections.map((d) => d.id)) })()
  // --tests: only the --logic tests whose name matches, so the suite can be split over parallel runs
  const only = args.tests ? new RegExp(String(args.tests)) : null
  const placement = !only || args.audits || only.test('npcs: spots') || only.test('activities: every stand spot')
  const sections = !placement ? [] : args.section ? String(args.section).split(',') : allSections
  const unknown = sections.filter((id) => !allSections.includes(id))
  if (unknown.length) throw new Error(`unknown section ${unknown.join(', ')} (have ${allSections.join(', ')})`)
  // the tour and the logic suite want the scene warm (shaders compiled, NPCs placed); the in-page audits only need it mounted
  await boot(page, url, shots || args.logic ? 10 : 3)
  await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
  tick(`booted (${w}x${h} @ dpr ${args.dpr ?? 1})`)
  report.sections = {}
  report.checks = { colliders: 0, activities: 0, unreachable: [], inRiver: [], overlaps: [], npcRoutes: 0, npcBad: [] }
  report.world = { colliders: [] }
  for (const sec of sections) {
  const R = (report.sections[sec] = {})
  await goSection(sec)
  // in-page audits are pure JS over the scene graph and the colliders: no frame needs to render meanwhile
  await pauseRendering(page, true)
  await prepareAudit(sec)
  tick(`section ${sec}`)

  // ---- automated checks (in-page, no rendering needed) ----
  R.checks = await page.evaluate(audit.placementChecks)
  // a snapshot of what read-only agents would otherwise reconstruct by reading source: colliders (world coords), activity
  // spots and every NPC route, so placement / NPC audits can compute clearances from report.json instead of guessing
  const world = await page.evaluate(audit.worldSnapshot)
  // every NPC spot, waypoint and leg in this section (the --logic suite reports it as a test)
  const npcCheck = await page.evaluate(audit.npcRoutes)
  report.world.activities = world.activities
  report.world.npcs = world.npcs
  report.world.colliders.push(...world.colliders.map((c) => ({ ...c, section: sec })))
  report.checks.colliders += R.checks.colliders
  report.checks.activities += R.checks.activities
  for (const k of ['unreachable', 'inRiver', 'overlaps']) report.checks[k].push(...R.checks[k])
  // the --logic suite has tests for these two; an audit-only run has to fail on them itself
  if (!args.logic) {
    report.logic ??= []
    report.logicSummary ??= { total: 0, failed: 0 }
    for (const [name, bad] of [['activities: reachable', R.checks.unreachable], ['npcs: spots and routes', npcCheck.bad]]) {
      report.logicSummary.total += 1
      if (bad.length) { report.logicSummary.failed += 1; report.logic.push({ name: `${sec} ${name}`, ok: false, detail: `${bad.length}: ${bad.slice(0, 8).join('; ')}` }) }
    }
  }
  report.checks.npcRoutes += npcCheck.routes
  report.checks.npcBad.push(...npcCheck.bad)
  tick(`${sec} checks: ${R.checks.colliders} colliders, ${R.checks.activities} activities (${R.checks.unreachable.length} unreachable), ${npcCheck.routes} NPC routes (${npcCheck.bad.length} bad)`)
  if (args.invariants) {
    // Property / fuzz checks over the movement + nav code. Seeded, so a failure reproduces. No rendering needed.
    const inv = await page.evaluate(audit.invariants)
    R.invariants = inv
    if (args.verbose && inv.reachable) console.error(`reachable ${inv.reachable.reachedM2} of ${inv.reachable.freeM2} m2 of free ground; pockets: ${JSON.stringify(inv.reachable.pockets.slice(0, 8))}`)
    report.logic = report.logic ?? []
    report.logicSummary = report.logicSummary ?? { total: 0, failed: 0 }
    for (const r of inv.results) {
      if (args.verbose || !r.ok) console.error(`${r.info ? 'INFO' : r.ok ? 'PASS' : 'FAIL'} ${sec} invariant: ${r.name}${r.info ? ` (${r.count})` : r.ok ? '' : ` (${r.count}) e.g. ${JSON.stringify(r.detail.slice(0, 3))}`}`)
      report.logicSummary.total += 1
      if (!r.ok) { report.logicSummary.failed += 1; report.logic.push({ name: `${sec} invariant: ${r.name}`, ok: false, detail: `${r.count} counterexample(s)` }) }
    }
  }

  if (args.invariants) tick(`${sec} invariants`)
  if (args.zfight) {
    // Z-fighting audit: flat, near-horizontal surfaces whose tops sit within 8 mm of each other and overlap in XZ flicker
    // against each other (ground decals, snow slabs, path layers). Reported with both owners' positions.
    await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
    const zf = await page.evaluate(audit.zfight)
    R.zfight = zf
    console.error(`${sec} zfight: ${zf.flats} flat surfaces, ${zf.hits.length} coplanar overlaps`)
    for (const h of zf.hits.filter((h) => args.verbose || h.area >= 1).slice(0, 25)) console.error(`  ${h.area >= 1 ? 'ZFIGHT' : 'warn zfight'} at (${h.at}) tops ${h.topA}/${h.topB} area ${h.area} ${h.a} | ${h.b}`)
    report.logicSummary = report.logicSummary ?? { total: 0, failed: 0 }
    report.logic = report.logic ?? []
    report.logicSummary.total += 1
    // fail only on overlaps of 1 m2 or more (a visible flicker); smaller path-stone overlaps are listed as warnings above
    const big = zf.hits.filter((h) => h.area >= 1)
    if (big.length) { report.logicSummary.failed += 1; report.logic.push({ name: `${sec} zfight: coplanar surfaces`, ok: false, detail: `${big.length} overlap(s) >= 1 m2` }) }
  }

  if (args.zfight) tick(`${sec} zfight`)
  if (args.geometry) {
    // Geometry audit (in-page, no rendering): ground support and terrain sanity, found by raycasting the scene.
    //  - void: a walkable cell (free of colliders, inside WORLD) with nothing below it, or only water
    //  - float: a solid mesh whose underside hovers 5-150 mm above the surface directly beneath (visible gap)
    //  - unsupported: a solid mesh standing at ground level with no ground under part of its footprint
    //  - step: walkable ground whose height jumps > 6 cm between neighbouring 0.5 m cells
    await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
    const geo = await page.evaluate(audit.geometry)
    R.geometry = geo
    console.error(`${sec} geometry: ${geo.cells} walkable cells, ${geo.voids.length} void, ${geo.steps.length} steps, ${geo.floats.length} floating, ${geo.unsupported.length} unsupported`)
    for (const v of geo.voids.slice(0, 20)) console.error(`  VOID walkable (${v.x}, ${v.z}) ${v.why}`)
    if (args.verbose) for (const s of geo.steps.slice(0, 15)) console.error(`  STEP at (${s.x}, ${s.z}) dy ${s.dy}`)
    for (const f of geo.floats.filter((f) => f.y < 0.3 && f.gap >= 0.05)) console.error(`  GROUND-FLOAT at (${f.at}) y ${f.y} gap ${f.gap} ${f.where}`)
    if (args.verbose) for (const f of geo.floats.slice(0, 30)) console.error(`  FLOAT at (${f.at}) y ${f.y} gap ${f.gap} ${f.where}`)
    for (const u of geo.unsupported.slice(0, 30)) console.error(`  UNSUPPORTED at (${u.at}) ${u.size[0]}x${u.size[1]} missing ${u.missing}/5 ${u.where}`)
    report.logicSummary = report.logicSummary ?? { total: 0, failed: 0 }
    report.logic = report.logic ?? []
    report.logicSummary.total += 1
    // stacked parts (lamp heads, roof trim) hover by design: only ground-level floats (<0.3 m, gap >= 5 cm) fail the run; 2-5 cm gaps are objects resting on decals
    const groundFloats = geo.floats.filter((f) => f.y < 0.3 && f.gap >= 0.05)
    const bad = geo.voids.length + groundFloats.length + geo.unsupported.length
    if (bad) { report.logicSummary.failed += 1; report.logic.push({ name: `${sec} geometry: ground support`, ok: false, detail: `${geo.voids.length} void, ${groundFloats.length} ground-level floating, ${geo.unsupported.length} unsupported` }) }
  }

  if (args.geometry) tick(`${sec} geometry`)
  if (args.collision) {
    // Footprint audit (in-page, no rendering): can an NPC (radius 0.4) stand where the scene has something solid?
    // Needs window.__hako.debug.scene (set by SceneProbe in App, dev only).
    await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
    const col = await page.evaluate(audit.collision)
    R.collision = col
    console.error(`${sec} collision: ${col.rails} rails, ${col.solidCells} solid cells, ${col.leaks.length} rail leaks, ${col.openSolids.length} walkable solid clusters`)
    for (const l of col.leaks) console.error(`  LEAK rail near (${l.at}) len ${l.len} open ${l.open} ${l.where}`)
    if (args.verbose) for (const c of col.openSolids.slice(0, 10)) console.error(`  warn walkable solid ~(${c.x}, ${c.z}) ${c.cells} cells ${c.where}`)
    report.logicSummary = report.logicSummary ?? { total: 0, failed: 0 }
    report.logicSummary.total += 1
    if (col.leaks.length) { report.logicSummary.failed += 1; report.logic = [...(report.logic ?? []), { name: `${sec} collision: fence rails`, ok: false, detail: `${col.leaks.length} leaking rail(s)` }] }
  }
  if (args.collision) tick(`${sec} collision`)
  await pauseRendering(page, false)
  }
  // everything below needs frames; the camera, watch and key tests start on the overview hub
  if (args.logic || shots) await goHub()
  if (args.logic) tick('logic suite')
  if (args.logic) await logicSuite({ page, report, only, at: (label) => { current = label }, waitFrames, waitUntilRoom, goSection, goHub })

  if (args.logic) tick('logic suite done')
  if (shots) {
    const want = args.at ? { at: args.at.split(',').map(Number) } : args.only ? Object.fromEntries(String(args.only).split(',').map((n) => [n, STOPS[n]])) : STOPS
    // a stop only shows its district while that district is open: note each one's layer, and take them layer by layer
    const layerOf = (name, [x, z]) => name.startsWith('case-') ? ['', ''] : page.evaluate(async ([x, z, room]) => {
      const { sectionAt, sectionForInterior } = await import('/src/world/core/sections.ts')
      return [room ? sectionForInterior(room) : sectionAt(x, z), room]
    }, [x, z, ROOMS[name] ?? ''])
    const plan = []
    for (const [name, pos] of Object.entries(want)) {
      if (!pos) throw new Error(`unknown stop ${name}; names: playtest.mjs --list`)
      plan.push({ name, pos, layer: await layerOf(name, pos) })
    }
    plan.sort((a, b) => a.layer.join('/').localeCompare(b.layer.join('/')))
    if (args.hour !== undefined) await page.evaluate(async (h) => {
      const { setDayHour, setDayLocked } = await import('/src/world/core/daycycle.ts')
      setDayHour(h); setDayLocked(true)
    }, Number(args.hour))
    for (const { name, pos, layer } of plan) {
      current = name
      const [x, z, zoom = TOUR_ZOOM, yaw = 0] = pos
      await goTo(page, ...layer)
      await page.evaluate(([a, b, c, d]) => window.__hako.look(a, b, c, d), [x, z, zoom, yaw])
      const t0 = Date.now(); const f0 = await frames()
      // zoomed-in stops wait longer: the cut-away walls and roof ease down over ~15 frames
      const settle = args.fast ? (zoom >= 55 ? 6 : 2) : (zoom >= 55 ? 16 : 7)
      await waitFrames(settle - 1)
      if (args.metrics) await page.evaluate(() => { const i = window.__hako.debug.info; if (i) { i.autoReset = false; i.reset() } })
      await waitFrames(1)
      if (!args.fast) await page.waitForTimeout(150)
      const f1 = await frames()
      const info = await page.evaluate(() => window.__hako.camera())
      const file = join(outDir, `${name.replace(/[^\w-]/g, '_')}.png`)
      const buf = await page.screenshot(args['no-png'] ? { type: 'jpeg', quality: 40 } : { path: file })
      console.error(`stop ${Object.keys(report.stops).length + 1}/${Object.keys(want).length} ${name}`)
      report.stops[name] = { camera: info, fps: +((f1 - f0) / ((Date.now() - t0) / 1000)).toFixed(2), file: args['no-png'] ? null : file }
      if (args.metrics) Object.assign(report.stops[name], await stopMetrics(page, buf, args['no-png'] ? 'jpeg' : 'png'))
    }
    if (args.metrics) printMetrics(report.stops)
  }
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(report, null, 2))
  if (report.logicSummary) { console.log(`logic: ${report.logicSummary.total - report.logicSummary.failed}/${report.logicSummary.total} passed`); (report.logic ?? []).filter((t) => !t.ok).forEach((t) => console.log(`  FAIL ${t.name}: ${t.detail}`)) }
  console.log(JSON.stringify({ out: outDir, checks: report.checks, console: report.console.filter((c) => c.type !== 'warning').slice(0, 30), stops: Object.keys(report.stops).length }, null, 1))
  if (report.logicSummary?.failed) process.exitCode = 1
} finally {
  await browser?.close()
  dev.stop()
}
