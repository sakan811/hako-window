import * as THREE from 'three'

const SHOW = 20
const FULL = 12

/** Zoom below which the display case's camera-side glass fades in (above it the panes would sit between the camera and the model). */
export let CASE_ZOOM_SHOW = SHOW
/** Zoom at which the camera-side glass is fully shown and the camera frames the whole case. */
export let CASE_ZOOM_FULL = FULL

/**
 * Small (phone) viewports have to zoom further out to see the whole case, so both thresholds shrink with it (1 = desktop).
 * CameraRig calls this when the viewport changes; importers see the new values through the live bindings.
 */
export function setCaseZoomScale(k: number) {
  CASE_ZOOM_SHOW = SHOW * k
  CASE_ZOOM_FULL = FULL * k
}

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
