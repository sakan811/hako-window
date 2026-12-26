// Runs in the page (page.evaluate): only window.__hako, window.__audit and its own body are in reach, never node or another module here.

/** Ground support and terrain sanity: voids, steps, floating and unsupported solids. */
export const geometry = () => {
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
}
