// Runs in the page (page.evaluate): only window.__hako, window.__audit and its own body are in reach, never node or another module here.

/** window.__audit for the mounted section: its walkable bounds, which points it owns, and a flood fill over the real movement code. */
export const prepareAudit = (id) => {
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
}

/** Activities people cannot reach, or that stand in the river, and colliders on top of each other. */
export const placementChecks = () => {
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
}

/** Colliders, activity spots and NPC routes as data, for report.json. */
export const worldSnapshot = () => {
  const { store, activities, npcs } = window.__hako
  const r2 = (v) => Math.round(v * 100) / 100
  return {
    colliders: Object.values(store.getState().colliders).map((c) => ({ id: c.id, x: r2(c.x), z: r2(c.z), r: r2(c.r) })),
    activities: activities.map((a) => ({ id: a.id, kind: a.kind, x: r2(a.x), z: r2(a.z), tx: r2(a.tx), tz: r2(a.tz) })),
    npcs: npcs.map((n) => ({ id: n.id, hobbies: n.hobbies ?? [], routes: [n.route, ...(n.schedule ?? []).map((s) => s.route)].map((r) => (r.kind === 'idle' ? { kind: 'idle', x: r.x, z: r.z } : { kind: r.kind, points: r.points.map((p) => [p.x, p.z]) })) })),
  }
}

/** Every NPC spot, waypoint and leg in this section: clear of colliders and reachable. */
export const npcRoutes = async () => {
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
}
