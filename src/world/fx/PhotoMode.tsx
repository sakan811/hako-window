import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { P } from '../core/palette'
import { useWorld } from '../core/store'

const HAND_FONT = "'Patrick Hand', 'Comic Neue', 'Segoe Print', system-ui, sans-serif"
const SERIF_FONT = "Georgia, 'Times New Roman', serif"

/** Composites the WebGL canvas into a warm-paper postcard print with border and stamp. */
function renderPostcardCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width
  const h = src.height
  const side = Math.max(18, Math.round(Math.min(w, h) * 0.038))
  const bottom = Math.max(52, Math.round(Math.min(w, h) * 0.1))

  const out = document.createElement('canvas')
  out.width = w + side * 2
  out.height = h + side + bottom
  const ctx = out.getContext('2d')
  if (!ctx) return src

  // warm paper cream card background
  ctx.fillStyle = P.beige
  ctx.fillRect(0, 0, out.width, out.height)

  // captured diorama scene
  ctx.drawImage(src, side, side, w, h)

  // delicate hairline rule framing the print window
  ctx.save()
  ctx.strokeStyle = P.woodDark
  ctx.globalAlpha = 0.35
  ctx.lineWidth = Math.max(1, Math.round(Math.min(w, h) * 0.002))
  ctx.strokeRect(side - 0.5, side - 0.5, w + 1, h + 1)
  ctx.restore()

  const midY = side + h + bottom * 0.54

  // understated left collection caption
  ctx.save()
  ctx.fillStyle = P.woodDark
  ctx.globalAlpha = 0.62
  ctx.font = `italic ${Math.max(12, Math.round(bottom * 0.27))}px ${SERIF_FONT}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('冬の市 · Fuyu no Ichi', side, midY)
  ctx.restore()

  // subtle HAKO WINDOW stamp on the bottom-right margin
  ctx.save()
  const stampText = 'HAKO WINDOW'
  const fontSize = Math.max(12, Math.round(bottom * 0.25))
  ctx.font = `600 ${fontSize}px ${SERIF_FONT}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const padX = Math.round(fontSize * 0.7)
  const padY = Math.round(fontSize * 0.42)
  const textW = ctx.measureText(stampText).width
  const boxW = textW + padX * 2
  const boxH = fontSize + padY * 2
  const boxX = side + w - boxW
  const boxY = midY - boxH / 2

  ctx.strokeStyle = P.clay
  ctx.globalAlpha = 0.65
  ctx.lineWidth = Math.max(1, Math.round(bottom * 0.024))
  ctx.strokeRect(boxX, boxY, boxW, boxH)

  ctx.fillStyle = P.clayDeep
  ctx.globalAlpha = 0.88
  ctx.fillText(stampText, boxX + boxW / 2, midY + 0.5)
  ctx.restore()

  return out
}

function styleControlButton(btn: HTMLButtonElement, active = false) {
  Object.assign(btn.style, {
    padding: '4px 11px',
    fontFamily: HAND_FONT,
    fontSize: '16px',
    lineHeight: '1.25',
    color: active ? P.clayDeep : P.woodDark,
    background: active ? P.sageMist : P.cream,
    border: `1.5px solid ${active ? P.clay : P.woodDark}`,
    borderRadius: '8px',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    whiteSpace: 'nowrap',
  })
}

function makeKbd(text: string): HTMLElement {
  const k = document.createElement('kbd')
  k.textContent = text
  Object.assign(k.style, {
    fontFamily: 'inherit',
    fontSize: '0.82em',
    background: P.beige,
    border: `1.5px solid ${P.woodDark}`,
    borderRadius: '5px',
    padding: '0 5px',
    color: P.woodDark,
  })
  return k
}

/**
 * P toggles photo mode (HUD hidden, camera stays free, moment pauseable); Esc also leaves it.
 * While in photo mode, renders a Pastel-Comfort bottom control bar (Pause/Resume + Space, Tilt-Shift 0..2,
 * Postcard frame toggle, Save + Enter, Back) and an optional live postcard overlay, and composites the postcard
 * border & stamp onto the PNG when saving.
 */
