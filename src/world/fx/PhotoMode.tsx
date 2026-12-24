import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { P } from '../core/palette'
import { useWorld } from '../core/store'

const HAND_FONT = "'Patrick Hand', 'Comic Neue', 'Segoe Print', system-ui, sans-serif"
const SERIF_FONT = "Georgia, 'Times New Roman', serif"
/** How long the Save button reads "Saved". */
const SAVED_MS = 1500

/** Phones and narrow windows get the touch layout. */
const COMPACT_QUERY = '(pointer: coarse), (max-width: 680px)'
const COARSE_QUERY = '(pointer: coarse)'
/** Safe-area inset with a minimum, for notches and the home bar. */
const safe = (side: 'top' | 'right' | 'bottom' | 'left', min: number) => `max(${min}px, env(safe-area-inset-${side}))`

type Crop = { x: number; y: number; w: number; h: number }

/** Composites the WebGL canvas into a warm-paper postcard print with border and stamp. */
function renderPostcardCanvas(src: HTMLCanvasElement, crop?: Crop): HTMLCanvasElement {
  const { x, y, w, h } = crop ?? { x: 0, y: 0, w: src.width, h: src.height }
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
  ctx.drawImage(src, x, y, w, h, side, side, w, h)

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
  ctx.globalAlpha = 0.9
  ctx.font = `italic ${Math.max(12, Math.round(bottom * 0.27))}px ${SERIF_FONT}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText('冬 · Fuyu Market', side, midY)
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
    // undo the touch layout's sizing when a window grows back to desktop width
    gridArea: '',
    minWidth: '',
    minHeight: '',
    justifyContent: '',
    touchAction: '',
    userSelect: '',
    webkitUserSelect: '',
  })
}

/** A pointer click hands the keyboard back to the camera; keyboard users keep their focus. */
function blurOnPointer(e: MouseEvent, btn: HTMLButtonElement) {
  if (e.detail > 0) btn.blur()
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

/** The part of the canvas seen through `window`, in canvas pixels. */
function cropTo(canvas: HTMLCanvasElement, window: Element): Crop | undefined {
  const c = canvas.getBoundingClientRect()
  const r = window.getBoundingClientRect()
  if (!c.width || !c.height) return undefined
  const kx = canvas.width / c.width
  const ky = canvas.height / c.height
  const x = Math.max(0, Math.round((r.left - c.left) * kx))
  const y = Math.max(0, Math.round((r.top - c.top) * ky))
  const w = Math.min(canvas.width - x, Math.round(r.width * kx))
  const h = Math.min(canvas.height - y, Math.round(r.height * ky))
  return w > 0 && h > 0 ? { x, y, w, h } : undefined
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * P toggles photo mode (HUD hidden, camera stays free, moment pauseable); Esc also leaves it.
 * While in photo mode, renders a Pastel-Comfort bottom control bar (Pause/Resume + Space, Tilt-Shift 0..2,
 * Postcard frame toggle, Save + Enter, Back) and an optional live postcard overlay, and composites the postcard
 * border & stamp onto the PNG when saving.
 * On touch / narrow screens the bar spans the bottom with large targets, Exit sits top-right, and the framed
 * print is cropped to the window seen above the bar; touch devices save through the share sheet when they can.
 */
export function PhotoMode() {
  const gl = useThree((s) => s.gl)
  const want = useRef(false)
  /** Set while the frame preview is narrower than the canvas, so the saved print matches it. */
  const cropWindow = useRef<Element | null>(null)
  const deliver = useRef<(blob: Blob) => void>(() => {})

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
    leftMark.textContent = '冬 · Fuyu Market'
    Object.assign(leftMark.style, {
      position: 'absolute',
      left: '2px',
      bottom: '-44px',
      fontFamily: SERIF_FONT,
      fontStyle: 'italic',
      fontSize: '14px',
      color: P.woodDark,
      opacity: '0.9',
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
    pauseBtn.addEventListener('click', (e) => {
      const w = useWorld.getState()
      w.setPhotoPaused(!w.photoPaused)
      blurOnPointer(e, pauseBtn)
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
    tiltSlider.addEventListener('pointercancel', () => tiltSlider.blur())
    tiltWrap.append(tiltTitle, tiltSlider, tiltVal)
    bar.appendChild(tiltWrap)

    // 3. Postcard frame toggle
    const postcardBtn = document.createElement('button')
    postcardBtn.type = 'button'
    postcardBtn.textContent = 'Postcard frame'
    postcardBtn.addEventListener('click', (e) => {
      const w = useWorld.getState()
      w.setPhotoPostcardFrame(!w.photoPostcardFrame)
      blurOnPointer(e, postcardBtn)
    })
    bar.appendChild(postcardBtn)

    // 4. Save PNG
    const saveBtn = document.createElement('button')
    saveBtn.type = 'button'
    const saveLabel = document.createElement('span')
    saveLabel.textContent = 'Save'
    saveLabel.setAttribute('aria-live', 'polite')
    saveBtn.append(saveLabel, makeKbd('Enter'))
    saveBtn.addEventListener('click', (e) => {
      blurOnPointer(e, saveBtn)
      // a photo waiting for a fresh tap (see deliver): share it from inside this gesture
      if (pending) share(pending, false)
      else if (!sharing) want.current = true
    })
    bar.appendChild(saveBtn)

    // 5. Back
    const backBtn = document.createElement('button')
    backBtn.type = 'button'
    const backLabel = document.createElement('span')
    backLabel.textContent = 'Back'
    backBtn.append(backLabel, makeKbd('Esc'))
    backBtn.addEventListener('click', (e) => {
      useWorld.getState().setPhoto(false)
      blurOnPointer(e, backBtn)
    })
    bar.appendChild(backBtn)

    document.body.appendChild(bar)

    // touch layout only: a corner Exit, since phones have no Esc
    const exitBtn = document.createElement('button')
    exitBtn.type = 'button'
    exitBtn.textContent = '✕ Exit'
    exitBtn.setAttribute('aria-label', 'Exit photo mode')
    exitBtn.addEventListener('click', () => {
      useWorld.getState().setPhoto(false)
    })
    document.body.appendChild(exitBtn)

    const compactMq = window.matchMedia(COMPACT_QUERY)
    const coarseMq = window.matchMedia(COARSE_QUERY)

    // ---- saving ----
    let pending: File | null = null
    let sharing = false
    /** Non-zero while the Save button reads "Saved". */
    let savedTimer = 0

    const flashSaved = () => {
      window.clearTimeout(savedTimer)
      savedTimer = window.setTimeout(() => {
        savedTimer = 0
        sync(useWorld.getState())
      }, SAVED_MS)
      sync(useWorld.getState())
    }

    const share = (file: File, mayRetry: boolean) => {
      pending = null
      sharing = true
      navigator
        .share({ files: [file] })
        .then(flashSaved)
        .catch((err: unknown) => {
          const name = err instanceof Error ? err.name : ''
          if (name === 'AbortError') return // the visitor closed the share sheet
          // the tap that took the photo has expired: ask for one more
          if (name === 'NotAllowedError' && mayRetry) pending = file
          else {
            download(file, file.name)
            flashSaved()
          }
        })
        .finally(() => {
          sharing = false
          sync(useWorld.getState())
        })
      sync(useWorld.getState())
    }

    deliver.current = (blob) => {
      const name = `hako-window-${new Date().toISOString().replace(/[:.]/g, '-')}.png`
      if (coarseMq.matches && typeof navigator.share === 'function') {
        const file = new File([blob], name, { type: 'image/png' })
        if (navigator.canShare?.({ files: [file] })) {
          share(file, true)
          return
        }
      }
      download(blob, name)
      flashSaved()
    }

    // ---- layout ----
    const styleTouchButton = (btn: HTMLButtonElement, area: string) => {
      Object.assign(btn.style, {
        gridArea: area,
        minWidth: '44px',
        minHeight: '48px',
        padding: '4px 8px',
        fontSize: '17px',
        justifyContent: 'center',
        touchAction: 'manipulation',
        userSelect: 'none',
        webkitUserSelect: 'none',
      })
    }

    const layoutBar = (compact: boolean, wide: boolean) => {
      Object.assign(
        bar.style,
        compact
          ? {
              left: safe('left', 8),
              right: safe('right', 8),
              bottom: safe('bottom', 8),
              transform: 'none',
              margin: '0 auto',
              width: '',
              maxWidth: '640px',
              padding: wide ? '8px 16px' : '10px 12px',
              gridTemplateColumns: wide ? 'minmax(84px, auto) 1fr minmax(84px, auto) minmax(140px, auto)' : '1fr 1.5fr 1fr',
              gridTemplateAreas: wide ? '"pause tilt frame save"' : '"tilt tilt tilt" "pause save frame"',
              alignItems: 'center',
              gap: '8px',
              boxSizing: 'border-box',
            }
          : {
              left: '50%',
              right: '',
              bottom: '16px',
              transform: 'translateX(-50%)',
              margin: '',
              width: 'max-content', // left: 50% would cap shrink-to-fit at half the window and wrap the bar
              maxWidth: 'calc(100vw - 24px)',
              padding: '7px 14px',
              gridTemplateColumns: '',
              gridTemplateAreas: '',
              alignItems: 'center',
              gap: '10px',
              boxSizing: '',
            },
      )
      for (const k of bar.querySelectorAll('kbd')) k.style.display = compact ? 'none' : ''
      Object.assign(tiltWrap.style, { gridArea: compact ? 'tilt' : '', minHeight: compact ? '44px' : '', minWidth: compact ? '0' : '' })
      Object.assign(tiltSlider.style, {
        width: compact ? '100%' : '86px',
        height: compact ? '44px' : '',
        flex: compact ? '1' : '',
        minWidth: compact ? '0' : '',
        margin: compact ? '0' : '',
      })
      backBtn.style.display = compact ? 'none' : 'inline-flex'
    }

    /** The preview frame; on touch screens its bottom margin also holds the control bar. */
    const layoutFrame = (compact: boolean) => {
      if (!compact) {
        Object.assign(frame.style, {
          borderTopWidth: 'clamp(14px, 2.2vw, 26px)',
          borderLeftWidth: 'clamp(14px, 2.2vw, 26px)',
          borderRightWidth: 'clamp(14px, 2.2vw, 26px)',
          borderBottomWidth: 'clamp(58px, 8.5vh, 76px)',
        })
        leftMark.style.left = stamp.style.right = '2px'
        leftMark.style.bottom = '-44px'
        stamp.style.bottom = '-46px'
        return
      }
      const caption = window.innerHeight < 500 ? 36 : 52
      const barZone = Math.ceil(window.innerHeight - bar.getBoundingClientRect().top) + 2
      Object.assign(frame.style, {
        borderTopWidth: safe('top', 14),
        borderLeftWidth: safe('left', 14),
        borderRightWidth: safe('right', 14),
        borderBottomWidth: `${barZone + caption}px`,
      })
      leftMark.style.left = stamp.style.right = '2px'
      leftMark.style.bottom = `-${Math.round(caption / 2) + 9}px`
      stamp.style.bottom = `-${Math.round(caption / 2) + 11}px`
    }

    const sync = (s: ReturnType<typeof useWorld.getState>) => {
      const compact = compactMq.matches
      const framed = s.photo && s.photoPostcardFrame
      if (!s.photo) pending = null

      bar.style.display = s.photo ? (compact ? 'grid' : 'flex') : 'none'
      frame.style.display = framed ? 'block' : 'none'

      pauseBtn.setAttribute('aria-pressed', String(s.photoPaused))
      pauseLabel.textContent = s.photoPaused ? 'Resume' : 'Pause'
      styleControlButton(pauseBtn, s.photoPaused)

      tiltSlider.value = String(s.photoTiltShift)
      tiltVal.textContent = `${s.photoTiltShift.toFixed(1)}×`

      postcardBtn.textContent = compact ? 'Frame' : 'Postcard frame'
      postcardBtn.setAttribute('aria-label', 'Postcard frame')
      postcardBtn.setAttribute('aria-pressed', String(s.photoPostcardFrame))
      styleControlButton(postcardBtn, s.photoPostcardFrame)

      saveLabel.textContent = savedTimer ? 'Saved' : pending ? 'Share photo' : compact ? 'Save photo' : 'Save'
      styleControlButton(saveBtn, false)
      Object.assign(saveBtn.style, { background: P.tangerine, borderColor: P.clayDeep, color: P.galleryFloor })
      styleControlButton(backBtn, false)
      styleControlButton(exitBtn, false)

      const wide = window.innerWidth >= 560
      layoutBar(compact, wide)
      if (compact) {
        styleTouchButton(pauseBtn, 'pause')
        styleTouchButton(postcardBtn, 'frame')
        styleTouchButton(saveBtn, 'save')
        Object.assign(saveBtn.style, { minHeight: wide ? '48px' : '56px', fontSize: '20px', borderWidth: '3px' })
        styleTouchButton(exitBtn, '')
        Object.assign(exitBtn.style, {
          position: 'fixed',
          top: safe('top', 10),
          right: safe('right', 10),
          padding: '4px 16px',
          zIndex: '10',
          pointerEvents: 'auto',
          boxShadow: `3px 4px 0 ${P.woodDark}`,
        })
      }
      exitBtn.style.display = s.photo && compact ? 'inline-flex' : 'none'

      if (s.photo) layoutFrame(compact)
      cropWindow.current = compact && framed ? innerRule : null
    }

    const relayout = () => sync(useWorld.getState())
    window.addEventListener('resize', relayout)
    compactMq.addEventListener('change', relayout)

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

    // this Escape only leaves photo mode: the camera must not also stop following
    const leave = (e: KeyboardEvent) => {
      // immediate: the tour also listens on the window, and its Esc is another one
      e.stopImmediatePropagation()
      useWorld.getState().setPhoto(false)
    }

    // capture phase, so it runs before the camera's handler whatever the mount order
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      const w = useWorld.getState()
      const t = e.target as HTMLElement | null
      if (t?.closest?.('input, select, textarea, [contenteditable]')) {
        if (w.photo && e.code === 'Escape') leave(e)
        return
      }
      if (e.code === 'KeyP' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        w.setPhoto(!w.photo)
        return
      }
      if (!w.photo) return
      if (e.code === 'Escape') {
        leave(e)
      } else if (e.code === 'Space' && !t?.closest?.('button')) {
        e.preventDefault()
        w.setPhotoPaused(!w.photoPaused)
      } else if (e.code === 'Enter' && !t?.closest?.('button')) {
        e.preventDefault()
        want.current = true
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      unsub()
      window.removeEventListener('keydown', onKey, true)
      window.clearTimeout(savedTimer)
      window.removeEventListener('resize', relayout)
      compactMq.removeEventListener('change', relayout)
      deliver.current = () => {}
      exitBtn.remove()
      bar.remove()
      frame.remove()
    }
  }, [])

  // Runs after the composer (priority 1), so the drawing buffer still holds the finished frame.
  useFrame(() => {
    if (!want.current) return
    want.current = false
    const framed = useWorld.getState().photoPostcardFrame
    const crop = framed && cropWindow.current ? cropTo(gl.domElement, cropWindow.current) : undefined
    const outCanvas = framed ? renderPostcardCanvas(gl.domElement, crop) : gl.domElement
    outCanvas.toBlob((blob) => {
      if (blob) deliver.current(blob)
    }, 'image/png')
  }, 2)

  return null
}
