import { useEffect, useMemo, useRef } from 'react'
import { P } from '../core/palette'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { LAYOUT } from '../core/layout'
import { useWorld } from '../core/store'

const RANGE = 8
const FADE = 2
/** Phrases only show once the camera is zoomed in this close (they fade in over the next 10 zoom steps). */
const MIN_ZOOM = 45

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

/** Little floating phrases that fade in near the camera focus when zoomed in. Plain DOM nodes, projected to the screen each frame. */
export function Whispers() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const els = useRef<HTMLDivElement[]>([])
  const v = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    const root = document.createElement('div')
    Object.assign(root.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '5', overflow: 'hidden' })
    const list: HTMLDivElement[] = []
    for (const s of SPOTS) {
      const el = document.createElement('div')
      el.textContent = s.text
      Object.assign(el.style, {
        position: 'absolute',
        left: '0',
        top: '0',
        opacity: '0',
        whiteSpace: 'nowrap',
        fontFamily: "'Patrick Hand', 'Comic Neue', 'Segoe Print', system-ui, sans-serif",
        fontSize: '17px',
        color: P.cream,
        textShadow: `0 1px 3px ${P.nightDeep}`,
        fontStyle: 'italic',
      })
      root.appendChild(el)
      list.push(el)
    }
    els.current = list
    document.body.appendChild(root)
    return () => {
      els.current = []
      root.remove()
    }
  }, [])

  useFrame(() => {
    const w = useWorld.getState()
    const zk = Math.min(1, Math.max(0, (camera.zoom - MIN_ZOOM) / 10))
    for (let i = 0; i < SPOTS.length; i++) {
      const el = els.current[i]
      const s = SPOTS[i]
      if (!el || !s) continue
      const d = Math.hypot(w.focus.x - s.x, w.focus.z - s.z)
      const o = w.photo ? 0 : zk * Math.min(1, Math.max(0, (RANGE - d) / FADE))
      const ov = o.toFixed(2)
      if (el.dataset.o !== ov) {
        el.dataset.o = ov
        el.style.opacity = ov
      }
      if (o > 0) {
        v.set(s.x, s.y, s.z).project(camera)
        if (v.z > 1 || v.z < -1) {
          el.style.opacity = '0'
          el.dataset.o = '0.00'
        } else {
          const sx = (v.x * 0.5 + 0.5) * size.width
          const sy = (-v.y * 0.5 + 0.5) * size.height
          el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`
        }
      }
    }
  })

  return null
}
