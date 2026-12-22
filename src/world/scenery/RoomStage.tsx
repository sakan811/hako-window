import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { P } from '../core/palette'
import { interiorDef } from '../core/interiors'
import { rabbit, STAGE_RADIUS } from '../core/rabbit'
import { Cyl } from '../props/parts'

/**
 * The round wooden table a room stands on while you are inside it (core/rabbit.ts hides the rest of the miniature).
 * It sits under the building in place, flagged `keepInRoom` so the isolation leaves it alone, and shows only while inside.
 */
export function RoomStage() {
  const ref = useRef<Group>(null)
  useFrame(() => {
    const g = ref.current
    if (!g) return
    const def = rabbit.id ? interiorDef(rabbit.id) : undefined
    g.visible = !!def
    if (def) g.position.set(def.x, 0, def.z)
  })
  return (
    <group ref={ref} visible={false} userData={{ keepInRoom: true }}>
      {/* rim and top sit 10 mm apart so they never z-fight; the room's floors (top 0.06) stand above both */}
      <Cyl r={STAGE_RADIUS + 0.45} h={0.6} pos={[0, -0.32, 0]} color={P.woodDark} seg={56} />
      <Cyl r={STAGE_RADIUS} h={0.6} pos={[0, -0.31, 0]} color={P.floorWood} seg={56} receive />
    </group>
  )
}
