import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useWorld } from '../core/store'
import { motion } from '../core/motion'
import { spawn } from '../interact/bursts'

const RUN_SPEED = 6
const KICK_EVERY = 0.16
const GLITTER_EVERY = 0.3

/** Snow kicked up at the player's heels while running, and a glitter trail while dancing. */
export function PlayerFx() {
  const st = useRef({ x: NaN, z: NaN, kick: 0, glitter: 0 })
  useFrame(({ clock }, dt) => {
    const { player, emote, photo } = useWorld.getState()
    const s = st.current
    const t = clock.elapsedTime
    if (!Number.isNaN(s.x) && dt > 0 && !photo) {
      const d = Math.hypot(player.x - s.x, player.z - s.z)
      const speed = d / dt
      if (speed > RUN_SPEED && speed < 14 && t - s.kick > KICK_EVERY && !motion.reduced) {
        s.kick = t
        spawn({ kind: 'snow', x: s.x, y: 0.08, z: s.z })
      }
      if (emote === 'dance' && t - s.glitter > GLITTER_EVERY) {
        s.glitter = t
        spawn({ kind: 'sparkle', x: player.x, y: 0.4, z: player.z, n: 2 })
      }
    }
    s.x = player.x
    s.z = player.z
  })
  return null
}
