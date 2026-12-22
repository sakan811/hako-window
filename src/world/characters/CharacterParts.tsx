import type { RefObject } from 'react'
import { BoxGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { Group, Mesh } from 'three'
import { P } from '../core/palette'
import { pencil } from '../core/materials'
import type { Wear } from '../sim/types'
import { LOOSE, MOVES } from './mergeBody'

export type HatStyle = 'beanie' | 'bobble' | 'none' | 'santa'

// ---------- shared geometries: created once, reused by every character (never disposed per instance) ----------

/** Hair cap: a dome that stops above the face (front, below the hairline) but wraps the sides and back of the head. */
function hairCap(): SphereGeometry {
  const g = new SphereGeometry(0.292, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.64)
  const pos = g.attributes.position
  const idx = g.index
  if (!idx) return g
  const keep: number[] = []
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i)
    const b = idx.getX(i + 1)
    const c = idx.getX(i + 2)
    const cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3
    const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3
    if (cz > 0.06 && cy < 0.1) continue // the face
    keep.push(a, b, c)
  }
  g.setIndex(keep)
  return g
}

const smileArc = new TorusGeometry(0.06, 0.013, 5, 10, Math.PI)
smileArc.rotateZ(Math.PI) // a "u"
const browGeo = new CapsuleGeometry(0.014, 0.05, 3, 6)
browGeo.rotateZ(Math.PI / 2)