export function PhotoMode() {
  const gl = useThree((s) => s.gl)
  const want = useRef(false)

  useEffect(() => {
    // ---- live postcard frame preview overlay ----
    const frame = document.createElement('div')
    frame.setAttribute('aria-hidden', 'true')
    Object.assign(frame.style, {
      position: 'fixed',
      inset: '0',
      borderStyle: 'solid',
      borderColor: P.beige,
      borderTopWidth: 'clamp(14px, 2.2vw, 26px)',
      borderLeftWidth: 'clamp(14px, 2.2vw, 26px)',
      borderRightWidth: 'clamp(14px, 2.2vw, 26px)',
      borderBottomWidth: 'clamp(58px, 8.5vh, 76px)',
      boxSizing: 'border-box',
      pointerEvents: 'none',
      display: 'none',
      zIndex: '9',
    })

    const innerRule = document.createElement('div')
    Object.assign(innerRule.style, {
      position: 'absolute',
      inset: '0',
      border: `1px solid ${P.stoneShade}`,
      pointerEvents: 'none',
    })
    frame.appendChild(innerRule)

    const leftMark = document.createElement('span')
    leftMark.textContent = '冬の市 · Fuyu no Ichi'
    Object.assign(leftMark.style, {
      position: 'absolute',
      left: '2px',
      bottom: '-44px',
      fontFamily: SERIF_FONT,
      fontStyle: 'italic',
      fontSize: '14px',
      color: P.woodDark,
      opacity: '0.68',
      whiteSpace: 'nowrap',
    })
    frame.appendChild(leftMark)

    const stamp = document.createElement('span')
    stamp.textContent = 'HAKO WINDOW'
    Object.assign(stamp.style, {
      position: 'absolute',
      right: '2px',
      bottom: '-46px',
      padding: '2px 9px',
      fontFamily: SERIF_FONT,
      fontWeight: '600',
      fontSize: '12px',
      letterSpacing: '0.07em',
      color: P.clayDeep,
      border: `1.5px solid ${P.clay}`,
      opacity: '0.85',
      whiteSpace: 'nowrap',
    })
    frame.appendChild(stamp)
    document.body.appendChild(frame)

    // ---- Pastel-Comfort bottom control bar ----
    const bar = document.createElement('div')
    bar.className = 'hud-card'
    bar.setAttribute('role', 'toolbar')
    bar.setAttribute('aria-label', 'Photo mode controls')
    Object.assign(bar.style, {
      position: 'fixed',
      left: '50%',
      bottom: '16px',
      transform: 'translateX(-50%)',
      padding: '7px 14px',
      fontFamily: HAND_FONT,
      fontSize: '16px',
      color: P.woodDark,
      display: 'none',
      alignItems: 'center',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '10px',
      maxWidth: 'calc(100vw - 24px)',
      pointerEvents: 'auto',
      zIndex: '10',
    })

    // 1. Pause / Resume moment
    const pauseBtn = document.createElement('button')
    pauseBtn.type = 'button'
    pauseBtn.setAttribute('aria-label', 'Pause or resume moment')
    const pauseLabel = document.createElement('span')
    pauseBtn.appendChild(pauseLabel)
    pauseBtn.appendChild(makeKbd('Space'))
    pauseBtn.addEventListener('click', () => {
      const w = useWorld.getState()
      w.setPhotoPaused(!w.photoPaused)
      pauseBtn.blur()
    })
    bar.appendChild(pauseBtn)

    // 2. Miniature tilt-shift slider (0..2)
    const tiltWrap = document.createElement('label')
    Object.assign(tiltWrap.style, {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
    })
    const tiltTitle = document.createElement('span')
    tiltTitle.textContent = 'Focus blur'
    const tiltSlider = document.createElement('input')
    tiltSlider.type = 'range'
    tiltSlider.min = '0'
    tiltSlider.max = '2'
    tiltSlider.step = '0.05'
    tiltSlider.setAttribute('aria-label', 'Miniature tilt-shift focus strength')
    Object.assign(tiltSlider.style, {
      width: '86px',
      accentColor: P.clay,
      cursor: 'pointer',
    })
    const tiltVal = document.createElement('span')
    Object.assign(tiltVal.style, {
      minWidth: '30px',
      fontSize: '14px',
      opacity: '0.8',
      textAlign: 'right',
    })
    tiltSlider.addEventListener('input', () => {
      useWorld.getState().setPhotoTiltShift(Number(tiltSlider.value))
    })
    tiltSlider.addEventListener('pointerup', () => tiltSlider.blur())
    tiltWrap.append(tiltTitle, tiltSlider, tiltVal)
    bar.appendChild(tiltWrap)

    // 3. Postcard frame toggle
    const postcardBtn = document.createElement('button')
    postcardBtn.type = 'button'
    postcardBtn.textContent = 'Postcard frame'
    postcardBtn.addEventListener('click', () => {
      const w = useWorld.getState()
      w.setPhotoPostcardFrame(!w.photoPostcardFrame)
      postcardBtn.blur()
    })
    bar.appendChild(postcardBtn)

    // 4. Save PNG
    const saveBtn = document.createElement('button')
    saveBtn.type = 'button'
    const saveLabel = document.createElement('span')
    saveLabel.textContent = 'Save'
    saveBtn.append(saveLabel, makeKbd('Enter'))
    styleControlButton(saveBtn, false)
    Object.assign(saveBtn.style, {
      background: P.tangerine,
      borderColor: P.clayDeep,
      color: P.woodDark,
    })
    saveBtn.addEventListener('click', () => {
      want.current = true
      saveBtn.blur()
    })
    bar.appendChild(saveBtn)

    // 5. Back
    const backBtn = document.createElement('button')
    backBtn.type = 'button'
    const backLabel = document.createElement('span')
    backLabel.textContent = 'Back'
    backBtn.append(backLabel, makeKbd('Esc'))
    styleControlButton(backBtn, false)
    backBtn.addEventListener('click', () => {
      useWorld.getState().setPhoto(false)
      backBtn.blur()
    })
    bar.appendChild(backBtn)

    document.body.appendChild(bar)

    const sync = (s: ReturnType<typeof useWorld.getState>) => {
      bar.style.display = s.photo ? 'flex' : 'none'
      frame.style.display = s.photo && s.photoPostcardFrame ? 'block' : 'none'

      pauseBtn.setAttribute('aria-pressed', String(s.photoPaused))
      pauseLabel.textContent = s.photoPaused ? 'Resume' : 'Pause'
      styleControlButton(pauseBtn, s.photoPaused)

      tiltSlider.value = String(s.photoTiltShift)
      tiltVal.textContent = `${s.photoTiltShift.toFixed(1)}×`

      postcardBtn.setAttribute('aria-pressed', String(s.photoPostcardFrame))
      styleControlButton(postcardBtn, s.photoPostcardFrame)
    }

    let prev = useWorld.getState()
    sync(prev)
    const unsub = useWorld.subscribe((s) => {
      if (
        s.photo !== prev.photo ||
        s.photoPaused !== prev.photoPaused ||
        s.photoTiltShift !== prev.photoTiltShift ||
        s.photoPostcardFrame !== prev.photoPostcardFrame
      ) {
        prev = s
        sync(s)
      }
    })

    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      const w = useWorld.getState()
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, select, textarea, [contenteditable]')) {
        if (w.photo && e.code === 'Escape') w.setPhoto(false)
        return
      }
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        w.setPhoto(!w.photo)
        return
      }
      if (!w.photo) return
      if (e.code === 'Escape') {
        w.setPhoto(false)
      } else if (e.code === 'Space' && !t?.closest?.('button')) {
        e.preventDefault()
        w.setPhotoPaused(!w.photoPaused)
      } else if (e.code === 'Enter' && !t?.closest?.('button')) {
        e.preventDefault()
        want.current = true
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      unsub()
      window.removeEventListener('keydown', onKey)
      bar.remove()
      frame.remove()
    }
  }, [])

  // Runs after the composer (priority 1), so the drawing buffer still holds the finished frame.
  useFrame(() => {
    if (!want.current) return
    want.current = false
    const framed = useWorld.getState().photoPostcardFrame
    const outCanvas = framed ? renderPostcardCanvas(gl.domElement) : gl.domElement
    outCanvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `hako-window-${new Date().toISOString().replace(/[:.]/g, '-')}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }, 'image/png')
  }, 2)

  return null
}
