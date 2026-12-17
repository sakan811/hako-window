import { useFrame } from '@react-three/fiber'
import type { InstancedMesh } from 'three'
import { tierShare } from './quality'

/**
 * Scales the draw count of static instanced meshes with the adaptive quality tier (tier 2 draws all of them).
 * Build the instances with `spreadOrder` so the shown prefix stays evenly spread. No allocation per frame.
 */
export function useTierCount(meshes: Array<InstancedMesh | null | undefined>, full: number[]) {
  useFrame(() => {
    const share = tierShare()
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i]
      if (!m) continue
      const n = share >= 1 ? (full[i] as number) : Math.max(1, Math.ceil((full[i] as number) * share))
      // oxlint-disable-next-line react-hooks/immutability, react/immutability
      if (m.count !== n) m.count = n
    }
  })
}