// oxlint-disable-next-line react/only-export-components
export const GEO = {
  torso: new CapsuleGeometry(0.28, 0.16, 6, 12),
  scarf: new TorusGeometry(0.25, 0.075, 10, 22),
  tailA: new CapsuleGeometry(0.07, 0.26, 4, 8),
  tailB: new CapsuleGeometry(0.06, 0.18, 4, 8),
  leg: new CapsuleGeometry(0.1, 0.04, 4, 10),
  boot: new SphereGeometry(0.12, 12, 8),
  upperArm: new CapsuleGeometry(0.085, 0.07, 4, 8),
  foreArm: new CapsuleGeometry(0.08, 0.05, 4, 8),
  mitten: new SphereGeometry(0.1, 10, 8),
  head: new SphereGeometry(0.28, 20, 14),
  hair: hairCap(),
  eye: new SphereGeometry(0.038, 8, 6),
  cheek: new SphereGeometry(0.055, 8, 6),
  mouthOpen: new SphereGeometry(0.05, 10, 8),
  mouthArc: smileArc,
  brow: browGeo,
  beanieBand: new CylinderGeometry(0.3, 0.31, 0.14, 16),
  beanieRim: new TorusGeometry(0.305, 0.022, 6, 20),
  beanieDome: new SphereGeometry(0.31, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  santaBrim: new CylinderGeometry(0.31, 0.31, 0.12, 16),
  santaCone: new ConeGeometry(0.29, 0.5, 14),
  santaPom: new SphereGeometry(0.09, 10, 8),
  // wear
  box: new BoxGeometry(1, 1, 1),
  ball: new SphereGeometry(1, 12, 8),
  tube: new CylinderGeometry(1, 1, 1, 12),
  ring: new TorusGeometry(1, 0.15, 6, 16),
  halfRing: new TorusGeometry(1, 0.07, 6, 16, Math.PI),
  capsule: new CapsuleGeometry(0.5, 1, 4, 8),
  dome: new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
}

type Mat = ReturnType<typeof pencil>

/** Pieces drawn inside the head group (head-local space: centre at the origin, radius 0.28, face towards +z). */
export function HeadWear({
  hatStyle, hat, hair, wear, pom,
}: { hatStyle: HatStyle; hat: string; hair: string; wear: readonly Wear[]; pom: RefObject<Mesh | null> }) {
  const has = (w: Wear) => wear.includes(w)
  const hairM: Mat = pencil(hair)
  const iron = pencil(P.iron)
  return (
    <>
      {(hatStyle === 'beanie' || hatStyle === 'bobble') && (
        <group>
          <mesh position={[0, 0.185, 0]} material={pencil(hat)} geometry={GEO.beanieBand} />
          <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={pencil(P.cream)} geometry={GEO.beanieRim} />
          <mesh castShadow position={[0, 0.235, 0]} scale={[1, 0.85, 1]} material={pencil(hat)} geometry={GEO.beanieDome} />
        </group>
      )}
      {hatStyle === 'bobble' && <mesh ref={pom} userData={MOVES} position={[0, 0.53, 0]} material={pencil(P.snow)} geometry={GEO.mitten} />}
      {hatStyle === 'santa' && (
        <group>
          <mesh position={[0, 0.15, 0]} material={pencil(P.snow)} geometry={GEO.santaBrim} />
          {/* crown under the tilted cone, so the hair does not show through the brim */}
          <mesh position={[0, 0.17, 0]} material={pencil(hat)} geometry={GEO.beanieDome} />
          <mesh castShadow position={[0, 0.37, 0]} rotation={[0, 0, 0.4]} material={pencil(hat)} geometry={GEO.santaCone} />
          <mesh position={[-0.097, 0.61, 0]} material={pencil(P.snow)} geometry={GEO.santaPom} />
        </group>
      )}

      {/* hair */}
      {has('bun-hair') && <mesh position={[0, 0.3, -0.06]} scale={0.12} material={hairM} geometry={GEO.ball} />}
      {has('long-hair') && <mesh position={[0, -0.14, -0.15]} scale={[0.27, 0.42, 0.14]} material={hairM} geometry={GEO.ball} />}
      {has('pigtails') && (
        <>
          <mesh position={[-0.3, -0.1, -0.02]} rotation={[0, 0, 0.35]} scale={[0.1, 0.3, 0.1]} material={hairM} geometry={GEO.capsule} />
          <mesh position={[0.3, -0.1, -0.02]} rotation={[0, 0, -0.35]} scale={[0.1, 0.3, 0.1]} material={hairM} geometry={GEO.capsule} />
        </>
      )}
      {has('beard') && <mesh position={[0, -0.2, 0.12]} scale={[0.178, 0.136, 0.145]} material={hairM} geometry={GEO.ball} />}
      {has('moustache') && <mesh position={[0, -0.07, 0.262]} scale={[0.11, 0.03, 0.03]} material={hairM} geometry={GEO.ball} />}

      {/* face wear */}
      {has('glasses') && (
        <>
          <mesh position={[-0.1, 0, 0.287]} scale={0.07} material={iron} geometry={GEO.ring} />
          <mesh position={[0.1, 0, 0.287]} scale={0.07} material={iron} geometry={GEO.ring} />
          <mesh position={[0, 0.005, 0.292]} scale={[0.06, 0.01, 0.01]} material={iron} geometry={GEO.box} />
        </>
      )}

      {/* headgear */}
      {has('hachimaki') && (
        <>
          <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.272, 0.272, 0.15]} material={pencil(P.snow)} geometry={GEO.ring} />
          <mesh position={[0.05, 0.09, -0.29]} scale={0.055} material={pencil(P.snow)} geometry={GEO.ball} />
        </>
      )}
      {has('flat-cap') && (
        <>
          <mesh position={[0, 0.12, 0]} scale={[0.305, 0.2, 0.305]} material={pencil(hat)} geometry={GEO.dome} />
          <mesh position={[0, 0.15, 0.27]} rotation={[0.15, 0, 0]} scale={[0.22, 0.025, 0.14]} material={pencil(hat)} geometry={GEO.box} />
        </>
      )}
      {has('police-helmet') && (
        <>
          <mesh castShadow position={[0, 0.16, 0]} scale={[0.32, 0.4, 0.32]} material={pencil(P.nightDeep)} geometry={GEO.dome} />
          <mesh position={[0, 0.16, 0.04]} scale={[0.34, 0.03, 0.36]} material={pencil(P.nightDeep)} geometry={GEO.tube} />
          <mesh position={[0, 0.54, 0]} scale={[0.04, 0.05, 0.3]} material={pencil(P.nightDeep)} geometry={GEO.box} />
          <mesh position={[0, 0.3, 0.31]} scale={0.045} material={pencil(P.gold)} geometry={GEO.ball} />
        </>
      )}
      {has('earmuffs') && (
        <>
          <mesh position={[0, 0.02, 0]} scale={0.3} material={pencil(P.tangerine)} geometry={GEO.halfRing} />
          <mesh position={[-0.3, 0, 0]} scale={[0.07, 0.11, 0.11]} material={pencil(P.cream)} geometry={GEO.ball} />
          <mesh position={[0.3, 0, 0]} scale={[0.07, 0.11, 0.11]} material={pencil(P.cream)} geometry={GEO.ball} />
        </>
      )}
      {has('headphones') && (
        <>
          <mesh position={[0, 0.03, 0]} scale={0.325} material={iron} geometry={GEO.halfRing} />
          <mesh position={[-0.31, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 0.07, 0.1]} material={pencil(P.clay)} geometry={GEO.tube} />
          <mesh position={[0.31, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[0.1, 0.07, 0.1]} material={pencil(P.clay)} geometry={GEO.tube} />
        </>
      )}
    </>
  )
}

