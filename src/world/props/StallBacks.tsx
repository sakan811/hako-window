import { useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import { instanced, xf } from '../scenery/util'

// The market chalets of the north and south squares share one 3 x 2 m body whose back wall's outside face is at local z -1.0.
// Rows that face their square turn that wall to the default camera, so it gets plank lines, closed shutters and a wreath.
const PLANK_YS = [0.4, 0.8, 1.2, 1.6]
const SHUTTER_Y = 1.25
const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1)
const WREATH = new THREE.TorusGeometry(0.23, 0.07, 6, 14)

/** The dressed back walls of a set of chalets, one instanced mesh per part. Every second one carries a wreath. */
export function StallBacks({ stalls, shutter }: { stalls: ReadonlyArray<{ x: number; z: number; rotY: number }>; shutter: string }) {
  const parts = useMemo(() => {
    const wood: THREE.Matrix4[] = []
    const leaves: THREE.Matrix4[] = []
    const wreaths: THREE.Matrix4[] = []
    const bows: THREE.Matrix4[] = []
    stalls.forEach((s, i) => {
      const at = new THREE.Matrix4().makeRotationY(s.rotY).setPosition(s.x, 0, s.z)
      const put = (list: THREE.Matrix4[], m: THREE.Matrix4) => list.push(m.premultiply(at))
      for (const y of PLANK_YS) put(wood, xf(0, y, -1.01, { sx: 2.9, sy: 0.035, sz: 0.03 }))
      put(wood, xf(0, SHUTTER_Y, -1.02, { sx: 1.4, sy: 0.92, sz: 0.05 }))
      for (const side of [-1, 1]) put(leaves, xf(side * 0.325, SHUTTER_Y, -1.045, { sx: 0.6, sy: 0.78, sz: 0.04 }))
      if (i % 2 === 0) {
        put(wreaths, xf(0, SHUTTER_Y + 0.05, -1.1, {}))
        put(bows, xf(0, SHUTTER_Y - 0.2, -1.17, { sx: 0.2, sy: 0.12, sz: 0.05 }))
      }
    })
    return [
      instanced(UNIT_BOX, pencil(P.woodDark), wood),
      instanced(UNIT_BOX, pencil(shutter), leaves),
      instanced(WREATH, pencil(P.pine, { kind: 'foliage' }), wreaths),
      instanced(UNIT_BOX, pencil(P.gold), bows),
    ]
  }, [stalls, shutter])
  return (
    <>
      {parts.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </>
  )
}
