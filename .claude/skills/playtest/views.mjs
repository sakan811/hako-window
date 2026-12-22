#!/usr/bin/env node
// How the world looks from every angle and how it moves, as numbers (no PNGs): node .claude/skills/playtest/views.mjs [--out FILE] [--yaws 4] [--anim] [--only name,name]
// Writes JSON (default /tmp/hako-views.json) and prints a table. Per view (a vantage point x an orbit angle):
//   luma / dark / hot / edgeLuma   frame brightness stats (64x40 downsample; the HUD adds a ~0.09 `hot` floor)
//   calls, tris                    renderer load of one whole frame
//   npcsOn / npcsHidden            people drawn inside the frustum, and how many of those have no clear line to the camera
//   occluders                      the biggest things hiding people: [world x, z, top y, how many people] (trees, walls, roofs)
//   cutaway                        whether walk-in buildings are open at this zoom / focus
// --anim adds `animation`, sampled at the last district view of the run (`at`): every object that moved between rendered frames (world x/z, travel in m, kind of motion) plus each person's
// movement over the sample (distance, moving flag, yaw change), so a model knows what is alive and where.
import { writeFileSync } from 'node:fs'
import { boot, ensureDev, goTo, openPage, parseArgs, pauseRendering, timer, waitFrames } from './harness.mjs'