/** Pieces on the upper body (pivot at the hips: y 0 = world 0.4, torso centre at 0.26, shoulders 0.5). */
export function UpperWear({ wear, coat, hat }: { wear: readonly Wear[]; coat: string; hat: string }) {
  const has = (w: Wear) => wear.includes(w)
  return (
    <>
      {has('apron') && (
        <>
          <mesh position={[0, 0.2, 0.255]} scale={[0.36, 0.34, 0.07]} material={pencil(P.cream)} geometry={GEO.box} />
          <mesh position={[0, 0.4, 0.265]} scale={[0.22, 0.16, 0.06]} material={pencil(P.cream)} geometry={GEO.box} />
        </>
      )}
      {has('happi') && (
        <>
          <mesh position={[0, 0.26, 0]} scale={[0.305, 0.22, 0.305]} material={pencil(P.indigo)} geometry={GEO.tube} />
          <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.31, 0.31, 0.5]} material={pencil(P.snow)} geometry={GEO.ring} />
          <mesh position={[0, 0.455, 0.04]} rotation={[0.2, 0, 0]} scale={[0.3, 0.03, 0.3]} material={pencil(P.snow)} geometry={GEO.tube} />
        </>
      )}
      {has('backpack') && (
        <>
          <mesh position={[0, 0.26, -0.33]} scale={[0.34, 0.4, 0.18]} material={pencil(P.dustyGreen)} geometry={GEO.box} />
          <mesh position={[0, 0.17, -0.44]} scale={[0.26, 0.16, 0.05]} material={pencil(P.kraft)} geometry={GEO.box} />
        </>
      )}
      {has('satchel') && (
        <>
          <mesh position={[0, 0.27, 0]} rotation={[Math.PI / 2, 0, 0.6]} scale={0.288} material={pencil(P.woodDark)} geometry={GEO.ring} />
          <mesh position={[-0.3, -0.02, -0.12]} scale={[0.1, 0.1, 0.14]} material={pencil(P.kraft)} geometry={GEO.box} />
        </>
      )}
      {has('long-coat') && <mesh position={[0, -0.08, 0]} scale={[0.31, 0.2, 0.31]} material={pencil(coat)} geometry={GEO.tube} />}
      {has('skirt') && <mesh position={[0, -0.04, 0]} scale={[0.33, 0.13, 0.33]} material={pencil(hat)} geometry={GEO.tube} />}
    </>
  )
}

/** The cane is carried in the left hand (child of the left hand group, so its tip stays near the ground). */
export function Cane() {
  return (
    <group>
      <mesh position={[0, -0.2, 0]} scale={[0.02, 0.62, 0.02]} material={pencil(P.woodDark)} geometry={GEO.tube} />
      <mesh position={[0, 0.12, 0.03]} rotation={[0, Math.PI / 2, 0]} scale={0.05} material={pencil(P.woodDark)} geometry={GEO.halfRing} />
    </group>
  )
}

/** Face on the head: eyes, brows, cheeks and a mouth. The parent animates through the refs. */
export function Face({
  eyeL, eyeR, browL, browR, mouth,
}: {
  eyeL: RefObject<Mesh | null>
  eyeR: RefObject<Mesh | null>
  browL: RefObject<Mesh | null>
  browR: RefObject<Mesh | null>
  mouth: RefObject<Mesh | null>
}) {
  const iron = pencil(P.iron)
  const brow = pencil(P.woodDark)
  return (
    <>
      <mesh ref={eyeL} userData={MOVES} position={[-0.1, 0, 0.255]} material={iron} geometry={GEO.eye} />
      <mesh ref={eyeR} userData={MOVES} position={[0.1, 0, 0.255]} material={iron} geometry={GEO.eye} />
      <mesh ref={browL} userData={MOVES} position={[-0.1, 0.085, 0.268]} rotation={[-0.25, 0, 0]} material={brow} geometry={GEO.brow} />
      <mesh ref={browR} userData={MOVES} position={[0.1, 0.085, 0.268]} rotation={[-0.25, 0, 0]} material={brow} geometry={GEO.brow} />
      <mesh position={[-0.17, -0.055, 0.205]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)} geometry={GEO.cheek} />
      <mesh position={[0.17, -0.055, 0.205]} scale={[1, 0.7, 0.5]} material={pencil(P.pink)} geometry={GEO.cheek} />
      <mesh ref={mouth} userData={LOOSE} position={[0, -0.1, 0.258]} material={pencil(P.clayDeep)} geometry={GEO.mouthArc} />
    </>
  )
}

export type GroupRef = RefObject<Group | null>
