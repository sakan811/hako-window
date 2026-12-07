import * as THREE from 'three'

/** Zoom below which the display case's camera-side glass fades in (above it the panes would sit between the camera and the model). */
export const CASE_ZOOM_SHOW = 20
/** Zoom at which the camera-side glass is fully shown and the camera frames the whole case. */
export const CASE_ZOOM_FULL = 12

/** Marks a material so it only draws inside the display case (where its backdrop wrote stencil 1). */
export function insideCase<M extends THREE.Material>(m: M): M {
  m.stencilWrite = true
  m.stencilRef = 1
  m.stencilFunc = THREE.EqualStencilFunc
  m.stencilFail = THREE.KeepStencilOp
  m.stencilZFail = THREE.KeepStencilOp
  m.stencilZPass = THREE.KeepStencilOp
  return m
}
