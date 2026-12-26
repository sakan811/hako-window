// Runs in the page (page.evaluate): only window.__hako, window.__audit and its own body are in reach, never node or another module here.

/** Flat surfaces whose tops sit within 8 mm of each other and overlap: they flicker. */
export const zfight = () => {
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
}
