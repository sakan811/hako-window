import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { LAYOUT } from '../core/layout'
import { useWorld } from '../core/store'

const RANGE = 6
const FADE = 2

interface Spot {
  x: number
  y: number
  z: number
  text: string
}

const yatai = (kind: string) => LAYOUT.yatai.find((s) => s.kind === kind)
const spot = (p: { x: number; z: number } | undefined, y: number, text: string): Spot[] =>
  p ? [{ x: p.x, y, z: p.z, text }] : []

const SPOTS: Spot[] = [
  ...spot(LAYOUT.marketStalls[0], 3.2, 'chestnuts, hot!'),
  ...spot(LAYOUT.marketStalls[7], 3.2, 'mulled wine, love?'),
  ...spot(LAYOUT.pub, 3.4, 'last orders...'),
  ...spot(LAYOUT.carousel, 4, 'one more spin!'),
  ...spot(LAYOUT.cocoaHut, 3, 'amazake, warm'),
  ...spot(yatai('oden'), 2.8, 'oden, one more?'),
  ...spot(yatai('takoyaki'), 2.8, 'takoyaki, atsuatsu!'),
  ...spot(yatai('taiyaki'), 2.8, 'fresh taiyaki'),
  ...spot(LAYOUT.imagawayakiCart, 2.6, 'imagawayaki, anko?'),
  ...spot(LAYOUT.warmingHut, 3, 'come in, get warm'),
]

/** Little floating phrases that fade in when the player is close. Opacity is set per frame on DOM refs. */
export function Whispers() {
  const els = useRef<(HTMLDivElement | null)[]>([])

  useFrame(() => {
    const w = useWorld.getState()
    for (let i = 0; i < SPOTS.length; i++) {
      const el = els.current[i]
      const s = SPOTS[i]
      if (!el || !s) continue
      const d = Math.hypot(w.player.x - s.x, w.player.z - s.z)
      const o = w.photo ? 0 : Math.min(1, Math.max(0, (RANGE - d) / FADE))
      const v = o.toFixed(2)
      if (el.dataset.o !== v) {
        el.dataset.o = v
        el.style.opacity = v
      }
    }
  })

  return (
    <>
      {SPOTS.map((s, i) => (
        <Html key={`${s.text}${i}`} position={[s.x, s.y, s.z]} center style={{ pointerEvents: 'none' }} zIndexRange={[5, 0]}>
          <div
            ref={(el) => {
              els.current[i] = el
            }}
            style={{
              opacity: 0,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              fontFamily: "'Patrick Hand', 'Comic Neue', 'Segoe Print', system-ui, sans-serif",
              fontSize: 17,
              color: '#f2e6cf',
              textShadow: '0 1px 3px rgba(20,22,40,0.9)',
              fontStyle: 'italic',
            }}
          >
            {s.text}
          </div>
        </Html>
      ))}
    </>
  )
}
