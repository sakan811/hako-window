// Runs in the page (page.evaluate): only window.__hako, window.__audit and its own body are in reach, never node or another module here.

/** Can an NPC (radius 0.4) stand where the scene has something solid? Rail leaks and walkable solids. */
export const collision = () => {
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
}