const args = parseArgs()
const out = args.out ?? '/tmp/hako-views.json'
const url = 'http://localhost:5173/'
const N = Number(args.yaws ?? 4)
const INSIDE = 90
// [x, z, zoom, district, room]: the overview hub (nobody is drawn there), three districts at the default zoom, and three rooms
const SPOTS = {
  case: [0, 2.5, 8, '', ''], hallway: [0, 10, 38, 'hall', ''], london: [-20, 10, 38, 'london', ''], tokyo: [20, 10, 38, 'tokyo', ''],
  'pub-in': [-27, -4.2, INSIDE, 'london', 'pub'], 'konbini-in': [33, 31.5, INSIDE, 'tokyo', 'konbini'], 'cottage-in': [-32.9, 32.6, INSIDE, 'london', 'christmasHouse'],
}
if (args.only) for (const k of String(args.only).split(',')) if (!SPOTS[k]) throw new Error(`unknown view ${k}; have ${Object.keys(SPOTS)}`)
const spots = args.only ? Object.fromEntries(String(args.only).split(',').map((k) => [k, SPOTS[k]])) : SPOTS
const tick = timer()
const dev = await ensureDev(url, {})
let browser
try {
  const opened = await openPage({ width: 640, height: 400 })
  browser = opened.browser
  const page = opened.page
  await boot(page, url, 10)
  await page.waitForFunction(() => window.__hako.debug.cam && window.__hako.debug.info, null, { timeout: 120000 })
  tick('booted')
  const views = {}
  for (const [name, [x, z, zoom, section, room]] of Object.entries(spots)) {
    await goTo(page, section, room)
    const yaws = name === 'case' ? 8 : N
    for (let i = 0; i < yaws; i++) {
      const yaw = (i * 2 * Math.PI) / yaws, key = `${name}@${Math.round((yaw * 180) / Math.PI)}`
      await page.evaluate(([a, b, c, d]) => window.__hako.look(a, b, c, d), [x, z, zoom, yaw])
      await waitFrames(page, zoom >= 55 ? 5 : 2)
      await page.evaluate(() => { const i = window.__hako.debug.info; i.autoReset = false; i.reset() })
      await waitFrames(page, 1)
      const buf = await page.screenshot({ type: 'jpeg', quality: 40 })
      await pauseRendering(page, true)
      views[key] = await page.evaluate(async (data) => {
        const H = window.__hako, d = H.debug, cam = d.cam, scene = d.scene, info = d.info
        const img = new Image(); img.src = `data:image/jpeg;base64,${data}`; await img.decode()
        const W = 64, Hh = 40, c = document.createElement('canvas'); c.width = W; c.height = Hh
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, Hh)
        const px = g.getImageData(0, 0, W, Hh).data
        let sum = 0, dark = 0, hot = 0, edge = 0, edgeN = 0
        for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
          const k = (y * W + x) * 4, l = (0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]) / 255
          sum += l; if (l < 0.06) dark++; if (l > 0.93) hot++
          if (x < 3 || y < 3 || x >= W - 3 || y >= Hh - 3) { edge += l; edgeN++ }
        }
        const r = (v) => +v.toFixed(3), r1 = (v) => Math.round(v * 10) / 10
        // people in the frustum and whether a ray from the camera to their head hits something solid first
        scene.updateMatrixWorld(true); cam.updateMatrixWorld(true)
        const V = scene.position.constructor, camPos = new V().setFromMatrixPosition(cam.matrixWorld)
        const rc = new d.Raycaster(); const targets = []
        // name the prop, not the merged mesh it is drawn in: scenery/StaticBatch.tsx hides the originals with their matrices frozen
        // a person counts through the click capsule: the parts of a merged body (characters/mergeBody.ts) have no place of their own
        const inBody = (o) => { for (let n = o; n; n = n.parent) if (n.name === 'character') return true; return false }
        // inside a room the rest of the district is hidden by its groups, and a ray ignores that; click boxes draw nothing
        const drawn = (o) => { for (let n = o.parent; n; n = n.parent) if (!n.visible && n.matrixWorldAutoUpdate) return false; return true }
        scene.traverse((o) => { if (o.isMesh && !inBody(o) && o.name !== 'static-batch' && (o.visible || !o.matrixWorldAutoUpdate) && !o.isInstancedMesh && !o.material?.transparent && o.material?.colorWrite !== false && o.material?.visible !== false && o.geometry && drawn(o)) targets.push(o) })
        const people = []
        scene.traverse((o) => { if (o.name === 'character' && o.visible && drawn(o)) people.push(new V().setFromMatrixPosition(o.matrixWorld)) })
        let on = 0, hidden = 0; const occ = new Map()
        for (const p of people) {
          const head = new V(p.x, p.y + 1.1, p.z), s = head.clone().project(cam)
          if (Math.abs(s.x) > 1 || Math.abs(s.y) > 1 || s.z > 1) continue
          on++
          const dir = head.clone().sub(camPos), dist = dir.length(); rc.set(camPos, dir.normalize()); rc.far = dist - 0.6
          const hit = rc.intersectObjects(targets, false)[0]
          if (hit) {
            const o = hit.object; hidden++
            const bb = hit.object.geometry.boundingBox ?? (hit.object.geometry.computeBoundingBox(), hit.object.geometry.boundingBox)
            const top = new V(0, bb.max.y, 0).applyMatrix4(o.matrixWorld).y, w = new V().setFromMatrixPosition(o.matrixWorld)
            const k = `${r1(w.x)},${r1(w.z)},${r1(top)}`; occ.set(k, (occ.get(k) ?? 0) + 1)
          }
        }
        const cut = H.debug.camera
        return {
          luma: r(sum / (W * Hh)), dark: r(dark / (W * Hh)), hot: r(hot / (W * Hh)), edgeLuma: r(edge / edgeN),
          calls: info.render.calls, tris: info.render.triangles,
          npcsOn: on, npcsHidden: hidden,
          occluders: [...occ].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => [...k.split(',').map(Number), n]),
          camera: { x: r1(cut.x), z: r1(cut.z), zoom: r1(cut.zoom), yaw: r(cut.yaw), pitch: r(cut.pitch) },
        }
      }, buf.toString('base64'))
      await pauseRendering(page, false)
      console.error(`${key}`)
    }
  }
  const result = { views }
  if (args.anim) {
    const at = Object.keys(spots).findLast((k) => spots[k][3] && !spots[k][4]) ?? Object.keys(spots).at(-1)
    const [x, z, zoom, section, room] = spots[at]
    await goTo(page, section, room)
    await page.evaluate((a) => window.__hako.look(...a), [x, z, zoom, 0]); await waitFrames(page, 3)
    tick('sampling animation')
    await page.evaluate(() => {
      const H = window.__hako, scene = H.debug.scene, snap = new Map()
      const take = () => { scene.updateMatrixWorld(true); const m = new Map(); scene.traverse((o) => { if (o.isMesh && o.visible) m.set(o, o.matrixWorld.elements.slice(12, 15).concat(o.matrixWorld.elements.slice(0, 3))) }); return m }
      window.__animA = take(); window.__animT = H.debug.clockT
      window.__animP = new Map([...H.npcPoses].map(([id, p]) => [id, { x: p.x, z: p.z, yaw: p.yaw }]))
      void snap
    })
    await waitFrames(page, 10)
    result.animation = { at, ...await page.evaluate(() => {
      const H = window.__hako, scene = H.debug.scene, r2 = (v) => Math.round(v * 100) / 100
      scene.updateMatrixWorld(true)
      const moved = new Map()
      scene.traverse((o) => {
        const a = window.__animA.get(o); if (!a || !o.isMesh) return
        const e = o.matrixWorld.elements, dp = Math.hypot(e[12] - a[0], e[13] - a[1], e[14] - a[2]), dr = Math.hypot(e[0] - a[3], e[1] - a[4], e[2] - a[5])
        if (dp < 0.002 && dr < 0.002) return
        const k = `${r2(e[12])},${r2(e[14])}`
        const m = moved.get(k) ?? { x: r2(e[12]), z: r2(e[14]), y: r2(e[13]), meshes: 0, travel: 0, rotate: 0 }
        m.meshes++; m.travel = Math.max(m.travel, r2(dp)); m.rotate = Math.max(m.rotate, r2(dr)); moved.set(k, m)
      })
      // cluster by 3 m so a swinging sign or spinning wheel is one entry
      const cl = []
      for (const m of moved.values()) { const c = cl.find((q) => Math.hypot(q.x - m.x, q.z - m.z) < 3); if (c) { c.meshes += m.meshes; c.travel = Math.max(c.travel, m.travel); c.rotate = Math.max(c.rotate, m.rotate) } else cl.push({ ...m }) }
      const people = [...H.npcPoses].map(([id, p]) => { const a = window.__animP.get(id); return a ? { id, moved: r2(Math.hypot(p.x - a.x, p.z - a.z)), moving: p.moving, dyaw: r2(p.yaw - a.yaw) } : null }).filter(Boolean)
      return { frames: 10, clockDt: r2(H.debug.clockT - window.__animT), movingObjects: cl.sort((a, b) => b.meshes - a.meshes).slice(0, 60), people: { total: people.length, walking: people.filter((p) => p.moving).length, list: people } }
    }) }
  }
  writeFileSync(out, JSON.stringify(result))
  console.log('view'.padEnd(14) + 'luma  dark  hot   calls tris       on  hid  top occluders [x,z,topY,n]')
  for (const [k, v] of Object.entries(views)) console.log(k.padEnd(14) + [v.luma, v.dark, v.hot, v.calls, v.tris].map((q, i) => String(q).padEnd(i === 4 ? 10 : 6)).join('') + String(v.npcsOn).padEnd(4) + String(v.npcsHidden).padEnd(5) + JSON.stringify(v.occluders.slice(0, 2)))
  if (result.animation) console.log(`animation: ${result.animation.movingObjects.length} moving clusters, ${result.animation.people.walking}/${result.animation.people.total} people walking over ${result.animation.frames} frames (${result.animation.clockDt}s clock)`)
  tick(`wrote ${out}`)
} finally {
  await browser?.close()
  dev.stop()
}
