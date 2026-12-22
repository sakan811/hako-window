#!/usr/bin/env node
// Dump the world as data a model can read without rendering or reading source: node .claude/skills/playtest/world.mjs [--out FILE] [--cell 2] [--full]
// Writes JSON (default /tmp/hako-world.json) and prints a short summary. Sections:
//   bounds      WORLD clamp + LAYOUT.diorama; regions (named rects)
//   layout      LAYOUT, verbatim (where everything is meant to sit)
//   colliders   id, x, z, r      activities  id, kind, spot (x, z) and target (tx, tz)
//   npcs        id, role, live x/z, state, hobbies, route kinds
//   heightmap   top y of everything drawn, per cell (cell m, rows = z from zMin, cols = x from xMin; 0 = nothing; * = cut-away / shadow-less pieces not separated)
//   scene       mesh / instanced / triangle / geometry / material counts
// Needs the dev server (started if absent). No screenshots; rendering is paused while it reads.
import { writeFileSync } from 'node:fs'
import { boot, ensureDev, openPage, parseArgs, pauseRendering, timer } from './harness.mjs'

const args = parseArgs()
const cell = Number(args.cell ?? 2)
const out = args.out ?? '/tmp/hako-world.json'
const url = 'http://localhost:5173/?batch=off' // every prop as its own mesh, see scenery/StaticBatch.tsx
const tick = timer()
const dev = await ensureDev(url, {})
let browser
try {
  const opened = await openPage({ width: 640, height: 400 })
  browser = opened.browser
  const page = opened.page
  await boot(page, url, 6)
  await page.waitForFunction(() => window.__hako.debug.scene, null, { timeout: 120000 })
  await pauseRendering(page, true)
  const world = await page.evaluate(([cell]) => {
    const H = window.__hako, st = H.store.getState(), r2 = (v) => Math.round(v * 100) / 100
    const D = H.layout.diorama
    const x0 = D.minX, x1 = D.maxX, z0 = D.minZ, z1 = D.maxZ
    const cols = Math.ceil((x1 - x0) / cell), rows = Math.ceil((z1 - z0) / cell)
    const hm = Array.from({ length: rows }, () => new Array(cols).fill(0))
    const put = (x, z, y) => { const c = Math.floor((x - x0) / cell), r = Math.floor((z - z0) / cell); if (r >= 0 && r < rows && c >= 0 && c < cols && y > hm[r][c]) hm[r][c] = y }
    const scene = H.debug.scene; scene.updateMatrixWorld(true)
    const V = scene.position.constructor, v = new V()
    let meshes = 0, inst = 0, tris = 0; const geoms = new Set(), mats = new Set()
    scene.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry) return
      meshes++; geoms.add(o.geometry.uuid); mats.add(o.material?.uuid)
      const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3
      if (!g.boundingBox) g.computeBoundingBox()
      const b = g.boundingBox; if (!b || !Number.isFinite(b.min.x)) return
      const n = o.isInstancedMesh ? o.count : 1; if (o.isInstancedMesh) inst++
      const m = new o.matrixWorld.constructor()
      for (let i = 0; i < Math.min(n, 4000); i++) {
        if (o.isInstancedMesh) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld) } else m.copy(o.matrixWorld)
        let top = -1e9, xs = [1e9, -1e9], zs = [1e9, -1e9]
        for (let k = 0; k < 8; k++) {
          v.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(m)
          top = Math.max(top, v.y); xs = [Math.min(xs[0], v.x), Math.max(xs[1], v.x)]; zs = [Math.min(zs[0], v.z), Math.max(zs[1], v.z)]
        }
        if (top < 0.02 || xs[1] - xs[0] > 80 || zs[1] - zs[0] > 80) continue // flat ground slabs, sky domes
        for (let x = xs[0]; x <= xs[1] + cell / 2; x += cell / 2) for (let z = zs[0]; z <= zs[1] + cell / 2; z += cell / 2) put(x, z, top)
      }
    })
    const agents = [...H.sim.agents.values()]
    return {
      bounds: { world: H.world, diorama: D },
      layout: H.layout,
      colliders: Object.values(st.colliders).map((c) => [c.id, r2(c.x), r2(c.z), r2(c.r)]),
      activities: H.activities.map((a) => ({ id: a.id, kind: a.kind, x: r2(a.x), z: r2(a.z), tx: r2(a.tx), tz: r2(a.tz) })),
      npcs: H.npcs.map((n) => {
        const a = agents.find((q) => q.id === n.id)
        return { id: n.id, name: n.name, x: a ? r2(a.x) : null, z: a ? r2(a.z) : null, gone: !!a?.gone, hobbies: n.hobbies ?? [], routes: [n.route, ...(n.schedule ?? []).map((s) => s.route)].map((r) => r.kind) }
      }),
      heightmap: { cell, xMin: x0, zMin: z0, cols, rows, y: hm.map((row) => row.map((y) => Math.round(y * 10) / 10)) },
      scene: { meshes, instancedMeshes: inst, triangles: Math.round(tris), geometries: geoms.size, materials: mats.size },
    }
  }, [cell])
  writeFileSync(out, JSON.stringify(world))
  const nz = world.heightmap.y.flat().filter((y) => y > 0).length
  tick(`wrote ${out}: ${world.colliders.length} colliders, ${world.activities.length} activities, ${world.npcs.length} npcs, heightmap ${world.heightmap.cols}x${world.heightmap.rows} (${nz} filled), ${world.scene.meshes} meshes`)
} finally {
  await browser?.close()
  dev.stop()
}
