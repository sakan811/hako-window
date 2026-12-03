import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Group } from 'three'
import { P } from '../core/palette'
import { useWorld } from '../core/store'

// X-ray cue: a translucent copy of the player's silhouette that is drawn ONLY where
// something nearer hides the player (izakaya aisle, hallway kerbs, buildings). It
// uses a GreaterDepth test: a pixel passes only if the depth buffer already holds
// something closer than the silhouette. The copy is scaled a little larger than the
// real figure, so it sits in front of the figure's own surface and never tints it
// (an always-on overlay made the player look see-through). Depth is not written.
function xray(color: string) {
  const m = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.25,
    depthTest: true,
    depthFunc: THREE.GreaterDepth,
    depthWrite: false,
  })
  return m
}

// Slightly larger than the figure so its front surface is always nearer than the figure's.
const SCALE = 1.12

// Module-scope materials: created once, reused for every frame (no per-frame allocation).
const coat = xray(P.coatMustard)
const hat = xray(P.red)
const skin = xray(P.skin)
const snow = xray(P.snow)

/**
 * Rough chibi silhouette matching Character's proportions (body, head, bobble hat).
 * Sits inside Player's group, so it follows the player and the seat/PoV handling.
 */
export function PlayerSilhouette() {
  const group = useRef<Group>(null)
  // Hidden while seated (the real figure is dropped onto the bench, the cue would float above it)
  // and in Street View. Read the store per frame, no re-renders.
  useFrame(() => {
    const g = group.current
    if (!g) return
    const w = useWorld.getState()
    const v = !w.pov && !w.seat && w.emote !== 'sit'
    if (g.visible !== v) g.visible = v
  })
  return (
    <group ref={group} renderOrder={999} scale={SCALE}>
      {/* body */}
      <mesh position={[0, 0.66, 0]} material={coat} renderOrder={999}>
        <capsuleGeometry args={[0.28, 0.16, 6, 12]} />
      </mesh>
      {/* head */}
      <mesh position={[0, 1.08, 0]} material={skin} renderOrder={999}>
        <sphereGeometry args={[0.28, 16, 12]} />
      </mesh>
      {/* hat */}
      <mesh position={[0, 1.28, 0]} scale={[1, 0.85, 1]} material={hat} renderOrder={999}>
        <sphereGeometry args={[0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {/* bobble */}
      <mesh position={[0, 1.58, 0]} material={snow} renderOrder={999}>
        <sphereGeometry args={[0.1, 10, 8]} />
      </mesh>
    </group>
  )
}
