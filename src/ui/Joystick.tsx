import { useEffect, useRef, useState } from 'react'
import { stick } from '../world/core/input'
import './Joystick.css'

const RADIUS = 48

/** Touch-only virtual stick; writes to the shared `stick` (x right, y up). */
export function Joystick() {
  const [coarse, setCoarse] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const knob = useRef<HTMLDivElement>(null)
  const active = useRef<number | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const on = () => {
      setCoarse(mq.matches)
      // the stick unmounts on a fine pointer, so its pointerup never arrives: release it here
      if (!mq.matches) {
        active.current = null
        stick.x = 0
        stick.y = 0
      }
    }
    mq.addEventListener('change', on)
    return () => {
      mq.removeEventListener('change', on)
      stick.x = 0
      stick.y = 0
    }
  }, [])

  if (!coarse) return null

  const set = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    let dx = e.clientX - (r.left + r.width / 2)
    let dy = e.clientY - (r.top + r.height / 2)
    const len = Math.hypot(dx, dy)
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS
      dy = (dy / len) * RADIUS
    }
    stick.x = dx / RADIUS
    stick.y = -dy / RADIUS
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`
  }
  const reset = (e: React.PointerEvent<HTMLDivElement>) => {
    if (active.current !== e.pointerId) return
    active.current = null
    stick.x = 0
    stick.y = 0
    if (knob.current) knob.current.style.transform = ''
  }

  return (
    <div
      className="joystick"
      onPointerDown={(e) => {
        active.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        set(e)
      }}
      onPointerMove={(e) => {
        if (active.current === e.pointerId) set(e)
      }}
      onPointerUp={reset}
      onPointerCancel={reset}
    >
      <div className="joystick-knob" ref={knob} />
    </div>
  )
}
