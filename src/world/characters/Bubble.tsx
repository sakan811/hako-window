import * as THREE from 'three'
import { P } from '../core/palette'

const texCache = new Map<string, THREE.CanvasTexture>()
const matCache = new Map<string, THREE.MeshBasicMaterial>()

/** Round cream speech bubble with a single glyph, drawn once per glyph and shared. */
function glyphTexture(glyph: string): THREE.CanvasTexture {
  let tex = texCache.get(glyph)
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
    tex.colorSpace = THREE.SRGBColorSpace
    texCache.set(glyph, tex)
  }
  return tex
}

export const BARK_GLYPHS = ['♪', '♥', '…', '!'] as const

/** Shared material per glyph (4 total across all NPCs instead of one per person). */
export function bubbleMaterial(glyph: string): THREE.MeshBasicMaterial {
  let mat = matCache.get(glyph)
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({ map: glyphTexture(glyph), transparent: true, toneMapped: false, depthWrite: false })
    matCache.set(glyph, mat)
  }
  return mat
}
