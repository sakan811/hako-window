import { useMemo } from 'react'
import * as THREE from 'three'
import { glow } from '../core/materials'
import { instanced, xf } from '../scenery/util'
import { useFlicker } from '../scenery/flicker'

const PANE_GEO = new THREE.PlaneGeometry(1.05, 0.95)

/**
 * A thin warm sheet laid just proud of a window pane (local frame of the wall run, outward +z), so the room behind
 * it seems to have a fire or lamp going: a slow candle-like breathing through useFlicker. One instanced mesh per
 * call; `seed` keeps neighbouring windows out of step. Calm motion and the lowest quality tier hold it steady.
 */
export function PaneGlow({ xs, y, z, color, intensity = 1.7, seed = 0 }: { xs: number[]; y: number; z: number; color: string; intensity?: number; seed?: number }) {
  const mesh = useMemo(
    () =>
      instanced(
        PANE_GEO,
        glow(color, intensity),
        xs.map((x) => xf(x, y, z)),
      ),
    [xs, y, z, color, intensity],
  )
  useFlicker([mesh], 0.16, 1, { maxAmp: 0.2, seed })
  return <primitive object={mesh} />
}
