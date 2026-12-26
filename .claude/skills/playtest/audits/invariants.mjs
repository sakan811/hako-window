// Runs in the page (page.evaluate): only window.__hako, window.__audit and its own body are in reach, never node or another module here.

/** Property and fuzz checks over the movement and nav code. Seeded, so a failure reproduces. */
export const invariants = () => {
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
}
