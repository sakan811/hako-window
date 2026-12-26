import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { BATCH_OFF, batches } from '../core/batches'
import { isSharedMaterial } from '../core/materials'

/** Side (m) of the ground squares a batch is split into, so what is off screen can still be culled. */
const CELL = 26

interface Bucket {
  material: THREE.Material
  cast: boolean
  receive: boolean
  parts: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[]
}

/** A branch that moves, hides or opens on its own keeps its own meshes. */
const isLive = (o: THREE.Object3D) =>
  !o.visible || o.name === 'animated' || o.name === 'character' || !!o.userData.live || !!o.userData.noNormalPass

/** Only plain meshes in a shared pencil() / glow() material: nothing instanced, transparent, mirrored or specially ordered. */
function canMerge(o: THREE.Object3D): o is THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  if (!(o instanceof THREE.Mesh) || o instanceof THREE.InstancedMesh || o instanceof THREE.SkinnedMesh) return false
  if (o.renderOrder !== 0 || Array.isArray(o.material) || !isSharedMaterial(o.material)) return false
  return !!o.geometry.getAttribute('normal') && o.matrixWorld.determinant() > 0
}

/** One indexed position + normal geometry in the batch's space (the shared materials use no textures). */
function merge(parts: Bucket['parts']): THREE.BufferGeometry {
  let verts = 0
  let indices = 0
  for (const { geometry: g } of parts) {
    const n = g.getAttribute('position').count
    verts += n
    indices += g.index ? g.index.count : n
  }
  const position = new Float32Array(verts * 3)
  const normal = new Float32Array(verts * 3)
  const index = verts > 65535 ? new Uint32Array(indices) : new Uint16Array(indices)
  const v = new THREE.Vector3()
  const nm = new THREE.Matrix3()
  let base = 0
  let at = 0
  for (const { geometry: g, matrix } of parts) {
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    nm.getNormalMatrix(matrix)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix).toArray(position, (base + i) * 3)
      v.fromBufferAttribute(n, i).applyNormalMatrix(nm).toArray(normal, (base + i) * 3)
    }
    const count = g.index ? g.index.count : p.count
    for (let i = 0; i < count; i++) index[at++] = base + (g.index ? g.index.getX(i) : i)
    base += p.count
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(position, 3))
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3))
  out.setIndex(new THREE.BufferAttribute(index, 1))
  return out
}

/** Merges what stands still under `root` into `out`, and each rigid group below it on its own; returns an undo function. */
function build(root: THREE.Group, out: THREE.Group, split: boolean): () => void {
  root.updateWorldMatrix(true, true)
  const undos: (() => void)[] = []
  const rigid: THREE.Object3D[] = []
  undos.push(mergeInto(root, out, rigid, split))
  // (a rigid group may hold more of them: a wheel and its cabins)
  for (const group of rigid) {
    const own = new THREE.Group()
    undos.push(mergeInto(group, own, rigid, false))
    if (own.children.length === 0) continue
    group.add(own)
    undos.push(() => group.remove(own))
  }
  batches.version++
  return () => {
    for (const undo of undos) undo()
  }
}

/** One space's worth of merging: rigid groups met on the way are only noted in `rigid`. `split` cuts it into ground squares. */
function mergeInto(root: THREE.Object3D, out: THREE.Group, rigid: THREE.Object3D[], split: boolean): () => void {
  const toLocal = root.matrixWorld.clone().invert()
  const buckets = new Map<string, Bucket>()
  const cells = new Map<string, Bucket['parts']>()
  const originals: THREE.Mesh[] = []
  const visit = (o: THREE.Object3D) => {
    if (isLive(o)) return
    if (o.userData.rigid) {
      rigid.push(o)
      return
    }
    if (canMerge(o)) {
      const matrix = toLocal.clone().multiply(o.matrixWorld)
      const cell = !split ? '' : `${Math.floor(matrix.elements[12]! / CELL)},${Math.floor(matrix.elements[14]! / CELL)}`
      const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${cell}`
      let b = buckets.get(key)
      if (!b) buckets.set(key, (b = { material: o.material, cast: o.castShadow, receive: o.receiveShadow, parts: [] }))
      const part = { geometry: o.geometry, matrix }
      b.parts.push(part)
      const all = cells.get(cell)
      if (all) all.push(part)
      else cells.set(cell, [part])
      originals.push(o)
    }
    for (const c of o.children) visit(c)
  }
  for (const c of root.children) visit(c)
  // a lone part is as cheap as it is
  if (originals.length < 2) return () => {}
  for (const b of buckets.values()) {
    const mesh = new THREE.Mesh(merge(b.parts), b.material)
    mesh.name = 'static-batch'
    mesh.userData.noNormalPass = true
    mesh.castShadow = b.cast
    mesh.receiveShadow = b.receive
    mesh.matrixAutoUpdate = false
    out.add(mesh)
  }
  // the outline pass ignores materials, so it gets one mesh per square (fx/PencilEffects.tsx shows these in that pass only)
  for (const parts of cells.values()) {
    const mesh = new THREE.Mesh(merge(parts), [...buckets.values()][0]!.material)
    mesh.name = 'static-batch'
    mesh.userData.normalPassOnly = true
    mesh.visible = false
    mesh.matrixAutoUpdate = false
    out.add(mesh)
  }
  // the originals stay in the tree (React owns them, and clicks still land on them) but are neither drawn nor updated
  for (const o of originals) {
    o.visible = false
    o.matrixAutoUpdate = false
    o.matrixWorldAutoUpdate = false
  }
  return () => {
    for (const o of originals) {
      o.visible = true
      o.matrixAutoUpdate = true
      o.matrixWorldAutoUpdate = true
    }
    for (const m of out.children) if (m instanceof THREE.Mesh) m.geometry.dispose()
    out.clear()
  }
}

/**
 * Draws the props below it as a few merged meshes, one per material, shadow setting and 26 m square, instead of one per
 * box. Merged once on mount, so only wrap props that never move or change after that. Parts that do (a swaying lantern,
 * a shutter) are marked `userData={LIVE}` or `name="animated"` and left alone, or `userData={RIGID}` (core/batches.ts) when a
 * whole group moves as one: its contents are then merged inside it. Nothing below may unmount later: hide it in a RIGID group.
 */
export function StaticBatch({ children, whole = false }: { children: ReactNode; /** Not cut into squares: for what is always in view as a whole. */ whole?: boolean }) {
  const root = useRef<THREE.Group>(null)
  const out = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    if (BATCH_OFF || !root.current || !out.current) return
    const [from, to] = [root.current, out.current]
    let undo = build(from, to, !whole)
    // dev: an edited prop only shows once it is merged again, after React has applied the edit
    let timer = 0
    const redo = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        undo()
        undo = build(from, to, !whole)
      }, 150)
    }
    import.meta.hot?.on('vite:afterUpdate', redo)
    return () => {
      import.meta.hot?.off('vite:afterUpdate', redo)
      window.clearTimeout(timer)
      undo()
    }
  }, [whole])
  return (
    <>
      <group ref={root}>{children}</group>
      <group ref={out} />
    </>
  )
}
