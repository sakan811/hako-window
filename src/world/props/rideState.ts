import { LAYOUT } from '../core/layout'
import { motion } from '../core/motion'

export type RideKind = 'carousel' | 'wheel' | 'flyer'

export const RIDE_SLOTS: Record<RideKind, number> = {
  carousel: 6,
  wheel: 10,
  flyer: 10,
}

/** Current rotation angles (radians) and elapsed clock time written each frame by the ride props. */
export const rideClock = {
  carousel: 0,
  wheel: 0,
  flyer: 0,
  elapsed: 0,
}

// Carousel constants (must match Carousel.tsx)
const CAROUSEL_RING_R = 1.9

// FerrisWheel constants (must match FerrisWheel.tsx)
const WHEEL_ROT_Y = Math.PI / 4
const WHEEL_HUB_Y = 5.9
const WHEEL_RIM_R = 4.6
const WHEEL_GONDOLA_SEAT_Y = -1.0

// StarFlyer constants (must match StarFlyer.tsx)
const FLYER_RIM_R = 2.2
const FLYER_CHAIN_L = 8.6
const FLYER_CROWN_DROP = 0.6
const FLYER_TILT = 0.35

/** World-space seat position and facing yaw for a ride slot at the current rideClock state. */
export function rideSeatPose(kind: RideKind, slot: number): { x: number; y: number; z: number; yaw: number } {
  const count = RIDE_SLOTS[kind]
  const i = ((slot % count) + count) % count
  const a = (i / count) * Math.PI * 2

  switch (kind) {
    case 'carousel': {
      const { x, z } = LAYOUT.carousel
      const rot = rideClock.carousel
      const lx = Math.cos(a) * CAROUSEL_RING_R
      const lz = Math.sin(a) * CAROUSEL_RING_R
      const c = Math.cos(rot)
      const s = Math.sin(rot)
      const t = motion.reduced ? 0 : rideClock.elapsed
      const horseY = 0.05 + 0.12 * Math.sin(t * 1.8 + i * 1.05)
      return {
        x: x + lx * c + lz * s,
        y: horseY + 1.05,
        z: z - lx * s + lz * c,
        yaw: rot - a,
      }
    }
    case 'wheel': {
      const { x, z } = LAYOUT.ferrisWheel
      const theta = rideClock.wheel
      const lx = Math.cos(a + theta) * WHEEL_RIM_R
      const ly = WHEEL_HUB_Y + Math.sin(a + theta) * WHEEL_RIM_R + WHEEL_GONDOLA_SEAT_Y
      return {
        x: x + lx * Math.cos(WHEEL_ROT_Y),
        y: ly,
        z: z - lx * Math.sin(WHEEL_ROT_Y),
        yaw: WHEEL_ROT_Y,
      }
    }
    case 'flyer': {
      const { x, z, height } = LAYOUT.starFlyer
      const crownY = height - FLYER_CROWN_DROP
      const crownYaw = rideClock.flyer
      const tilt = FLYER_TILT + (motion.reduced ? 0.015 : 0.05) * Math.sin(rideClock.elapsed * 1.6 + i * 0.7)
      const r = FLYER_RIM_R + FLYER_CHAIN_L * Math.sin(tilt)
      const cx = Math.cos(a) * r
      const cz = Math.sin(a) * r
      const c = Math.cos(crownYaw)
      const s = Math.sin(crownYaw)
      return {
        x: x + cx * c + cz * s,
        y: crownY - FLYER_CHAIN_L * Math.cos(tilt),
        z: z - cx * s + cz * c,
        yaw: crownYaw - a + Math.PI / 2,
      }
    }
  }
}
