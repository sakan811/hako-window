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
//        [--draw]   (paint frames even without screenshots; off by default, it makes a GPU-less run ~5x slower)
//        [--tests 'regex']   (--logic: only the tests whose name matches, e.g. 'rabbit: pub'; see SKILL.md for the parallel split)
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
/** Zoom for interior stops (rooms are rabbit holes now: the stop goes into the building first, see ROOMS). */
const INSIDE = 78
/** Stop name -> building id (core/interiors.ts): these stops call __hako.enter(id) and wait for the room before looking. */
const ROOMS = {
  'pub-inside': 'pub', 'pub-inside-orbit': 'pub', 'konbini-inside': 'konbini', 'konbini-inside-orbit': 'konbini',
  'xmas-cottage-inside': 'christmasHouse', 'xmas-cottage-inside-orbit': 'christmasHouse', 'warming-hut-inside': 'warmingHut', 'warming-hut-inside-orbit': 'warmingHut',
  'izakaya-inside': 'flagshipIzakaya', 'izakaya-inside-orbit': 'flagshipIzakaya', 'tea-pavilion-inside': 'teaPavilion', 'tea-pavilion-inside-orbit': 'teaPavilion',
  'double-decker-inside': 'doubleDecker', 'double-decker-inside-orbit': 'doubleDecker',
  'shrine-inside': 'shrine', 'shrine-inside-orbit': 'shrine',
  'cocoa-hut-inside': 'cocoaHut', 'market-hall-inside': 'marketHall', 'strasbourg-cathedral-inside': 'strasbourgCathedral',
  'nuremberg-frauenkirche-inside': 'nurembergFrauenkirche', 'prague-town-hall-inside': 'pragueTownHall', 'vienna-rathaus-inside': 'viennaRathaus',
}
const Q = Math.PI / 2
// name: [x, z, zoom?, yaw?] -> __hako.look(x, z, zoom, yaw). The camera centres on (x, z).
const STOPS = {
  'chestnut-roaster': [-32.6, 15.6, 14], 'taiyaki-queue': [23.8, -5.2, 14], 'tokyo-bench': [35.5, 16.2, 14], 'snow-kids': [-36, 6.7, 14],
  'advent-stall': [-21.5, 28, 14], 'snow-globe-maker': [-4.6, 37.4, 12],
  // Strasbourg (north-west): the giant tree square, the cathedral and its spire, Petite France and the stork, the crib, the oven cart, the main street
  'strasbourg-square': [-20, -58, 26], 'strasbourg-cathedral': [-27.5, -78, 24], 'petite-france': [-35, -56, 28], 'strasbourg-crib': [-37, -75, 60],
  'strasbourg-oven-cart': [-12.5, -76, 60], 'north-main-street': [0, -58, 30], 'strasbourg-from-se': [-22, -62, 14],
  'strasbourg-from-nw': [-22, -62, 24, Math.PI],
  // Nuremberg (north-east): the Hauptmarkt and its fountain, the Frauenkirche and its balcony, the castle, the striped stalls, the grill, the quay houses
  'nuremberg-hauptmarkt': [21, -62, 26], 'nuremberg-fountain': [21, -60, 40], 'nuremberg-frauenkirche': [21, -79, 22], 'nuremberg-christkind': [21, -76, 55],
  'nuremberg-kaiserburg': [35, -80, 26], 'nuremberg-stalls': [19, -47, 30], 'nuremberg-grill': [29, -76.5, 60], 'nuremberg-quay': [36, -58, 28],
  'nuremberg-from-se': [24, -62, 14], 'nuremberg-from-nw': [24, -62, 24, Math.PI],
  // South: the boulevard behind the old fence, the main street, and Prague (south-west): the square, the Astronomical Clock, the Tyn church, the monument, the tree, the crib and pen, the stalls, the houses
  'south-boulevard': [-10, 45, 30], 'south-main-street': [0, 66, 30], 'prague-square': [-22, 68, 28], 'prague-clock': [-16, 54, 22], 'prague-tyn': [-29, 53, 22],
  'prague-hus': [-21.5, 67.6, 40], 'prague-tree': [-13.5, 67.6, 30], 'prague-crib-pen': [-33, 67, 50], 'prague-stalls': [-21, 60, 40], 'prague-houses': [-37, 70, 30],
  'prague-from-se': [-22, 68, 14], 'prague-from-nw': [-22, 68, 24, Math.PI],
  // Vienna (south-east): the Rathaus, the Rathauspark trail and tree, the choir stage, the huts, the carousel, the Riesenrad, the crib, the townhouses
  'vienna-square': [23, 68, 28], 'vienna-rathaus': [32, 54, 24], 'vienna-trail': [25.5, 71, 30], 'vienna-choir': [11, 67, 50], 'vienna-stalls': [20, 60, 40],
  'vienna-carousel': [13.4, 76, 40], 'vienna-riesenrad': [37.5, 83.6, 24], 'vienna-crib': [7.8, 75.6, 55], 'vienna-houses': [30, 80, 30],
  // the Christmas Grove: the whole tree, its foot with the train and presents, the singers, the huts, the arch, the fires
  'grove-tree': [-5, 102, 20], 'grove-foot': [1, 109, 58], 'grove-carols': [-14, 107, 55], 'grove-huts': [-9, 96, 45], 'grove-arch': [0, 93, 45],
  'grove-fire': [14, 117, 55], 'grove-tallinn': [-17.5, 115.5, 48], 'grove-letterbox': [17.5, 105, 55], 'grove-from-nw': [0, 103, 20, Math.PI],
  'vienna-from-se': [23, 68, 14], 'vienna-from-nw': [23, 68, 24, Math.PI],
  start: [0, 10], 'big-tree': [0, -3], 'hall-statue': [0, 7], 'light-tree': [0, 18], 'market-hall': [0, 33],
  'hall-south-end': [0, 40], 'hall-bench-w': [-3.2, 13.8], 'joya-bell': [33, -11.3, 60], 'hagoita-stall': [31.4, 2.9, 60],
  'river-w': [-32, -20, 18], 'river-e': [34, -22, 18], 'tower-bridge': [0, -17, 28], 'river-promenade': [0, -31, 28], 'river-from-nw': [0, -24, 10, Math.PI], 'elizabeth-tower': [-33, -4],
  pub: [-27, -1], 'double-decker': [-15, -4], cabs: [-12, 0], 'phone-boxes': [-7, -7], 'london-eye': [-20, 4],
  carousel: [-31, 5], 'ice-rink': [-23, 12], igloo: [-33, 14], 'warming-hut': [-12, 16.5],
  'chalet-street': [-20, 22], 'festive-arch': [-8, 22], 'xmas-cottage': [-32.9, 38], bandstand: [-19, 35],
  'snowman-family': [-23, 36], 'reindeer-pen': [-35, 24], 'sw-plaza': [-9, 31],
  kaminarimon: [10, -4.5], nakamise: [22, -4.5], shrine: [36, -3], 'ema-wall': [31.5, -3.5],
  'cocoa-hut': [16, 4], 'koi-pond': [22.5, 8], 'star-flyer': [34, 13], tunnel: [18, 10.5], 'gold-trees': [22, 16],
  izakaya: [22, 22], torii: [9.5, 22], vending: [10, 31.5], konbini: [33, 34], imagawayaki: [23, 35],
  'fire-pit': [-24.4, 31.8, 70], 'skate-hire': [-13.5, 8.8, 70], 'chestnut-cart': [-11.2, -9.6, 70], kumade: [31.4, 3.8, 70],
  'e-edge': [37, 20], 'w-edge': [-37, 5], 'se-corner': [37, 38], 'sw-corner': [-37, 38],
  // orbited views: the backs of things, which the default south-east view never shows
  'hallway-from-sw': [0, 10, TOUR_ZOOM, Q], 'london-from-nw': [-20, 10, TOUR_ZOOM, Math.PI], 'tokyo-from-ne': [20, 10, TOUR_ZOOM, -Q],
  'nakamise-from-n': [22, -4.5, TOUR_ZOOM, Math.PI * 0.75],
  // zoomed out to the whole display case on its table
  'case-overview': [0, 2.5, 8], 'case-overview-orbit': [0, 2.5, 8, Math.PI * 0.75],
  // inside the walk-in buildings (rabbit holes, core/rabbit.ts): only that room is drawn, camera-facing walls and roof cut away
  'pub-inside': [-27, -4.2, INSIDE], 'pub-inside-orbit': [-27, -4.2, INSIDE, Math.PI], 'konbini-inside': [33, 31.5, INSIDE],
  'konbini-inside-orbit': [33, 31.5, INSIDE, Q], 'xmas-cottage-inside': [-32.9, 32.6, INSIDE], 'xmas-cottage-inside-orbit': [-32.9, 32.6, INSIDE, -Q],
  'warming-hut-inside': [-12.0, 13.6, INSIDE], 'warming-hut-inside-orbit': [-12.0, 13.6, INSIDE, Q],
  'izakaya-inside': [20.3, 17.8, INSIDE], 'izakaya-inside-orbit': [20.3, 17.8, INSIDE, -Q],
  'tea-pavilion-inside': [27.1, 38.0, INSIDE], 'tea-pavilion-inside-orbit': [27.1, 38.0, INSIDE, Q],
  'double-decker-inside': [-15, -7.2, INSIDE], 'double-decker-inside-orbit': [-15, -7.2, INSIDE, Math.PI],
  'shrine-inside': [36.2, -7.2, INSIDE], 'shrine-inside-orbit': [36.2, -7.2, INSIDE, -Q],
  'cocoa-hut-inside': [14, 3, INSIDE], 'market-hall-inside': [0, 36.5, 50], 'strasbourg-cathedral-inside': [-27.5, -81.5, 54],
  'nuremberg-frauenkirche-inside': [21, -82.2, 56], 'prague-town-hall-inside': [-13.5, 52.5, 56], 'vienna-rathaus-inside': [32, 52.5, 52],
  // hidden vignettes (props/Vignettes.tsx), zoomed in and orbited to face each scene's front (yaw = front angle - PI/4)
  'vignette-fox': [38.4, 17.55, 90, Math.PI * 0.75 + 0.35], 'vignette-snowman-kit': [-37.5, 9.5, 90, -Q],
  'vignette-tanuki': [37.4, -10.1, 90, Math.PI * 0.75], 'vignette-lost-letter': [-7.95, 12.55, 90, -Math.PI],
  'vignette-tea-party': [4.0, 13.8, 90, -Math.PI * 0.75],
}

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
  const prepareAudit = (id) => page.evaluate((id) => {
    const { sections, sectionAt, resolveMovement, world: W } = window.__hako
    const def = sections.find((d) => d.id === id)
    const b = { minX: Math.max(def.minX, W.minX), maxX: Math.min(def.maxX, W.maxX), minZ: Math.max(def.minZ, W.minZ), maxZ: Math.min(def.maxZ, W.maxZ) }
    const inBounds = (d, x, z) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ
    // section bounds overlap a little: sectionAt decides if it mounts the point at all, else the first section that does
    const owner = (x, z) => { const c = sections.filter((d) => inBounds(d, x, z)).map((d) => d.id); const at = sectionAt(x, z); return c.includes(at) ? at : c[0] ?? at }
    const free = (x, z) => { const r = resolveMovement(x, z, 0.4); return Math.hypot(r.x - x, r.z - z) < 0.01 }
    const C = 0.25, NX = Math.floor((b.maxX - b.minX) / C) + 1, NZ = Math.floor((b.maxZ - b.minZ) / C) + 1
    const comp = new Int32Array(NX * NZ).fill(-1), areas = []
    const px = (k) => b.minX + (k % NX) * C, pz = (k) => b.minZ + Math.floor(k / NX) * C
    for (let k = 0; k < comp.length; k++) if (free(px(k), pz(k))) comp[k] = -2
    for (let k = 0; k < comp.length; k++) {
      if (comp[k] !== -2) continue
      const n = areas.length, q = [k]; comp[k] = n
      let sx = 0, sz = 0
      for (let h = 0; h < q.length; h++) {
        const m = q[h], i = m % NX, j = (m - i) / NX
        sx += px(m); sz += pz(m)
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = i + di, nj = j + dj
          if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ) continue
          const nk = nj * NX + ni
          if (comp[nk] === -2) { comp[nk] = n; q.push(nk) }
        }
      }
      areas.push({ n, m2: +(q.length * C * C).toFixed(1), at: [+(sx / q.length).toFixed(1), +(sz / q.length).toFixed(1)] })
    }
    const main = areas.reduce((m, a) => (!m || a.m2 > m.m2 ? a : m), null)
    let start = null
    for (let k = 0; k < comp.length; k++) if (comp[k] === main?.n) { const d = Math.hypot(px(k) - def.cx, pz(k) - def.cz); if (!start || d < start.d) start = { x: px(k), z: pz(k), d } }
    window.__audit = {
      id, bounds: b, start, areas, main, free,
      owns: (x, z) => owner(x, z) === id,
      /** can someone walk from the section's open ground to within `tol` metres of (x, z)? */
      reaches: (x, z, tol) => {
        const ci = Math.round((x - b.minX) / C), cj = Math.round((z - b.minZ) / C), n = Math.ceil(tol / C)
        for (let j = Math.max(0, cj - n); j <= Math.min(NZ - 1, cj + n); j++) for (let i = Math.max(0, ci - n); i <= Math.min(NX - 1, ci + n); i++) {
          const k = j * NX + i
          if (comp[k] === main?.n && Math.hypot(px(k) - x, pz(k) - z) <= tol) return true
        }
        return false
      },
    }
  }, id)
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
  R.checks = await page.evaluate(() => {
    const { store, findPath, activities: every } = window.__hako
    const { start: hub, owns, reaches } = window.__audit
    const activities = every.filter((a) => owns(a.x, a.z))
    const s = store.getState()
    const out = { colliders: Object.keys(s.colliders).length, activities: activities.length, unreachable: [], inRiver: [], overlaps: [] }
    // NPCs walk to activities with core/nav.ts: every stand spot must be reachable from the section's open ground
    for (const a of activities) {
      const p = findPath(hub.x, hub.z, a.x, a.z)
      const last = p[p.length - 1]
      if (!last || Math.hypot(last.x - a.x, last.z - a.z) > 1.0 || !reaches(a.x, a.z, 1.0)) out.unreachable.push(a.id)
      if (a.z < window.__hako.world.minZ) out.inRiver.push(a.id)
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
  // a snapshot of what read-only agents would otherwise reconstruct by reading source: colliders (world coords), activity
  // spots and every NPC route, so placement / NPC audits can compute clearances from report.json instead of guessing
  const world = await page.evaluate(() => {
    const { store, activities, npcs } = window.__hako
    const r2 = (v) => Math.round(v * 100) / 100
    return {
      colliders: Object.values(store.getState().colliders).map((c) => ({ id: c.id, x: r2(c.x), z: r2(c.z), r: r2(c.r) })),
      activities: activities.map((a) => ({ id: a.id, kind: a.kind, x: r2(a.x), z: r2(a.z), tx: r2(a.tx), tz: r2(a.tz) })),
      npcs: npcs.map((n) => ({ id: n.id, hobbies: n.hobbies ?? [], routes: [n.route, ...(n.schedule ?? []).map((s) => s.route)].map((r) => (r.kind === 'idle' ? { kind: 'idle', x: r.x, z: r.z } : { kind: r.kind, points: r.points.map((p) => [p.x, p.z]) })) })),
    }
  })
  // every NPC spot, waypoint and leg in this section (the --logic suite reports it as a test)
  const npcCheck = await page.evaluate(async () => {
    const { INTERIORS, insideFootprint } = await import('/src/world/core/interiors.ts')
    const { PEOPLE } = await import('/src/world/sim/people.ts')
    // the landmarks and the bus are solid blocks to nav: whoever lives inside one never walks out, so only outdoor rules are skipped
    const inSolid = (p) => INTERIORS.some((d) => insideFootprint(d.id, p.x, p.z, 0, true) && !window.__audit.reaches(p.x, p.z, 1.5) && !window.__audit.free(d.x, d.z))
    const { store, npcs, npcPoses, findPath, layout } = window.__hako
    const all = Object.values(store.getState().colliders)
    // an NPC standing still registers its own r 0.4 body collider (idle spots, and scheduled NPCs once they settle):
    // leave those out, keep everything else
    const idleSpots = npcs.flatMap((n) => [n.route, ...(n.schedule ?? []).map((s) => s.route)]).filter((r) => r.kind === 'idle')
    const isBody = (c) => c.r === 0.4 && (idleSpots.some((r) => Math.hypot(r.x - c.x, r.z - c.z) < 0.1) || [...npcPoses.values()].some((p) => Math.hypot(p.x - c.x, p.z - c.z) < 0.1))
    const cs = all.filter((c) => !isBody(c))
    // edge clearance (distance to the rim) of the nearest collider to segment a-b (a point when a === b); < 0.4 fails
    const segHit = (a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz
      return cs.find((c) => {
        const t = L ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / L)) : 0
        return Math.hypot(a.x + t * dx - c.x, a.z + t * dz - c.z) - c.r < 0.4
      })
    }
    const { start: hub, owns, reaches, id: sec } = window.__audit
    const bad = []
    const ids = new Set()
    let routes = 0
    for (const n of npcs) {
      if (ids.has(n.id)) bad.push(`dup id ${n.id}`)
      ids.add(n.id)
      for (const route of [n.route, ...(n.schedule ?? []).map((s) => s.route)]) {
        const pts = route.kind === 'idle' ? [route] : route.points
        if (!pts.some((p) => owns(p.x, p.z))) continue
        routes++
        for (const p of pts) {
          if (!owns(p.x, p.z)) continue // a stretch in another section, checked there
          if (route.kind === 'idle' && !PEOPLE[n.id]?.roams && inSolid(p)) continue
          if (layout.north.noGo.some((r) => p.x > r.minX && p.x < r.maxX && p.z > r.minZ && p.z < r.maxZ)) bad.push(`${n.id} in river or on the far bank (${p.x},${p.z})`)
          if (Math.abs(p.x) > 40 || p.z > window.__hako.world.maxZ || p.z < -86) bad.push(`${n.id} out of world (${p.x},${p.z})`)
          const hit = segHit(p, p)
          if (hit) bad.push(`${n.id} within 0.4 m of collider (${p.x},${p.z}) ~ ${hit.id}@${hit.x.toFixed(1)},${hit.z.toFixed(1)} r${hit.r}`)
          const path = findPath(hub.x, hub.z, p.x, p.z)
          const last = path[path.length - 1]
          // an idle spot is blocked in the nav grid by the NPC's own body collider (r 0.4, padded by 0.4), so the path
          // ends at the nearest free cell around it: allow 1.5 m there, 1.0 m for waypoints
          // staff behind a counter ring (def.serveDist) stand inside the stall: the path ends at the counter, up to 2.2 m away
          const tol = route.kind === 'idle' ? (n.serveDist || ['vendor', 'staff'].includes(PEOPLE[n.id]?.role) ? 2.2 : 1.5) : 1.0
          if (!last || Math.hypot(last.x - p.x, last.z - p.z) > tol || !reaches(p.x, p.z, tol)) bad.push(`${n.id} unreachable by nav (${p.x},${p.z}) path ends ${last ? Math.hypot(last.x - p.x, last.z - p.z).toFixed(2) : '-'} m away`)
        }
        // straight legs between consecutive waypoints stay clear too
        // (a wander route loops, so its last leg runs back to the first point)
        for (let i = 0; i < (route.kind === 'wander' ? pts.length : 0); i++) {
          const a = pts[i], z = pts[(i + 1) % pts.length]
          if (!owns(a.x, a.z) || !owns(z.x, z.z)) continue
          const hit = segHit(a, z)
          if (hit) bad.push(`${n.id} leg (${a.x},${a.z})->(${z.x},${z.z}) within 0.4 m of ${hit.id}@${hit.x.toFixed(1)},${hit.z.toFixed(1)} r${hit.r}`)
        }
      }
    }
    return { routes, bad: bad.map((t) => `${sec}: ${t}`) }
  })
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
    const inv = await page.evaluate(() => {
      const { store, resolveMovement: res } = window.__hako
      const { bounds: B, owns, areas, main } = window.__audit
      let seed = 12345
      const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
      const cs = Object.values(store.getState().colliders)
      const R = 0.4, EPS = 1e-3
      // penetration depth: how far a walker (NPC body) of radius R is inside collider c (0.1 m of squeeze is tolerated)
      const DEPTH = 0.1
      const inside = (x, z) => cs.find((c) => c.r + R - Math.hypot(x - c.x, z - c.z) > DEPTH)
      const out = { colliders: cs.length, results: [] }
      const add = (name, bad, info = false) => out.results.push({ name, ok: info || bad.length === 0, info, count: bad.length, detail: bad.slice(0, 5) })
      const W = window.__hako.world
      const rx = () => B.minX + rnd() * (B.maxX - B.minX), rz = () => B.minZ + rnd() * (B.maxZ - B.minZ)
      // 1. a resolved position is never inside a collider or outside WORLD
      let bad = []
      for (let i = 0; i < 20000; i++) {
        const p = res(rx(), rz(), R)
        const c = inside(p.x, p.z)
        if (c || p.x < -40 - EPS || p.x > 40 + EPS || p.z < W.minZ - EPS || p.z > W.maxZ + EPS) bad.push({ at: [+p.x.toFixed(2), +p.z.toFixed(2)], c: c && [c.x, c.z, c.r], depth: c && +(c.r + R - Math.hypot(p.x - c.x, p.z - c.z)).toFixed(2) })
      }
      add('info: random points resolved inside a collider (mostly sealed building interiors, unreachable)', bad, true)
      // 2. idempotent: resolving twice moves nothing further
      bad = []
      for (let i = 0; i < 5000; i++) { const a = res(rx(), rz(), R), b = res(a.x, a.z, R); if (Math.hypot(a.x - b.x, a.z - b.z) > 0.02) bad.push({ at: [+a.x.toFixed(2), +a.z.toFixed(2)] }) }
      add('info: resolveMovement not idempotent (squeezed creases)', bad, true)
      // 3. random walks (a walker moving ~0.1 m per step): never inside a collider, never jumps across one
      bad = []
      for (let w = 0; w < 400; w++) {
        let p = res(rx(), rz(), R), a = rnd() * Math.PI * 2
        if (inside(p.x, p.z)) continue // started in a sealed interior, not a place anyone walks
        for (let i = 0; i < 300; i++) {
          if (rnd() < 0.05) a = rnd() * Math.PI * 2
          const n = res(p.x + Math.cos(a) * 0.1, p.z + Math.sin(a) * 0.1, R)
          const jump = Math.hypot(n.x - p.x, n.z - p.z)
          if (jump > 0.45) { bad.push({ at: [+p.x.toFixed(2), +p.z.toFixed(2)], jump: +jump.toFixed(2) }); break }
          const hit = inside(n.x, n.z)
          if (hit) { bad.push({ at: [+n.x.toFixed(2), +n.z.toFixed(2)], why: 'inside', collider: [hit.x, hit.z, hit.r], id: hit.id.slice(0, 12) }); break }
          p = n
        }
      }
      add('random walks never end inside a collider or jump (tunnel through a wall)', bad)
      // 4. no collider sits in the river, outside the world, or duplicates another exactly
      bad = []
      const seen = new Set()
      for (const c of cs) {
        const k = `${c.x.toFixed(2)},${c.z.toFixed(2)},${c.r.toFixed(2)}`
        if (c.z - c.r < W.minZ - 0.5 || c.x < -41 || c.x > 41 || c.z > W.maxZ + 1) bad.push({ id: c.id, at: [c.x, c.z], why: 'outside world' })
        if (seen.has(k)) bad.push({ id: c.id, at: [c.x, c.z], why: 'duplicate' })
        seen.add(k)
      }
      add('colliders: none outside the world, no exact duplicates', bad)
      // 4b. every activity stand spot (benches: the exit spot) has >= 0.4 m edge clearance from all colliders, and its
      // target differs from the stand spot (NPCs face atan2(target - stand), so equal points face a random way)
      bad = []
      for (const a of window.__hako.activities) {
        if (!owns(a.x, a.z)) continue
        const near = cs.reduce((m, c) => { const e = Math.hypot(c.x - a.x, c.z - a.z) - c.r; return !m || e < m.e ? { e, c } : m }, null)
        if (near && near.e < 0.4) bad.push({ id: a.id, at: [+a.x.toFixed(2), +a.z.toFixed(2)], clearance: +near.e.toFixed(2), collider: [+near.c.x.toFixed(2), +near.c.z.toFixed(2), near.c.r] })
        if (Math.hypot(a.tx - a.x, a.tz - a.z) < 0.05) bad.push({ id: a.id, at: [+a.x.toFixed(2), +a.z.toFixed(2)], why: 'target equals stand spot' })
      }
      add('activities: stand spots >= 0.4 m clear of colliders, target != stand spot', bad)
      // 5. free ground no NPC can ever reach: open areas of the section cut off from its largest one (window.__audit's flood fill)
      const pockets = areas.filter((a) => a !== main && a.m2 >= 0.5).sort((a, b) => b.m2 - a.m2).map(({ at, m2 }) => ({ at, m2 }))
      out.reachable = { freeM2: Math.round(areas.reduce((t, a) => t + a.m2, 0)), reachedM2: Math.round(main?.m2 ?? 0), pockets: pockets.slice(0, 15) }
      // a sealed pocket of 3 m2 or more is a place no NPC could ever get to: usually a prop that walls something in
      add('no free pocket of 3 m2+ is sealed off from the open ground', pockets.filter((p) => p.m2 >= 3))
      return out
    })
    R.invariants = inv
    if (inv.reachable) console.error(`reachable ${inv.reachable.reachedM2} of ${inv.reachable.freeM2} m2 of free ground; pockets: ${JSON.stringify(inv.reachable.pockets.slice(0, 8))}`)
    report.logic = report.logic ?? []
    report.logicSummary = report.logicSummary ?? { total: 0, failed: 0 }
    for (const r of inv.results) {
      console.error(`${r.info ? 'INFO' : r.ok ? 'PASS' : 'FAIL'} ${sec} invariant: ${r.name}${r.info ? ` (${r.count})` : r.ok ? '' : ` (${r.count}) e.g. ${JSON.stringify(r.detail.slice(0, 3))}`}`)
      report.logicSummary.total += 1
      if (!r.ok) { report.logicSummary.failed += 1; report.logic.push({ name: `${sec} invariant: ${r.name}`, ok: false, detail: `${r.count} counterexample(s)` }) }
    }
  }

  if (args.invariants) tick(`${sec} invariants`)
  if (args.zfight) {
    // Z-fighting audit: flat, near-horizontal surfaces whose tops sit within 8 mm of each other and overlap in XZ flicker
    // against each other (ground decals, snow slabs, path layers). Reported with both owners' positions.
    await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
    const zf = await page.evaluate(() => {
      const scene = window.__hako.debug.scene
      scene.updateMatrixWorld(true)
      const flats = []
      const label = (o) => { const c = []; let n = o; while (n && c.length < 3) { c.push(`${n.position.x.toFixed(1)},${n.position.z.toFixed(1)}`); n = n.parent } return c.join(' < ') }
      const take = (o, mat) => {
        const bb = o.geometry.boundingBox.clone().applyMatrix4(mat)
        const h = bb.max.y - bb.min.y
        const m = Array.isArray(o.material) ? o.material[0] : o.material
        if (!m || m.transparent || m.visible === false || m.depthWrite === false || m.depthTest === false) return
        if (h > 0.2 || bb.max.y > 0.6) return // only low flat things near the ground
        const ex = bb.max.x - bb.min.x, ez = bb.max.z - bb.min.z
        if (ex < 0.05 || ez < 0.05 || ex > 90) return
        flats.push({ top: bb.max.y, bot: bb.min.y, x0: bb.min.x, x1: bb.max.x, z0: bb.min.z, z1: bb.max.z, who: label(o), mat: m.uuid })
      }
      scene.traverse((o) => {
        // skip anything not drawn: hidden itself or under a hidden group (the follow ring, cut-away walls)
        if (!o.isMesh || !o.geometry) return
        for (let n = o; n; n = n.parent) if (!n.visible) return
        o.geometry.computeBoundingBox()
        if (o.isInstancedMesh) { const M = o.matrixWorld.constructor, t = new M(), m = new M(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, t); m.multiplyMatrices(o.matrixWorld, t); take(o, m) } }
        else take(o, o.matrixWorld)
      })
      const buckets = new Map()
      flats.forEach((f, i) => { const k = Math.round(f.top / 0.008); for (const kk of [k - 1, k, k + 1]) { if (!buckets.has(kk)) buckets.set(kk, []); if (kk === k) buckets.get(kk).push(i) } })
      const hits = new Map()
      for (const [k, idx] of buckets) {
        const cand = [...idx, ...(buckets.get(k + 1) ?? [])]
        for (let a = 0; a < idx.length; a++) for (const bi of cand) {
          const A = flats[idx[a]], B = flats[bi]
          if (A === B || idx[a] >= bi && cand !== idx && false) continue
          if (A.who === B.who && A.top === B.top) continue
          const dy = Math.abs(A.top - B.top)
          if (dy > 0.008 || (A.top === B.top && A.who === B.who)) continue
          const ox = Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0), oz = Math.min(A.z1, B.z1) - Math.max(A.z0, B.z0)
          if (ox < 0.2 || oz < 0.2) continue
          // same-material neighbours merge visually, only different surfaces flicker
          if (A.mat === B.mat) continue
          const key = [A.who, B.who].sort().join(' | ') + Math.round(A.top * 1000)
          if (!hits.has(key)) hits.set(key, { a: A.who, b: B.who, topA: +A.top.toFixed(3), topB: +B.top.toFixed(3), at: [+((Math.max(A.x0, B.x0) + Math.min(A.x1, B.x1)) / 2).toFixed(1), +((Math.max(A.z0, B.z0) + Math.min(A.z1, B.z1)) / 2).toFixed(1)], area: +(ox * oz).toFixed(2) })
        }
      }
      return { flats: flats.length, hits: [...hits.values()].sort((a, b) => b.area - a.area) }
    })
    R.zfight = zf
    console.error(`${sec} zfight: ${zf.flats} flat surfaces, ${zf.hits.length} coplanar overlaps`)
    for (const h of zf.hits.slice(0, 25)) console.error(`  ${h.area >= 1 ? 'ZFIGHT' : 'warn zfight'} at (${h.at}) tops ${h.topA}/${h.topB} area ${h.area} ${h.a} | ${h.b}`)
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
    const geo = await page.evaluate(() => {
      const { debug, resolveMovement } = window.__hako
      const scene = debug.scene
      scene.updateMatrixWorld(true)
      const V = scene.position.constructor
      const rc = new debug.Raycaster()
      rc.far = 60
      const down = new V(0, -1, 0)
      const meshes = []
      scene.traverse((o) => {
        // skip anything not drawn: hidden itself or under a hidden group (the follow ring, cut-away walls)
        if (!o.isMesh || !o.geometry) return
        // and people, the cat and the porter's cart, which move about
        for (let n = o; n; n = n.parent) if (!n.visible || n.name === 'character' || n.name === 'animated') return
        const m = Array.isArray(o.material) ? o.material[0] : o.material
        if (!m || m.transparent || m.visible === false || m.depthWrite === false) return
        o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere?.()
        meshes.push(o)
      })
      const isWater = (o) => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && (m.isShaderMaterial || /water|river/i.test(o.name || '')) }
      // XZ grid of meshes by world bounding box (instanced: the box over all instances), so a vertical ray only tests the
      // few meshes whose footprint covers it instead of all of them. A downward ray can only hit a mesh whose box holds
      // (x, z), so this returns exactly what testing every mesh would.
      const G = 4, grid = new Map()
      const Box = meshes[0].geometry.boundingBox.constructor
      for (const o of meshes) {
        let bb
        if (o.isInstancedMesh) { o.computeBoundingBox(); bb = o.boundingBox.clone().applyMatrix4(o.matrixWorld) }
        else bb = new Box().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
        if (!Number.isFinite(bb.min.x) || !Number.isFinite(bb.max.x)) continue
        for (let i = Math.floor((bb.min.x - 0.01) / G); i <= Math.floor((bb.max.x + 0.01) / G); i++)
          for (let j = Math.floor((bb.min.z - 0.01) / G); j <= Math.floor((bb.max.z + 0.01) / G); j++) {
            const k = i * 100003 + j
            const cell = grid.get(k)
            if (cell) cell.push(o); else grid.set(k, [o])
          }
      }
      const origin = new V()
      // top surface under (x, z) starting from yFrom, ignoring `skip`. Returns {y, water} or null.
      const under = (x, z, yFrom, skip) => {
        const cell = grid.get(Math.floor(x / G) * 100003 + Math.floor(z / G))
        if (!cell) return null
        rc.set(origin.set(x, yFrom, z), down)
        const hits = rc.intersectObjects(skip ? cell.filter((m) => m !== skip) : cell, false)
        const h = hits.find((i) => i.point.y <= yFrom + 1e-6)
        return h ? { y: h.point.y, water: isWater(h.object), obj: h.object } : null
      }
      const label = (o) => { const c = []; let n = o; while (n && c.length < 4) { c.push(`${n.position.x.toFixed(1)},${n.position.z.toFixed(1)}`); n = n.parent } return c.join(' < ') }
      const free = (x, z) => { const r = resolveMovement(x, z, 0.4); return Math.hypot(r.x - x, r.z - z) < 0.01 }
      // 1) walkable cells: void / water / steps
      const voids = [], heights = new Map()
      const B = window.__audit.bounds
      for (let x = Math.ceil(B.minX) + 1; x <= B.maxX - 1; x += 1) for (let z = Math.ceil(B.minZ) + 1; z <= B.maxZ - 1; z += 1) {
        if (!free(x, z)) continue
        const h = under(x, z, 3)
        if (!h) voids.push({ x, z, why: 'nothing below' })
        else if (h.water) voids.push({ x, z, why: 'water below' })
        else heights.set(x + ',' + z, h.y)
      }
      const steps = []
      for (const [k, y] of heights) {
        const [x, z] = k.split(',').map(Number)
        for (const [dx, dz] of [[1, 0], [0, 1]]) {
          const y2 = heights.get(x + dx + ',' + (z + dz))
          if (y2 !== undefined && Math.abs(y2 - y) > 0.06 && Math.abs(y2 - y) < 0.2) steps.push({ x: x + dx / 2, z: z + dz / 2, dy: +(y2 - y).toFixed(3) })
        }
      }
      // 2) floating / unsupported solids (chunky, near-ground; instances sampled at their own centre)
      const floats = new Map(), unsupported = new Map()
      const M = scene.matrixWorld.constructor
      const visit = (o, mat) => {
        const bb = o.geometry.boundingBox.clone().applyMatrix4(mat)
        const h = bb.max.y - bb.min.y, ex = bb.max.x - bb.min.x, ez = bb.max.z - bb.min.z
        if (h < 0.15 || bb.min.y < -0.5 || bb.min.y > 2.5 || ex > 30 || ez > 30 || ex < 0.15 || ez < 0.15) return
        const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2
        const pts = [[cx, cz], [bb.min.x + ex * 0.2, bb.min.z + ez * 0.2], [bb.max.x - ex * 0.2, bb.min.z + ez * 0.2], [bb.min.x + ex * 0.2, bb.max.z - ez * 0.2], [bb.max.x - ex * 0.2, bb.max.z - ez * 0.2]]
        let gap = null, missing = 0
        for (const [x, z] of pts) {
          const u = under(x, z, bb.min.y + 0.06, o)
          if (!u) { missing++; continue }
          const d = bb.min.y - u.y
          if (d > 0.005 && d < 0.06) gap = Math.max(gap ?? 0, d)
        }
        const key = label(o) + '|' + (bb.min.y).toFixed(2)
        // (a base below y 0, or below the berm of the east margin, is set into the ground: what lies under it there is only the plinth)
        const top = gap === null ? null : under(cx, cz, bb.max.y, o)
        if (top && ['PlaneGeometry', 'CircleGeometry'].includes(top.obj.geometry.type) && top.y > bb.min.y + 0.02) return
        if (gap !== null && gap >= 0.02 && missing === 0 && bb.min.y >= 0) floats.set(key, { at: [+cx.toFixed(1), +cz.toFixed(1)], y: +bb.min.y.toFixed(3), gap: +gap.toFixed(3), where: label(o) })
        else if (missing >= 2 && bb.min.y > 0.01 && bb.min.y < 0.3 && Math.min(ex, ez) >= 0.4 && ex * ez >= 1.2 && cz > -12 && Math.abs(cx) < 70) unsupported.set(key, { at: [+cx.toFixed(1), +cz.toFixed(1)], missing, size: [+ex.toFixed(1), +ez.toFixed(1)], where: label(o) })
      }
      const inCharacter = (o) => { for (let n = o; n; n = n.parent) if (n.name === 'character' || n.name === 'animated') return true; return false }
      for (const o of meshes) {
        if (isWater(o)) continue
        if (inCharacter(o)) continue // walking feet and flickering flames lift off the ground by design
        if (o.isInstancedMesh) { const t = new M(), m = new M(); for (let i = 0; i < Math.min(o.count, 400); i++) { o.getMatrixAt(i, t); m.multiplyMatrices(o.matrixWorld, t); visit(o, m) } }
        else visit(o, o.matrixWorld)
      }
      return { cells: heights.size, voids, steps: steps.slice(0, 60), floats: [...floats.values()].sort((a, b) => b.gap - a.gap), unsupported: [...unsupported.values()] }
    })
    R.geometry = geo
    console.error(`${sec} geometry: ${geo.cells} walkable cells, ${geo.voids.length} void, ${geo.steps.length} steps, ${geo.floats.length} floating, ${geo.unsupported.length} unsupported`)
    for (const v of geo.voids.slice(0, 20)) console.error(`  VOID walkable (${v.x}, ${v.z}) ${v.why}`)
    for (const s of geo.steps.slice(0, 15)) console.error(`  STEP at (${s.x}, ${s.z}) dy ${s.dy}`)
    for (const f of geo.floats.filter((f) => f.y < 0.3 && f.gap >= 0.05)) console.error(`  GROUND-FLOAT at (${f.at}) y ${f.y} gap ${f.gap} ${f.where}`)
    for (const f of geo.floats.slice(0, 30)) console.error(`  FLOAT at (${f.at}) y ${f.y} gap ${f.gap} ${f.where}`)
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
    const col = await page.evaluate(() => {
      const { debug, resolveMovement } = window.__hako
      const scene = debug.scene
      scene.updateMatrixWorld(true)
      const free = (x, z) => { const r = resolveMovement(x, z, 0.4); return Math.hypot(r.x - x, r.z - z) < 0.01 }
      const V = scene.position.constructor
      const rails = [], solids = new Map(), B = window.__audit.bounds
      const label = (o) => { const c = []; let n = o; while (n && c.length < 4) { c.push(`${n.position.x.toFixed(1)},${n.position.z.toFixed(1)}`); n = n.parent } return c.join(' < ') }
      const visit = (o, mat) => {
        const bb = o.geometry.boundingBox
        const ext = bb.max.clone().sub(bb.min)
        const w = bb.clone().applyMatrix4(mat)
        const wy0 = w.min.y, wy1 = w.max.y
        // rail: long thin bar at shin..chest height. Check its centre line along the longest local axis.
        const axis = ext.x >= ext.y && ext.x >= ext.z ? 'x' : ext.y >= ext.z ? 'y' : 'z'
        const len = ext[axis] * Math.hypot(...[0, 1, 2].map((i) => mat.elements[(axis === 'x' ? 0 : axis === 'y' ? 4 : 8) + i]))
        const others = ['x', 'y', 'z'].filter((a) => a !== axis)
        if (axis !== 'y' && len >= 0.9 && others.every((a) => ext[a] <= 0.4) && wy0 > 0.1 && wy1 < 1.3 && wy1 - wy0 >= 0.04 && wy1 - wy0 <= 0.5) {
          const c = bb.getCenter(new V()), a = c.clone(), b = c.clone()
          a[axis] = bb.min[axis]; b[axis] = bb.max[axis]
          a.applyMatrix4(mat); b.applyMatrix4(mat)
          rails.push({ a, b, len, where: label(o) })
        }
        // solid: stands on the ground, shin..head high
        if (wy0 <= 0.3 && wy1 >= 0.45 && wy1 <= 2.2 && wy1 - wy0 >= 0.3 && w.max.x - w.min.x <= 12 && w.max.z - w.min.z <= 12) {
          for (let x = Math.ceil(w.min.x / 0.2) * 0.2; x <= w.max.x; x += 0.2) for (let z = Math.ceil(w.min.z / 0.2) * 0.2; z <= w.max.z; z += 0.2) {
            const k = x.toFixed(1) + ',' + z.toFixed(1)
            if (!solids.has(k)) solids.set(k, { x, z, where: label(o) })
          }
        }
      }
      scene.traverse((o) => {
        // skip anything not drawn: hidden itself or under a hidden group (the follow ring, cut-away walls)
        if (!o.isMesh || !o.geometry) return
        for (let n = o; n; n = n.parent) if (!n.visible || n.name === 'character' || n.name === 'animated') return
        const m = Array.isArray(o.material) ? o.material[0] : o.material
        if (m && (m.transparent || m.visible === false || m.depthWrite === false)) return
        o.geometry.computeBoundingBox()
        if (o.isInstancedMesh) {
          const M = o.matrixWorld.constructor, t = new M(), m = new M()
          for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, t); m.multiplyMatrices(o.matrixWorld, t); visit(o, m) }
          return
        }
        visit(o, o.matrixWorld)
      })
      // rails: sample the centre line every 0.15 m; any free sample is a gap a walker can cross through
      // deliberately walkable railings (name, x, z, radius)
      const ALLOW = [['koi pond bridge', 22.5, 5, 2.2], ['shrine bell frame (reviewed, minor)', 35.4, -5.8, 1.2]]
      const leaks = []
      for (const r of rails) {
        const n = Math.max(2, Math.ceil(r.len / 0.15)); let open = 0, first = null
        for (let i = 0; i <= n; i++) {
          const x = r.a.x + ((r.b.x - r.a.x) * i) / n, z = r.a.z + ((r.b.z - r.a.z) * i) / n
          if (x < B.minX + 0.1 || x > B.maxX - 0.1 || z > B.maxZ - 0.1 || z < B.minZ - 0.9) continue
          if (free(x, z)) { open++; first ??= [+x.toFixed(1), +z.toFixed(1)] }
        }
        const mx = (r.a.x + r.b.x) / 2, mz = (r.a.z + r.b.z) / 2
        if (ALLOW.some(([, ax, az, ar]) => Math.hypot(mx - ax, mz - az) < ar)) continue
        if (open / (n + 1) > 0.25) leaks.push({ at: first, open: +(open / (n + 1)).toFixed(2), len: +r.len.toFixed(1), where: r.where })
      }
      const open = []
      for (const c of solids.values()) if (c.z > B.minZ && c.x > B.minX + 0.5 && c.x < B.maxX - 0.5 && c.z < B.maxZ - 0.5 && free(c.x, c.z)) open.push(c)
      const clusters = []
      for (const c of open) { let f = clusters.find((k) => Math.hypot(k.x - c.x, k.z - c.z) < 1.6); if (!f) clusters.push(f = { x: +c.x.toFixed(1), z: +c.z.toFixed(1), cells: 0, where: c.where }); f.cells++ }
      clusters.sort((a, b) => b.cells - a.cells)
      return { rails: rails.length, solidCells: solids.size, leaks, openSolids: clusters.slice(0, 25) }
    })
    R.collision = col
    console.error(`${sec} collision: ${col.rails} rails, ${col.solidCells} solid cells, ${col.leaks.length} rail leaks, ${col.openSolids.length} walkable solid clusters`)
    for (const l of col.leaks) console.error(`  LEAK rail near (${l.at}) len ${l.len} open ${l.open} ${l.where}`)
    for (const c of col.openSolids.slice(0, 10)) console.error(`  warn walkable solid ~(${c.x}, ${c.z}) ${c.cells} cells ${c.where}`)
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
  if (args.logic) {
    const logicStart = (report.logic ??= []).length
    const key = (k) => page.keyboard.press(k)
    const cam = () => page.evaluate(() => window.__hako.camera())
    const st = () => page.evaluate(() => { const s = window.__hako.store.getState(); return { photo: s.photo, muted: s.muted, watching: s.watching } })
    // snap the camera (applied on the next frame) and let it settle
    const look = async (x, z, zoom, yaw, n = 2) => { await page.evaluate(([a, b, c, d]) => window.__hako.look(a, b, c, d), [x, z, zoom, yaw]); await waitFrames(n) }
    // poll a condition once per rendered frame, up to n frames; returns the last value
    const until = async (fn, n) => { let v = await fn(); for (let i = 0; i < n && !v?.ok; i++) { await waitFrames(1); v = await fn() } return v }
    const realErrors = () => report.console.filter((c) => c.type !== 'warning' && !/ERR_CONNECTION_REFUSED/.test(c.text))
    let ran = 0
    const test = async (name, fn) => {
      if (only && !only.test(name) && !name.startsWith('console:')) return
      if (!name.startsWith('console:')) ran += 1
      current = `logic:${name}`
      const errs0 = realErrors().length
      let ok = true, detail = ''
      try { detail = (await fn()) ?? '' } catch (e) { ok = false; detail = String(e.message ?? e).slice(0, 400) }
      const newErrs = realErrors().length - errs0
      if (newErrs) { ok = false; detail += ` [${newErrs} console error(s)]` }
      report.logic.push({ name, ok, detail })
      console.error(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`)
    }
    const expect = (c, msg) => { if (!c) throw new Error(msg) }

    // ---- pure data / nav checks (no rendering needed) ----
    await test('movement: WORLD bounds clamp (NPCs walk through resolveMovement)', () => page.evaluate(() => {
      const { resolveMovement } = window.__hako
      for (const [x, z] of [[-99, 0], [99, 0], [0, -99], [0, 99]]) {
        const o = resolveMovement(x, z, 0.4)
        if (Math.abs(o.x) > 40.01 || o.z < -86.01 || o.z > window.__hako.world.maxZ + 0.01) return Promise.reject(new Error(`(${x},${z}) -> (${o.x},${o.z})`))
      }
      return 'ok'
    }))
    await test('npcs: spots/waypoints (every schedule) clear of colliders and reachable, in every section', async () => {
      const { npcBad, npcRoutes } = report.checks
      expect(npcRoutes > 0, 'no NPC route was checked')
      expect(!npcBad.length, npcBad.slice(0, 8).join('; '))
      return `${npcRoutes} routes ok`
    })
    await test('activities: every stand spot reachable by NPC nav, in every section', async () => {
      const { unreachable, inRiver, activities } = report.checks
      expect(!unreachable.length && !inRiver.length, `unreachable: ${unreachable.join(', ')} in river: ${inRiver.join(', ')}`)
      return `${activities} activities ok`
    })
    await test('activities: every hobby kind an NPC has exists in ACTIVITIES', () => page.evaluate(() => {
      const { npcs, activities } = window.__hako
      const kinds = new Set(activities.map((a) => a.kind))
      const bad = npcs.flatMap((n) => (n.hobbies ?? []).filter((k) => !kinds.has(k)).map((k) => `${n.id}:${k}`))
      return bad.length ? Promise.reject(new Error(bad.join(', '))) : 'ok'
    }))

    // ---- camera ----
    // screen-up on the ground for a camera yaw (CameraRig: base up (-S, -S) rotated by yaw)
    const screenUp = (yaw) => { const S = Math.SQRT1_2, c = Math.cos(yaw), s = Math.sin(yaw); return [-S * c - S * s, S * s - S * c] }
    const screenRight = (yaw) => { const S = Math.SQRT1_2, c = Math.cos(yaw), s = Math.sin(yaw); return [S * c - S * s, -S * s - S * c] }
    const panTest = (k, yaw, dirOf) => async () => {
      await look(0, 10, 38, yaw, 3)
      const a = await cam()
      expect(Math.abs(a.yaw - yaw) < 0.01, `look() did not set yaw ${yaw} (got ${a.yaw.toFixed(3)})`)
      await page.keyboard.down(k); await waitFrames(5); await page.keyboard.up(k); await waitFrames(1)
      const b = await cam()
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz)
      const [ex, ez] = dirOf(yaw)
      expect(d > 0.5, `focus barely moved (${d.toFixed(2)} m)`)
      const cos = (dx * ex + dz * ez) / d
      expect(cos > 0.97, `moved (${dx.toFixed(2)}, ${dz.toFixed(2)}), expected along (${ex.toFixed(2)}, ${ez.toFixed(2)}) (cos ${cos.toFixed(3)})`)
      return `moved ${d.toFixed(1)} m`
    }
    await test('camera: W pans the focus screen-up at yaw 0', panTest('KeyW', 0, screenUp))
    await test('camera: W pans the focus screen-up at yaw 90 deg', panTest('KeyW', Math.PI / 2, screenUp))
    await test('camera: ArrowRight pans screen-right at yaw 135 deg', panTest('ArrowRight', Math.PI * 0.75, screenRight))
    await test('camera: focus stays clamped inside LAYOUT.diorama', async () => {
      const d = await page.evaluate(() => window.__hako.layout.diorama)
      await look(500, -500, 38, 0, 3)
      let c = await cam()
      expect(Math.abs(c.x - d.maxX) < 0.01 && Math.abs(c.z - d.minZ) < 0.01, `look(500,-500) -> (${c.x}, ${c.z})`)
      await look(d.minX + 1, d.maxZ - 1, 38, 0, 2)
      // screen-down-left at yaw 0 is world (-x, +z)... hold A and S together to push past the corner
      await page.keyboard.down('KeyA'); await page.keyboard.down('KeyS'); await waitFrames(5); await page.keyboard.up('KeyA'); await page.keyboard.up('KeyS'); await waitFrames(1)
      c = await cam()
      expect(c.x >= d.minX - 0.01 && c.x <= d.maxX + 0.01 && c.z >= d.minZ - 0.01 && c.z <= d.maxZ + 0.01, `panned out of the case to (${c.x.toFixed(2)}, ${c.z.toFixed(2)})`)
      return `clamped at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`
    })
    await test('camera: zooming far out frames the whole display case', async () => {
      const d = await page.evaluate(() => window.__hako.layout.diorama)
      // as far out as this window goes: a small one needs a smaller zoom to fit the case
      await look(30, 30, await page.evaluate(async () => (await import('/src/world/core/rabbit.ts')).overviewFit.zoom), 0, 3)
      const c = await cam()
      const cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2
      expect(Math.hypot(c.x - cx, c.z - cz) < 0.5, `focus (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) not on the case centre (${cx}, ${cz}) at zoom ${c.zoom.toFixed(1)}`)
    })
    // Home goes back to the framing of the layer you are on: the whole case on the hub, the district inside one
    const homeTest = (target) => async () => {
      await page.evaluate(() => window.__hako.look(20, 20, 80, 1.0, 1.2)); await waitFrames(2)
      const p0 = (await cam()).pitch
      await key('Home')
      const at = await target()
      const c = await until(async () => { const c = await cam(); return { ...c, ok: Math.hypot(c.x - at.x, c.z - at.z) < 0.05 && Math.abs(c.zoom - at.zoom) < 1 && Math.abs(c.yaw) < 0.03 && Math.abs(c.pitch - p0) > 0.3 } }, 40)
      expect(c.ok, `after Home: focus (${c.x.toFixed(2)}, ${c.z.toFixed(2)}) zoom ${c.zoom.toFixed(1)} yaw ${c.yaw.toFixed(3)} pitch ${c.pitch.toFixed(3)} (was ${p0.toFixed(3)}), expected (${at.x}, ${at.z}) zoom ${at.zoom}`)
    }
    await test('camera: Home on the overview hub frames the whole case', homeTest(() => page.evaluate(async () => { const m = await import('/src/world/core/rabbit.ts'); return { x: m.OVERVIEW_CENTER_X, z: m.OVERVIEW_CENTER_Z, zoom: m.overviewFit.zoom } })))
    // the glass case itself moves too: a drag shows at the opening zoom, and zooming out brings the whole case back
    await test('hub: dragging moves the case, zooming out centres it again', async () => {
      const size = page.viewportSize()
      await page.setViewportSize({ width: 1440, height: 900 }) // so that the drag starts clear of the HUD
      await waitFrames(6)
      try {
        const hub = await page.evaluate(async () => { const m = await import('/src/world/core/rabbit.ts'); return { x: m.OVERVIEW_CENTER_X, z: m.OVERVIEW_CENTER_Z, zoom: m.overviewFit.zoom } })
        const off = (c) => Math.hypot(c.x - hub.x, c.z - hub.z)
        const { width, height } = page.viewportSize()
        for (const zoom of [hub.zoom, hub.zoom * 1.6]) {
          await look(hub.x, hub.z, zoom, 0, 3)
          await page.mouse.move(width / 2, height / 2)
          await page.mouse.down()
          for (let i = 1; i <= 6; i++) await page.mouse.move(width / 2 + i * 10, height / 2)
          await waitFrames(2)
          const c = await cam()
          await page.mouse.up()
          // 60 px of ground, whatever the zoom
          expect(Math.abs(off(c) - 60 / zoom) < 60 / zoom * 0.2, `a 60 px drag at zoom ${zoom.toFixed(1)} moved ${off(c).toFixed(1)} m, expected ${(60 / zoom).toFixed(1)}`)
        }
        for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
        const c = await until(async () => { const c = await cam(); return { ...c, ok: off(c) < 0.5 } }, 40)
        expect(c.ok, `after zooming out the focus is ${off(c).toFixed(1)} m off the centre`)
      } finally {
        await page.mouse.up()
        await page.mouse.move(2, 2)
        await page.setViewportSize(size)
        await waitFrames(3)
      }
    })
    // the near half of the case lies behind the camera's plane: every tile must still answer the mouse, on its near and far edge
    await test('hub: every district tile answers the mouse, from two sides', async () => {
      const bad = []
      const size = page.viewportSize()
      await page.setViewportSize({ width: 1440, height: 900 }) // the whole case, clear of the HUD
      await waitFrames(6) // the fit follows the new size a few frames later
      const hover = () => page.evaluate(async () => (await import('/src/world/core/rabbit.ts')).useRabbit.getState().hover)
      // world points of the tiles -> page pixels
      const project = (list) => page.evaluate((list) => {
        const { sections, debug } = window.__hako
        const r = document.querySelector('canvas').getBoundingClientRect()
        return list.map(({ id, dx, y, dz }) => {
          const t = sections.find((s) => s.id === id).tile
          const v = debug.cam.position.clone().set(t.x + dx, y, t.z + dz).project(debug.cam)
          return { id, x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }
        })
      }, list)
      const corners = await page.evaluate(() => window.__hako.sections.flatMap((s) => [-0.46, 0.46].map((k) => ({ id: s.id, dx: s.tile.w * k, y: 0.4, dz: s.tile.d * k }))))
      try {
        for (const yaw of [Math.PI, 0]) {
          await page.evaluate(async (y) => {
            const { overviewFit } = await import('/src/world/core/rabbit.ts')
            const d = window.__hako.layout.diorama
            window.__hako.look((d.minX + d.maxX) / 2, (d.minZ + d.maxZ) / 2, overviewFit.zoom, y)
          }, yaw)
          // project only once the camera has stopped, or the points belong to a view that is gone
          for (let last = '', n = 0; n < 20; n++) {
            await waitFrames(3)
            const now = JSON.stringify(await project(corners.slice(0, 2)))
            if (now === last) break
            last = now
          }
          // the Rathaus tower too: a landmark, high above its board
          for (const p of await project([...corners, { id: 'vienna', dx: 0, y: 9, dz: -8 }])) {
            await page.mouse.move(p.x, p.y)
            const got = await hover()
            if (got !== p.id) bad.push(`${p.id} -> ${got || 'nothing'} at (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) yaw ${yaw.toFixed(1)}`)
          }
        }
        // and a real click on the near side opens it
        const [v] = await project([{ id: 'vienna', dx: 14, y: 0.4, dz: 17 }])
        await page.mouse.click(v.x, v.y)
        const next = await page.evaluate(() => window.__hako.rabbit.next.section)
        if (next !== 'vienna') bad.push(`click on vienna -> ${next || 'nothing'}`)
      } finally {
        await page.mouse.move(2, 2)
        await page.setViewportSize(size)
        await waitFrames(3)
      }
      expect(!bad.length, bad.join('; '))
    })
    await goSection('london')
    await test('camera: Home inside a section resets to its framing', homeTest(() => page.evaluate(() => { const d = window.__hako.sections.find((d) => d.id === 'london'); return { x: d.cx, z: d.cz, zoom: d.defaultZoom } })))

    // ---- wheel and touchpad ----
    // the browser sends one kind of event for all of them; `burst` plays one swipe, `wheelDeltaY` set apart as Chrome does
    const burst = async (events) => {
      await page.waitForTimeout(250) // a new swipe
      await page.evaluate((events) => {
        const el = document.querySelector('canvas')
        const r = el.getBoundingClientRect()
        for (const { old, ...init } of events) {
          const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, ...init })
          Object.defineProperty(e, 'wheelDeltaY', { value: old ?? -3 * (init.deltaY ?? 0) })
          Object.defineProperty(e, 'wheelDeltaX', { value: old ?? -3 * (init.deltaX ?? 0) })
          el.dispatchEvent(e)
        }
      }, events)
      await waitFrames(12)
    }
    const swipe = (n, init) => Array.from({ length: n }, () => init)
    const scrollMode = (m) => page.evaluate(async (m) => (await import('/src/world/core/settings.ts')).useSettings.getState().setScrollMode(m), m)
    const wheelTest = (name, events, ok, mode = 'auto') => test(`wheel: ${name}`, async () => {
      const mid = await page.evaluate(() => { const d = window.__hako.sections.find((d) => d.id === 'london'); return [d.cx, d.cz] })
      await look(...mid, 38, 0, 3)
      const a = await cam()
      await scrollMode(mode)
      try { await burst(events) } finally { await scrollMode('auto') }
      const b = await cam()
      const d = { moved: Math.hypot(b.x - a.x, b.z - a.z), zoom: b.zoom / a.zoom, yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch }
      const at = JSON.stringify(d, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v)
      expect(ok(d), at)
      return at
    })
    const still = (d) => Math.abs(d.yaw) < 0.01 && Math.abs(d.pitch) < 0.01
    const onlyZoom = (d) => d.moved < 0.3 && still(d)
    const onlyPan = (d) => d.moved > 1 && Math.abs(d.zoom - 1) < 0.01 && still(d)
    await wheelTest('a mouse notch zooms in (Windows, Linux)', swipe(3, { deltaY: -100, old: 120 }), (d) => d.zoom > 1.3 && onlyZoom(d))
    await wheelTest('a mouse notch zooms on a scaled display', swipe(3, { deltaY: 33.33, old: -120 }), (d) => d.zoom < 0.95 && onlyZoom(d))
    await wheelTest('a mouse notch zooms in line mode (Firefox)', swipe(3, { deltaY: 3, deltaMode: 1 }), (d) => d.zoom < 0.9 && onlyZoom(d))
    await wheelTest('a slow mouse notch zooms on macOS', swipe(12, { deltaY: 4.000244140625, old: -12 }), (d) => d.zoom < 0.97 && onlyZoom(d))
    await wheelTest('a two-finger touchpad scroll pans', swipe(10, { deltaX: 6, deltaY: 9 }), onlyPan)
    await wheelTest('a straight touchpad scroll pans, fast part included', [2, 8, 30, 90, 140, 80, 20].map((deltaY) => ({ deltaY })), onlyPan)
    await wheelTest('a touchpad pinch zooms, and strongly enough', swipe(20, { deltaY: -4, ctrlKey: true }), (d) => d.zoom > 1.8 && onlyZoom(d))
    await wheelTest('Shift + touchpad scroll orbits and tilts', swipe(10, { deltaX: -8, deltaY: -8, shiftKey: true }), (d) => d.yaw > 0.2 && d.pitch > 0.1 && d.moved < 0.3)
    await wheelTest('Shift + mouse wheel only orbits', swipe(3, { deltaY: 100, old: -120, shiftKey: true }), (d) => Math.abs(d.yaw) > 0.5 && Math.abs(d.pitch) < 0.01 && d.moved < 0.3 && Math.abs(d.zoom - 1) < 0.01)
    await wheelTest('the Zoom setting zooms on a touchpad', swipe(10, { deltaX: 1, deltaY: 20 }), (d) => d.zoom < 0.8 && onlyZoom(d), 'zoom')
    await wheelTest('the Move setting pans with a mouse wheel', swipe(3, { deltaY: 100, old: -120 }), onlyPan, 'pan')
    await test('wheel: a Safari pinch and twist zooms and orbits', async () => {
      await look(-20, 12, 38, 0, 3)
      const a = await cam()
      await page.evaluate(() => {
        const el = document.querySelector('canvas')
        const fire = (type, scale, rotation) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale, rotation, clientX: innerWidth / 2, clientY: innerHeight / 2 }))
        fire('gesturestart', 1, 0)
        for (let i = 1; i <= 10; i++) fire('gesturechange', 1 + i * 0.05, i * 5)
        fire('gestureend', 1.5, 50)
      })
      await waitFrames(3)
      const b = await cam()
      expect(Math.abs(b.zoom / a.zoom - 1.5) < 0.02 && b.yaw < a.yaw - 0.2, `zoom x${(b.zoom / a.zoom).toFixed(2)}, yaw ${(b.yaw - a.yaw).toFixed(2)}`)
    })
    await test('keys: E orbits, F and V tilt, 0 resets', async () => {
      await look(-20, 12, 60, 0, 3)
      const hold = async (k) => { const a = await cam(); await page.keyboard.down(k); await waitFrames(5); await page.keyboard.up(k); await waitFrames(5); const b = await cam(); return { yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch } }
      const e = await hold('KeyE'), f = await hold('KeyF'), v = await hold('KeyV')
      expect(e.yaw > 0.1 && f.pitch > 0.1 && v.pitch < -0.1, JSON.stringify({ e, f, v }))
      await key('0')
      const r = await until(async () => { const c = await cam(); return { ...c, ok: Math.abs(c.yaw) < 0.03 } }, 40)
      expect(r.ok, `yaw ${r.yaw} after 0`)
    })

    // ---- watching a person ----
    // pick the wanderer nearest the middle of the district: the camera stops at its edge, so someone outside is never reached
    const subject = await page.evaluate(() => {
      const { npcs, npcPoses, sections, rabbit, sim } = window.__hako
      const d = sections.find((s) => s.id === rabbit.section)
      const far = (n) => { const p = npcPoses.get(n.id); return Math.hypot(p.x - (d.minX + d.maxX) / 2, p.z - (d.minZ + d.maxZ) / 2) }
      // not someone in a scene with others: the camera then frames the group, not the person
      const free = npcs.filter((n) => npcPoses.get(n.id) && !sim.agents.get(n.id)?.gone && !((sim.agents.get(n.id)?.script?.cast.length ?? 0) > 1))
      const wander = free.filter((n) => n.route.kind === 'wander')
      const n = (wander.length ? wander : free).sort((a, b) => far(a) - far(b))[0]
      return n && { id: n.id, name: n.name }
    })
    await test('watch: selectNpc follows the person (focus converges on their pose)', async () => {
      expect(subject, 'no NPC has a pose')
      const pose0 = await page.evaluate((id) => window.__hako.npcPoses.get(id), subject.id)
      await look(pose0.x > 0 ? -30 : 30, 30, 60, 0, 2)
      await page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
      const r = await until(() => page.evaluate((id) => {
        const { npcPoses, camera } = window.__hako
        const p = npcPoses.get(id), c = camera()
        const d = Math.hypot(p.x - c.x, p.z - c.z)
        return { ok: d < 0.8 && c.watching === id, d, watching: c.watching }
      }, subject.id), 60)
      expect(r.ok, `focus ${r.d.toFixed(2)} m from ${subject.id}, watching ${r.watching}`)
      return `${subject.id} within ${r.d.toFixed(2)} m`
    })
    await test('watch: HUD caption shows the watched person and their lines', async () => {
      // in a live conversation the caption shows whoever is speaking, with that line (sim agent `convo`)
      const name = await page.waitForSelector('.hud-caption .hud-name', { timeout: 20000 }).then((e) => e.textContent())
      const convo = await page.evaluate((id) => window.__hako.sim.agents.get(id)?.convo ?? null, subject.id)
      if (convo) return `in conversation: ${convo.speaker}`
      expect(name === subject.name, `caption speaker "${name}" != "${subject.name}"`)
      await page.waitForFunction(() => (document.querySelector('.hud-caption .hud-text')?.textContent ?? '').length > 3, null, { timeout: 30000 })
      const want = await page.evaluate((id) => { const n = window.__hako.npcs.find((n) => n.id === id); return [...n.lines, ...Object.values(n.phaseLines ?? {}).flat(), ...(n.repeat ?? []).flat()] }, subject.id)
      const shown = await page.$eval('.hud-caption .hud-text', (e) => e.textContent)
      expect(want.includes(shown), `caption text is not one of ${subject.id}'s lines: "${shown.slice(0, 60)}"`)
    })
    await test('watch: Escape in the settings panel closes it but keeps following', async () => {
      await page.click('.hud-settings-toggle')
      await page.focus('.hud-settings input[type=range]')
      await key('Escape'); await page.waitForTimeout(300)
      expect(!(await page.$('.hud-settings')), 'Escape did not close settings')
      expect((await st()).watching === subject.id, 'Escape in the settings panel also stopped following')
    })
    await test('watch: Escape releases the follow and hides the caption', async () => {
      await page.evaluate(() => document.activeElement?.blur?.())
      await key('Escape')
      expect((await st()).watching === null, 'still watching after Escape')
      await page.waitForFunction(() => !document.querySelector('.hud-caption'), null, { timeout: 10000 }).catch(() => {})
      expect(!(await page.$('.hud-caption')), 'caption still shown')
    })
    await test('watch: a nudge of the touchpad keeps following, a scroll lets go, its momentum cannot undo a pick', async () => {
      const pick = () => page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
      await pick()
      await burst(swipe(3, { deltaX: 1, deltaY: 2 }))
      expect((await st()).watching === subject.id, 'a nudge stopped following')
      await burst(swipe(10, { deltaX: 6, deltaY: 9 }))
      expect((await st()).watching === null, 'still watching after a scroll')
      await page.waitForTimeout(250)
      const kept = await page.evaluate((id) => {
        const el = document.querySelector('canvas')
        const scroll = () => { for (let i = 0; i < 10; i++) el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: 6, deltaY: 9 })) }
        scroll()
        window.__hako.selectNpc(id)
        scroll()
        return window.__hako.store.getState().watching === id
      }, subject.id)
      expect(kept, 'the momentum of a scroll dropped the person picked during it')
      await key('Escape')
    })
    await test('watch: a pan key releases the follow', async () => {
      await page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
      await key('KeyD')
      expect((await st()).watching === null, 'still watching after panning')
    })
    // someone in another district: theirs opens, and the camera arrives with them still followed
    const followed = (id, section) => until(() => page.evaluate(([id, section]) => {
      const { rabbit, sim, camera } = window.__hako
      const a = sim.agents.get(id), c = camera()
      const d = Math.hypot(a.x - c.x, a.z - c.z)
      return { ok: rabbit.phase === 'steady' && rabbit.section === section && c.watching === id && d < 3, at: `${rabbit.section || 'hub'}/${rabbit.phase}, watching ${c.watching}, ${d.toFixed(1)} m away, zoom ${c.zoom.toFixed(0)}` }
    }, [id, section]), 80)
    const someoneIn = (section) => page.evaluate((section) => [...window.__hako.sim.agents.values()].find((a) => !a.gone && !a.moving && (a.script?.cast.length ?? 0) < 2 && window.__hako.sectionAt(a.x, a.z) === section)?.id, section)
    await test('watch: following someone in another district opens it', async () => {
      const id = await someoneIn('tokyo')
      await page.evaluate((id) => window.__hako.selectNpc(id), id)
      const r = await followed(id, 'tokyo')
      expect(r.ok, `${id}: ${r.at}`)
      return `${id}: ${r.at}`
    })
    await test('watch: following someone indoors goes into their room, and out again with them', async () => {
      const spots = await page.evaluate(() => { const L = window.__hako.layout; return { room: [L.pub.x, L.pub.z], street: [-20, 12] } })
      const id = await someoneIn('london')
      // hold them in place: their own errands would walk them off
      const hold = (at) => page.evaluate(([id, at]) => { clearInterval(window.__hold); if (!at) return; const f = () => { const a = window.__hako.sim.agents.get(id); a.x = at[0]; a.z = at[1] }; f(); window.__hold = setInterval(f, 5) }, [id, at])
      const layer = (room) => until(() => page.evaluate(([id, room]) => { const { rabbit, camera } = window.__hako; return { ok: rabbit.phase === 'steady' && rabbit.section === 'london' && rabbit.id === room && camera().watching === id, at: `${rabbit.section}/${rabbit.id}/${rabbit.phase}, watching ${camera().watching}` } }, [id, room]), 80)
      try {
        await hold(spots.room)
        await page.evaluate((id) => window.__hako.selectNpc(id), id)
        const inside = await layer('pub')
        expect(inside.ok, `${id} in the pub: ${inside.at}`)
        await hold(spots.street)
        const out = await layer('')
        expect(out.ok, `${id} back outside: ${out.at}`)
      } finally { await hold(null) }
      return id
    })
    await test('watch: a postcard opens the layer that shows it', async () => {
      await goHub()
      const arrived = (section, id, x, z) => until(() => page.evaluate(([section, id, x, z]) => {
        const { rabbit, camera } = window.__hako, c = camera(), d = x === undefined ? 0 : Math.hypot(c.x - x, c.z - z)
        return { ok: rabbit.phase === 'steady' && rabbit.section === section && rabbit.id === id && d < 1, at: `${rabbit.section || 'hub'}/${rabbit.id}/${rabbit.phase}, ${d.toFixed(1)} m off` }
      }, [section, id, x, z]), 80)
      const L = await page.evaluate(() => { const { shrine, pond, marketHall } = window.__hako.layout; return { shrine: [(shrine.x + pond.x) / 2, (shrine.z + pond.z) / 2], hall: [marketHall.x, marketHall.z] } })
      // the desktop tray stays open after a pick, the compact sheet closes itself
      const domClick = (sel, text = '') => page.evaluate(([sel, text]) => [...document.querySelectorAll(sel)].find((b) => b.textContent.includes(text)).click(), [sel, text])
      const card = async (label) => { await domClick('.hud-postcard-toggle'); await page.waitForSelector('.hud-postcard-btn'); await domClick('.hud-postcard-btn', label); await waitFrames(2); if (await page.$('.hud-postcard-btn')) await domClick('.hud-postcard-toggle') }
      const out = []
      const step = async (what, go, ...want) => { await go(); const r = await arrived(...want); expect(r.ok, `${what}: ${r.at}`); out.push(what) }
      await step('shrine from the overview', () => card('Shrine'), 'tokyo', '', ...L.shrine)
      await step('pub from Tokyo', () => key('Digit5'), 'london', 'pub')
      await step('market hall from the pub', () => key('Digit6'), 'hall', '', ...L.hall)
      await step('whole case', () => key('Digit1'), '', '')
      return out.join(', ')
    })
    await test('watch: a resident picked in the guide on the overview opens their district', async () => {
      await goHub()
      const id = await someoneIn('prague')
      await page.click('.hud-pamphlet-toggle')
      await page.getByRole('button', { name: /^residents$/i }).click()
      const name = await page.evaluate((id) => window.__hako.npcs.find((n) => n.id === id).name, id)
      await page.locator('.hud-dir-item', { has: page.getByText(name, { exact: true }) }).first().click()
      const r = await followed(id, 'prague')
      expect(r.ok, `${id}: ${r.at}`)
      await key('Escape')
      return `${id}: ${r.at}`
    })
    await page.evaluate(() => window.__hako.selectNpc(null))
    await goSection('london')
    await test('npcs: wanderers actually walk', async () => {
      const snap = () => page.evaluate(() => Object.fromEntries([...window.__hako.npcPoses].map(([id, p]) => [id, [p.x, p.z]])))
      const a = await snap()
      await waitFrames(8)
      const b = await snap()
      const moved = Object.keys(b).filter((id) => a[id] && Math.hypot(b[id][0] - a[id][0], b[id][1] - a[id][1]) > 0.05)
      expect(moved.length >= 3, `only ${moved.length} NPC(s) moved over 8 frames`)
      return `${moved.length} moved`
    })

    // ---- cut-away buildings ----
    // Opaque, effectively visible meshes reaching wall height (top above 2.3 m, so curbs and furniture do not count) inside
    // a building's footprint, split by whether they sit on the camera's side of the building (from camYaw) or the far side.
    const tallParts = ({ x, z, hw, hd, rotY, minY = 2.3 }) => page.evaluate(({ x, z, hw, hd, rotY, minY }) => {
      const scene = window.__hako.debug.scene
      scene.updateMatrixWorld(true)
      const yaw = window.__hako.store.getState().camYaw
      // horizontal direction from the focus toward the camera (CameraRig: (c + s, c - s))
      const cdx = (Math.cos(yaw) + Math.sin(yaw)) / Math.SQRT2, cdz = (Math.cos(yaw) - Math.sin(yaw)) / Math.SQRT2
      const shown = (o) => { for (let n = o; n; n = n.parent) { if (!n.visible || n.name === 'character') return false } return true }
      const cr = Math.cos(rotY), sr = Math.sin(rotY)
      let near = 0, far = 0
      const ex = []
      scene.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !shown(o)) return
        const m = Array.isArray(o.material) ? o.material[0] : o.material
        if (!m || m.transparent || m.visible === false) return
        o.geometry.computeBoundingBox()
        const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
        if (bb.max.y < minY || bb.max.y - bb.min.y > 30) return
        const dx = (bb.min.x + bb.max.x) / 2 - x, dz = (bb.min.z + bb.max.z) / 2 - z
        // world offset -> building-local (inverse of a rotY rotation)
        const lx = dx * cr - dz * sr, lz = dx * sr + dz * cr
        if (Math.abs(lx) > hw + 0.3 || Math.abs(lz) > hd + 0.3) return
        if (dx * cdx + dz * cdz > 0.6 * Math.min(hw, hd)) { near++; if (ex.length < 3) ex.push(`(${(x + dx).toFixed(1)},${(z + dz).toFixed(1)}) y ${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)}`) } else far++
      })
      return { near, far, ex }
    }, { x, z, hw, hd, rotY, minY })
    const buildings = await page.evaluate(() => {
      const L = window.__hako.layout
      return [
        { id: 'pub', x: L.pub.x, z: L.pub.z, hw: 4, hd: 3, rotY: L.pub.rotY },
        { id: 'konbini', x: L.konbini.x, z: L.konbini.z, hw: 4, hd: 3, rotY: L.konbini.rotY },
        { id: 'xmas-cottage', x: L.christmasHouse.x, z: L.christmasHouse.z, hw: L.christmasHouse.width / 2, hd: L.christmasHouse.depth / 2, rotY: 0 },
        { id: 'warming-hut', x: L.warmingHut.x, z: L.warmingHut.z, hw: 2.4, hd: 2.0, rotY: L.warmingHut.rotY },
        { id: 'flagship-izakaya', x: L.flagshipIzakaya.x, z: L.flagshipIzakaya.z, hw: 3.8, hd: 2.2, rotY: L.flagshipIzakaya.rotY },
        { id: 'tea-pavilion', x: L.teaPavilion.x, z: L.teaPavilion.z, hw: 2.5, hd: 2.5, rotY: L.teaPavilion.rotY },
        { id: 'double-decker', x: L.doubleDecker.x, z: L.doubleDecker.z, hw: 4.5, hd: 1.25, rotY: L.doubleDecker.rotY, minY: 3.25 },
      ]
    })
    // From outside every building is a closed box at any zoom; inside, only that room is drawn and its camera-side walls are cut away.
    const roomId = { 'xmas-cottage': 'christmasHouse', 'warming-hut': 'warmingHut', 'flagship-izakaya': 'flagshipIzakaya', 'tea-pavilion': 'teaPavilion', 'double-decker': 'doubleDecker' }
    const shownRoot = (id) => page.evaluate((id) => {
      let g = null
      window.__hako.debug.scene.traverse((o) => { if (!g && o.userData.interiorId === id) g = o })
      for (let n = g; n; n = n.parent) if (!n.visible) return false
      return g !== null
    }, id)
    for (const b of buildings) {
      const id = roomId[b.id] ?? b.id
      for (const yaw of b.id === 'pub' ? [0, Math.PI] : [0]) {
        const tag = yaw ? ` (orbited ${Math.round((yaw * 180) / Math.PI)} deg)` : ''
        await test(`rabbit: ${b.id} stays closed from outside, however close${tag}`, async () => {
          await goSection(await page.evaluate(([x, z]) => window.__hako.sectionAt(x, z), [b.x, b.z]))
          await look(b.x, b.z, 110, yaw, 2)
          await waitFrames(6)
          const t = await tallParts(b)
          expect(t.near >= 3, `only ${t.near} tall part(s) on the camera side: the walls dropped without going inside`)
          return `camera side ${t.near}, far side ${t.far}`
        })
        await test(`rabbit: ${b.id} opens once you go inside${tag}`, async () => {
          await page.evaluate((id) => window.__hako.enter(id), id)
          expect(await waitUntilRoom(id), 'never reached the room')
          await look(b.x, b.z, 100, yaw, 2)
          const r = await until(async () => { const t = await tallParts(b); return { ...t, ok: t.near <= 2 } }, 30)
          expect(r.ok, `${r.near} tall part(s) still standing on the camera side, e.g. ${r.ex.join('; ')}`)
          expect(r.far >= 3, `the far walls dropped too (${r.far} tall parts left)`)
          return `camera side ${r.near}, far side ${r.far}`
        })
        await test(`rabbit: ${b.id} hides the rest of the world while inside, and shows it again outside${tag}`, async () => {
          const other = { pub: 'doubleDecker', konbini: 'teaPavilion', flagshipIzakaya: 'konbini', teaPavilion: 'konbini' }[id] ?? 'pub' // a neighbour in the same section
          expect(!(await shownRoot(other)), `${other} is still drawn while inside ${id}`)
          const bodies = await page.evaluate(() => [...window.__hako.sim.agents.values()].filter((a) => !a.gone).length)
          expect(bodies > 0, 'no people to check')
          await page.evaluate(() => window.__hako.leave())
          expect(await waitUntilRoom(''), 'never came back out')
          expect(await shownRoot(other), `${other} stayed hidden after stepping out`)
          expect(await shownRoot(id), `${id} stayed hidden after stepping out`)
          const f = await page.evaluate(() => window.__hako.camera())
          expect(Math.hypot(f.x - b.x, f.z - b.z) < 8, `the camera is not by the building after stepping out (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`)
        })
      }
    }
    await test('rabbit: Esc and the I key climb back out, I goes in near a building', async () => {
      await goSection('london')
      await look(-27, -4.2, 50, 0, 2)
      await key('KeyI')
      expect(await waitUntilRoom('pub'), 'I did not go into the pub')
      await key('Escape')
      expect(await waitUntilRoom(''), 'Esc did not step back out')
    })
    await test('rabbit: inside, the camera stays on the room table and cannot zoom out to the void', async () => {
      await page.evaluate(() => window.__hako.enter('pub')); await waitUntilRoom('pub')
      await look(-27, -4.2, 6, 0, 2)
      await waitFrames(4)
      let c = await cam()
      expect(c.zoom >= 30, `zoomed out to ${c.zoom.toFixed(1)} inside a room`)
      await look(0, 10, 50, 0, 3) // a scripted look far away is pulled back onto the table
      c = await cam()
      expect(Math.hypot(c.x + 27, c.z + 4.2) <= 9.5, `the focus wandered ${Math.hypot(c.x + 27, c.z + 4.2).toFixed(1)} m from the room`)
      await page.evaluate(() => window.__hako.leave()); await waitUntilRoom('')
    })

    // ---- keys ----
    await goHub()
    await test('controls: photo mode P toggles and Escape leaves', async () => {
      await look(0, 10, 38, 0, 1)
      await key('KeyP'); expect((await st()).photo, 'P did not enter photo')
      expect(await page.$eval('.hud', (e) => e.classList.contains('is-photo')), 'HUD not hidden in photo mode')
      await key('Escape'); expect(!(await st()).photo, 'Escape did not leave photo')
    })
    await test('controls: M mutes and unmutes', async () => {
      const a = (await st()).muted
      await key('KeyM'); expect((await st()).muted !== a, 'M did nothing')
      await key('KeyM'); expect((await st()).muted === a, 'M did not restore')
    })
    await test('controls: H toggles the title card', async () => {
      const collapsed = () => page.$eval('.hud-title', (e) => e.classList.contains('is-collapsed'))
      const a = await collapsed()
      await key('KeyH'); await page.waitForTimeout(200); expect((await collapsed()) !== a, 'H did nothing')
      await key('KeyH'); await page.waitForTimeout(200); expect((await collapsed()) === a, 'H did not restore')
    })
    await test('controls: WASD still pans while the volume slider has focus', async () => {
      await look(0, 10, 38, 0, 2)
      await page.click('.hud-settings-toggle')
      await page.focus('.hud-settings input[type=range]')
      const a = await cam()
      await page.keyboard.down('KeyW'); await waitFrames(4); await page.keyboard.up('KeyW'); await waitFrames(1)
      const b = await cam()
      await key('Escape')
      expect(Math.hypot(b.x - a.x, b.z - a.z) > 0.5, 'W ignored while the slider had focus')
    })
    await test('console: no errors during the whole run', async () => {
      const errs = realErrors()
      expect(!errs.length, `${errs.length} error(s): ${errs.slice(0, 3).map((e) => `[${e.at}] ${e.text}`).join(' | ')}`)
    })
    if (!ran) throw new Error(`--tests ${args.tests} matches no test`)
    // the audits above only push their failures; add this suite's tests (passes and failures) to the same summary
    const mine = report.logic.slice(logicStart)
    report.logicSummary ??= { total: 0, failed: 0 }
    report.logicSummary.total += mine.length
    report.logicSummary.failed += mine.filter((t) => !t.ok).length
  }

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
      if (!pos) { console.error('unknown stop', name); continue }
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
  console.log(JSON.stringify({ out: outDir, checks: report.checks, console: report.console.slice(0, 30), stops: Object.keys(report.stops).length }, null, 1))
  if (report.logicSummary?.failed) process.exitCode = 1
} finally {
  await browser?.close()
  dev.stop()
}
