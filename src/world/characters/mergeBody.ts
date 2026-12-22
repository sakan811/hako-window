import { BufferAttribute, BufferGeometry, Matrix3, Matrix4, Mesh, MeshToonMaterial, Skeleton, SkinnedMesh, Sphere, Vector3 } from 'three'
import type { Bone, Object3D } from 'three'
import { isSharedMaterial, paintedPencil } from '../core/materials'

/** `userData` for a mesh that the animation moves on its own, not only through the group it hangs in. */
export const MOVES = { moves: true }
/** `userData` for a part that stays out of the merged body: it swaps its shape, or comes and goes. */
export const LOOSE = { loose: true }

/** Room for any pose (a raised arm, a fall, a tall hat), in the figure's own space, so culling needs no look at the bones. */
const REACH = new Sphere(new Vector3(0, 0.8, 0), 1.5)
const noRaycast = () => {}

type Part = { mesh: Mesh<BufferGeometry, MeshToonMaterial>; bone: number }

/**
 * Draws a figure as one mesh instead of about thirty: every part keeps its own colour (vertex colours) and follows the
 * group it hangs in (that group is its bone), so the pose code in Character.tsx works on the same groups as before.
 * The parts stay in the tree, hidden. Returns an undo function.
 */
export function mergeBody(root: Object3D): () => void {
  const parts: Part[] = []
  const bones: Object3D[] = []
  const boneOf = new Map<Object3D, number>()
  const visit = (o: Object3D) => {
    if (o.userData.loose) return
    if (o instanceof Mesh && o.material instanceof MeshToonMaterial && isSharedMaterial(o.material) && o.parent) {
      const mover = o.userData.moves ? o : o.parent
      let bone = boneOf.get(mover)
      if (bone === undefined) {
        bone = bones.push(mover) - 1
        boneOf.set(mover, bone)
      }
      parts.push({ mesh: o as Part['mesh'], bone })
    }
    for (const c of o.children) visit(c)
  }
  visit(root)
  if (parts.length === 0) return () => {}

  const body = new SkinnedMesh(paint(parts), paintedPencil())
  body.name = 'body'
  body.castShadow = true
  body.raycast = noRaycast
  body.boundingSphere = REACH
  root.add(body)
  // a bone only needs a world matrix, which any group has; the parts are already in their bone's space, so nothing to undo
  body.bind(new Skeleton(bones as Bone[], bones.map(() => new Matrix4())), new Matrix4())
  // a part that only follows its group needs no matrix of its own any more
  for (const { mesh } of parts) {
    mesh.visible = false
    if (!mesh.userData.moves) mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
  }
  return () => {
    for (const { mesh } of parts) {
      mesh.visible = true
      mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = true
    }
    root.remove(body)
    body.geometry.dispose()
    body.skeleton.dispose()
  }
}

/** One geometry out of the parts, each vertex in its bone's space with its part's colour. */
function paint(parts: readonly Part[]): BufferGeometry {
  let verts = 0
  let indices = 0
  for (const { mesh } of parts) {
    const n = mesh.geometry.getAttribute('position').count
    verts += n
    indices += mesh.geometry.index?.count ?? n
  }
  const position = new Float32Array(verts * 3)
  const normal = new Float32Array(verts * 3)
  const color = new Float32Array(verts * 3)
  const skinIndex = new Uint8Array(verts * 4)
  const skinWeight = new Uint8Array(verts * 4)
  const index = new Uint16Array(indices)
  const v = new Vector3()
  const nm = new Matrix3()
  let base = 0
  let at = 0
  for (const { mesh, bone } of parts) {
    const g = mesh.geometry
    const p = g.getAttribute('position')
    const n = g.getAttribute('normal')
    const own = !mesh.userData.moves
    if (own) {
      mesh.updateMatrix()
      nm.getNormalMatrix(mesh.matrix)
    }
    for (let i = 0; i < p.count; i++) {
      const k = base + i
      v.fromBufferAttribute(p, i)
      if (own) v.applyMatrix4(mesh.matrix)
      v.toArray(position, k * 3)
      v.fromBufferAttribute(n, i)
      if (own) v.applyNormalMatrix(nm)
      v.toArray(normal, k * 3)
      mesh.material.color.toArray(color, k * 3)
      skinIndex[k * 4] = bone
      skinWeight[k * 4] = 255
    }
    const count = g.index?.count ?? p.count
    for (let i = 0; i < count; i++) index[at++] = base + (g.index ? g.index.getX(i) : i)
    base += p.count
  }
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(position, 3))
  out.setAttribute('normal', new BufferAttribute(normal, 3))
  out.setAttribute('color', new BufferAttribute(color, 3))
  out.setAttribute('skinIndex', new BufferAttribute(skinIndex, 4))
  out.setAttribute('skinWeight', new BufferAttribute(skinWeight, 4, true))
  out.setIndex(new BufferAttribute(index, 1))
  out.boundingSphere = REACH
  return out
}
