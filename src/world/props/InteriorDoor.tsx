import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { BoxGeometry, MeshBasicMaterial } from 'three'
import type { InteriorId } from '../core/interiors'
import { tapTookPerson } from '../core/camInput'
import { enterInterior, rabbit, setHoverInterior } from '../core/rabbit'

/** A press that moved more than this (px) was a camera drag, not a click. */
const CLICK_PX = 6

const PICK_MAT = new MeshBasicMaterial({ visible: false })

/**
 * The click target that makes a building a rabbit hole: an invisible box over its footprint (building-local frame, put it
 * inside the building's group). Click it to go in; hover shows "click to go inside" in the HUD. It does nothing while
 * you are already inside any building (the rest of the world is hidden then). With `yieldToPeople` (see-through halls) a person
 * under the pointer wins the click and the hover, so you can still follow someone you can see through the glass.
 */
export function InteriorDoor({ id, W, D, H, yieldToPeople = false }: { id: InteriorId; W: number; D: number; H: number; yieldToPeople?: boolean }) {
  const onPerson = (e: ThreeEvent<MouseEvent | PointerEvent>) => yieldToPeople && e.intersections.some((i) => i.object.userData.pickNpc)
  const geo = useMemo(() => new BoxGeometry(W, H, D), [W, H, D])
  return (
    <mesh
      geometry={geo}
      material={PICK_MAT}
      position={[0, H / 2, 0]}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (rabbit.id || rabbit.phase !== 'steady' || e.delta > CLICK_PX || tapTookPerson() || onPerson(e)) return
        e.stopPropagation()
        setHoverInterior('')
        document.body.style.cursor = ''
        enterInterior(id)
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        if (rabbit.id || e.nativeEvent.pointerType === 'touch') return
        if (onPerson(e)) {
          setHoverInterior('')
          document.body.style.cursor = ''
          return
        }
        e.stopPropagation()
        setHoverInterior(id)
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        setHoverInterior('')
        document.body.style.cursor = ''
      }}
    />
  )
}
