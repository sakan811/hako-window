import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { P } from '../core/palette'

const cache = new Map<string, THREE.CanvasTexture>()

/** Round cream speech bubble with a single glyph, drawn once per glyph and shared. */
function glyphTexture(glyph: string): THREE.CanvasTexture {
  let tex = cache.get(glyph)
  if (!tex) {
    const c = document.createElement('canvas')
    c.width = 64
    c.height = 64
    const ctx = c.getContext('2d')
    if (ctx) {
      ctx.fillStyle = P.cream
      ctx.beginPath()
      ctx.arc(32, 32, 30, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = P.redDeep
      ctx.font = 'bold 38px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(glyph, 32, 35)
    }
    tex = new THREE.CanvasTexture(c)
    cache.set(glyph, tex)
  }
  return tex
}

export const BARK_GLYPHS = ['♪', '♥', '…', '!'] as const

/** Material for a bubble; swap `.map` with glyphTexture() to change the glyph. */
export function useBubbleMaterial(): THREE.MeshBasicMaterial {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: glyphTexture('♪'), transparent: true, toneMapped: false, depthWrite: false }),
    [],
  )
  useEffect(() => () => mat.dispose(), [mat])
  return mat
}

/** Switch a bubble material to another glyph. */
export function setGlyph(mat: THREE.MeshBasicMaterial, glyph: string): void {
  mat.map = glyphTexture(glyph)
}
