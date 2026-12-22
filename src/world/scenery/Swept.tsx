import { useLayoutEffect, useRef, type ReactNode } from 'react'
import * as THREE from 'three'

/**
 * Frees the GPU buffers of everything below it when it unmounts (a section you leave, a room you step out of).
 * Most props build their geometries in `useMemo` and hand them to meshes or `<primitive>`s, which R3F never disposes.
 * Shared geometries (the size caches in props/parts.tsx, people's bodies) are safe to include: three uploads a disposed
 * geometry again the next time it draws it. Materials are cached for the whole app and are left alone.
 */
export function Swept({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  // a layout effect: its cleanup runs before React detaches the children
  useLayoutEffect(() => {
    const root = ref.current
    return () => {
      root?.traverse((o) => {
        if (!(o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line)) return
        o.geometry.dispose()
        if (o instanceof THREE.InstancedMesh) o.dispose()
      })
    }
  }, [])
  return <group ref={ref}>{children}</group>
}
