import { useEffect, useId } from 'react'
import { useWorld } from './store'

/**
 * Register a static circle collider on the ground plane (world coords).
 * Use inside any prop the player should not walk through.
 */
export function useCollider(x: number, z: number, r: number) {
  const id = useId()
  useEffect(() => {
    const { addCollider, removeCollider } = useWorld.getState()
    addCollider({ id, x, z, r })
    return () => removeCollider(id)
  }, [id, x, z, r])
}
