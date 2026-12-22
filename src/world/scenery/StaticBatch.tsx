import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { batches } from '../core/batches'
import { isSharedMaterial } from '../core/materials'

/** Side (m) of the ground squares a batch is split into, so what is off screen can still be culled. */
const CELL = 26

/** `?batch=off` (dev only) draws every prop on its own: the scene audits measure props one by one. */
const OFF = import.meta.env.DEV && new URLSearchParams(window.location.search).get('batch') === 'off'

interface Bucket {
  material: THREE.Material
  cast: boolean
  receive: boolean
  parts: { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 }[]
}

/** A branch that moves, hides or opens on its own keeps its own meshes. */
const isLive = (o: THREE.Object3D) =>
  !o.visible || o.name === 'animated' || o.name === 'character' || !!o.userData.live || !!o.userData.noNormalPass || o.userData.interiorId !== undefined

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

/** Merges what stands still under `root` into `out`; returns an undo function. */
function build(root: THREE.Group, out: THREE.Group): () => void {
  root.updateWorldMatrix(true, true)
  const toLocal = root.matrixWorld.clone().invert()
  const buckets = new Map<string, Bucket>()
  const cells = new Map<string, Bucket['parts']>()
  const originals: THREE.Mesh[] = []
  const visit = (o: THREE.Object3D) => {
    if (isLive(o)) return
    if (canMerge(o)) {
      const matrix = toLocal.clone().multiply(o.matrixWorld)
      const cell = `${Math.floor(matrix.elements[12]! / CELL)},${Math.floor(matrix.elements[14]! / CELL)}`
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
  batches.version++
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
 * a shutter) go in a group with `userData={{ live: true }}` or `name="animated"`; enterable buildings leave themselves out.
 */
export function StaticBatch({ children }: { children: ReactNode }) {
  const root = useRef<THREE.Group>(null)
  const out = useRef<THREE.Group>(null)
  useLayoutEffect(() => {
    if (OFF || !root.current || !out.current) return
    const [from, to] = [root.current, out.current]
    let undo = build(from, to)
    // dev: an edited prop only shows once it is merged again, after React has applied the edit
    let timer = 0
    const redo = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => {
        undo()
        undo = build(from, to)
      }, 150)
    }
    import.meta.hot?.on('vite:afterUpdate', redo)
    return () => {
      import.meta.hot?.off('vite:afterUpdate', redo)
      window.clearTimeout(timer)
      undo()
    }
  }, [])
  return (
    <>
      <group ref={root}>{children}</group>
      <group ref={out} />
    </>
  )
}
