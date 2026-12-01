import { useCollider } from '../core/useCollider'

/** Renders nothing; registers a static circle collider at world (x, z). */
export function Collider({ x, z, r }: { x: number; z: number; r: number }) {
  useCollider(x, z, r)
  return null
}
