import { useEffect, useRef } from 'react'
import { P } from '../core/palette'
import { useFrame, useThree } from '@react-three/fiber'
import { useWorld } from '../core/store'

/**
 * P toggles photo mode (HUD hidden, NPCs frozen, the camera stays free); Esc also leaves it. In photo mode,
 * Enter/Space saves the canvas as a PNG. The hint card is a plain DOM node on body (outside .hud).
 */
export function PhotoMode() {
  const gl = useThree((s) => s.gl)
  const want = useRef(false)

  useEffect(() => {
    const card = document.createElement('div')
    card.className = 'hud-card'
    card.textContent = 'Enter: save photo · drag / WASD to frame · P / Esc: back'
    Object.assign(card.style, {
      position: 'fixed',
      left: '50%',
      bottom: '22px',
      transform: 'translateX(-50%)',
      padding: '8px 20px',
      fontFamily: "'Patrick Hand', 'Comic Neue', 'Segoe Print', system-ui, sans-serif",
      fontSize: '18px',
      color: P.woodDark,
      pointerEvents: 'none',
      display: 'none',
      zIndex: '10',
    })
    document.body.appendChild(card)
    const sync = (photo: boolean) => {
      card.style.display = photo ? 'block' : 'none'
    }
    let prevPhoto = useWorld.getState().photo
    sync(prevPhoto)
    const unsub = useWorld.subscribe((s) => {
      if (s.photo !== prevPhoto) {
        prevPhoto = s.photo
        sync(prevPhoto)
      }
    })
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const w = useWorld.getState()
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, select, textarea')) return
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        w.setPhoto(!w.photo)
        return
      }
      if (!w.photo) return
      if (e.code === 'Escape') w.setPhoto(false)
      else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault()
        want.current = true
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      unsub()
      window.removeEventListener('keydown', onKey)
      card.remove()
    }
  }, [])

  // Runs after the composer (priority 1), so the drawing buffer still holds the finished frame.
  useFrame(() => {
    if (!want.current) return
    want.current = false
    gl.domElement.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `hakoniwa-${new Date().toISOString().replace(/[:.]/g, '-')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }, 2)

  return null
}
