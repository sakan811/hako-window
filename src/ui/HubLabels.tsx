import { useEffect, useRef } from 'react'
import { debug } from '../world/core/debug'
import { useRabbit } from '../world/core/rabbit'
import { SECTIONS } from '../world/core/sections'

/** The tag hangs this far (px) below the ring that marks the way in (scenery/OverviewHub.tsx, 4 m from the tile's near edge). */
const BELOW_RING = 17

/** Paper name tags on the overview's districts. They follow the camera and let every click through to the tile below (the Places guide lists the same names for keyboards). */
export function HubLabels() {
  const hover = useRabbit((s) => (s.hoverKind === 'section' ? s.hover : ''))
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let raf = 0
    let last = ''
    const place = () => {
      raf = requestAnimationFrame(place)
      const el = box.current
      const { x, z, zoom, yaw, pitch } = debug.camera
      if (!el || zoom === 0) return
      const now = `${x} ${z} ${zoom} ${yaw} ${pitch} ${window.innerWidth} ${window.innerHeight}`
      if (now === last) return
      last = now
      const c = Math.cos(yaw) * Math.SQRT1_2
      const s = Math.sin(yaw) * Math.SQRT1_2
      const w = el.clientWidth / 2
      const h = el.clientHeight / 2
      SECTIONS.forEach(({ tile }, i) => {
        const tag = el.children[i] as HTMLElement | undefined
        if (!tag) return
        // the same ground axes as CameraRig: screen right is (c - s, -s - c), screen up is (-c - s, s - c)
        const dx = tile.x - x
        const dz = tile.z + tile.d / 2 - 4 - z
        const px = w + (dx * (c - s) - dz * (s + c)) * zoom
        const py = h + (dx * (c + s) + dz * (c - s)) * Math.sin(pitch) * zoom + BELOW_RING
        tag.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -50%)`
      })
    }
    place()
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="hud-hub-labels" ref={box} aria-hidden="true">
      {SECTIONS.map((s) => (
        <span key={s.id} className={hover === s.id ? 'is-hover' : undefined}>
          {s.name}
        </span>
      ))}
    </div>
  )
}
