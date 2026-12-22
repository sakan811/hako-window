import { useEffect, useId } from 'react'
import { useWorld } from './store'

/**
 * Register a static circle collider on the ground plane (world coords).
 * Use inside any prop people should not walk through.
 */
export function useCollider(x: number, z: number, r: number, owner?: string) {
  const id = useId()
  useEffect(() => {
    const { addCollider, removeCollider } = useWorld.getState()
    addCollider({ id, x, z, r, owner })
    return () => removeCollider(id)
  }, [id, x, z, r, owner])
}
