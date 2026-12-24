import { InstancedMesh, MathUtils, Mesh, OrthographicCamera, Points, Vector3, type Camera, type Object3D, type Scene } from 'three'
import { EffectAttribute, FXAAEffect, type BloomEffect, type NormalPass } from 'postprocessing'
import { useFrame, useThree } from '@react-three/fiber'
import { forwardRef, lazy, Suspense, type ComponentType, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { Bloom, EffectComposer, EffectComposerContext } from '@react-three/postprocessing'
import { batches } from '../core/batches'
import { quality } from '../core/quality'
import { rabbit } from '../core/rabbit'
import { PencilEffect } from './pencilEffect'
import { useWorld } from '../core/store'

/** Parts smaller across than this many pen strokes are left out of the outline normals (they keep their depth and colour edges). */
const SMALL_STROKES = 3
/** Metres: parts bigger than this are never checked. */
const SMALL_MAX = 1.5

/** Scale of the largest instance, kept until the instances move (`version`) or their number changes. */
const instanceScales = new WeakMap<InstancedMesh, { version: number; count: number; scale: number }>()

function largestInstance(o: InstancedMesh): number {
  const { version, array } = o.instanceMatrix
  let seen = instanceScales.get(o)
  if (!seen) instanceScales.set(o, (seen = { version: -1, count: -1, scale: 0 }))
  if (seen.version !== version || seen.count !== o.count) {
    let max = 0
    for (let i = 0; i < o.count * 16; i += 16)
      for (let c = i; c < i + 12; c += 4) max = Math.max(max, array[c]! ** 2 + array[c + 1]! ** 2 + array[c + 2]! ** 2)
    seen.version = version
    seen.count = o.count
    seen.scale = Math.sqrt(max)
  }
  return seen.scale
}

/** Metres across, at its scale right now. Of an instanced mesh: its largest instance. */
function sizeNow(o: Mesh): number {
  if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
  const d = 2 * (o.geometry.boundingSphere?.radius ?? Infinity) * o.matrixWorld.getMaxScaleOnAxis()
  return o instanceof InstancedMesh ? d * largestInstance(o) : d
}

/**
 * The normal pass's override material draws every THREE.Points as solid squares (it ignores the sprite map),
 * and the Sobel outline then traces them. Hide points for that pass only, plus anything tagged
 * `userData.noNormalPass` (the display case's glass and backdrop would otherwise cover the whole map
 * in that buffer) and parts too small to carry an outline (SMALL_STROKES; an instanced mesh counts by its largest instance). `userData.normalPassOnly` meshes (the merged
 * props of scenery/StaticBatch.tsx) show in this pass alone. The pass also reuses the main pass's
 * world matrices instead of walking the scene again. Returns an undo function.
 */
function trimNormalPass(pass: NormalPass, scene: Scene, camera: Camera, view: () => { height: number; dpr: number }) {
  const original = pass.render.bind(pass)
  // cache matching nodes and only re-scan periodically or when top-level children change, avoiding a full scene.traverse() every frame
  const tracked: Object3D[] = []
  const only: { o: Mesh; d: number }[] = []
  const small: { o: Mesh; d: number }[] = []
  const hidden: Object3D[] = []
  const hide = (o: Object3D) => {
    if (!o.visible) return
    o.visible = false
    hidden.push(o)
  }
  let frame = 0
  let lastCount = -1
  let lastBatch = -1
  let lastChild: Object3D | undefined
  const collect = (o: Object3D) => {
    if (o instanceof Points || o.userData.noNormalPass === true) tracked.push(o)
    else if (o.userData.normalPassOnly === true) only.push({ o: o as Mesh, d: sizeNow(o as Mesh) })
    // (a frozen world matrix marks an original that StaticBatch has merged: never drawn)
    else if (o instanceof Mesh && o.children.length === 0 && o.matrixWorldAutoUpdate) {
      const d = sizeNow(o)
      if (d < SMALL_MAX) small.push({ o, d })
    }
  }
  pass.render = (...args: Parameters<typeof original>) => {
    // rooms swap parts of the scene behind the loading card, so look more often then
    // (the last child is compared too: people's bodies come and go, and one in for one out keeps the count)
    const due = frame++ % (rabbit.phase === 'steady' ? 120 : 10) === 0
    if (due || batches.version !== lastBatch || scene.children.length !== lastCount || scene.children.at(-1) !== lastChild) {
      lastBatch = batches.version
      tracked.length = 0
      only.length = 0
      small.length = 0
      scene.traverse(collect)
      small.sort((a, b) => a.d - b.d)
      lastCount = scene.children.length
      lastChild = scene.children.at(-1)
    }
    hidden.length = 0
    for (let i = 0; i < tracked.length; i++) hide(tracked[i]!)
    // SMALL_STROKES pen strokes (`px` in pencilEffect.ts, in device pixels) in metres
    const { height, dpr } = view()
    const px = MathUtils.clamp((height * dpr) / 720, 0.75, 3) / dpr
    const limit = camera instanceof OrthographicCamera ? (SMALL_STROKES * px) / camera.zoom : 0
    for (let i = 0; i < small.length && small[i]!.d < limit; i++) {
      const o = small[i]!.o
      // a puff of smoke or a crate being loaded may have grown since the last look
      if (o.visible && sizeNow(o) < limit) hide(o)
    }
    for (let i = 0; i < only.length; i++) only[i]!.o.visible = only[i]!.d >= limit
    // the main pass has just updated every world matrix, and nothing moved since
    const auto = scene.matrixWorldAutoUpdate
    scene.matrixWorldAutoUpdate = false
    try {
      original(...args)
    } finally {
      scene.matrixWorldAutoUpdate = auto
      for (let i = 0; i < hidden.length; i++) hidden[i]!.visible = true
      for (let i = 0; i < only.length; i++) only[i]!.o.visible = false
    }
  }
  return () => {
    pass.render = original
  }
}

// Zoom tuning for the pencil shader: crisp & subtle at whole-case zoom (<= 16), balanced at mid-market (~22..55),
// and slightly richer hand-tinted storybook plates at close-up / interior zoom (>= 60).
const ZOOM_CASE = 16
const ZOOM_MID = 30
const ZOOM_CLOSE_START = 50
const ZOOM_CLOSE_END = 85

const OUTLINE_CASE = 0.55
const OUTLINE_MID = 0.85
const OUTLINE_CLOSE = 0.94

const OUTLINE_SCALE_CASE = 0.74
const OUTLINE_SCALE_MID = 1
const OUTLINE_SCALE_CLOSE = 1.18

const GRAIN_CASE = 0.3
const GRAIN_MID = 0.6
const GRAIN_CLOSE = 0.78

const HATCH_CASE = 0.26
const HATCH_MID = 0.45
const HATCH_CLOSE = 0.52

// Miniature depth of field by zoom: off at the whole-case view (case edges and plinth stay crisp), gentle at the
// default zoom 38, stronger in close-ups. The sharp band is a share of the visible height, so it scales with zoom.
const DOF_ZOOM_OFF = 20
const DOF_ZOOM_DEFAULT = 38
const DOF_ZOOM_CLOSE = 90
const DOF_AT_DEFAULT = 0.45
const DOF_AT_CLOSE = 1
/** Least blur in photo mode at 1x, so the Focus blur slider does something at the wide opening views too. */
const DOF_PHOTO_MIN = 0.22
/** sharp depth either side of the focus, as a share of the half visible height (orthographic world units) */
const DOF_RANGE = 0.6
// Screen-space tilt-shift band (soft top and bottom of the frame): full when the whole case is framed, gone by the
// default zoom. Off at quality tier 0 and on touch devices, half at tier 1, full at tier 2.
const BAND_ZOOM_FULL = 16
const BAND_ZOOM_OFF = 34
const BAND_TIER = [0, 0.5, 1] as const
const COARSE = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
const _focusV = new Vector3()

/**
 * FXAA over the finished drawing. postprocessing does not mark its own FXAA as a convolution, so the composer would merge
 * it into the pencil pass, where it reads the undrawn scene and paints over the outlines and bloom. The flag, on
 * this effect and on PencilEffect (the composer splits between two convolutions), gives it its own pass.
 */
class DrawingFxaa extends FXAAEffect {
  constructor() {
    super()
    this.setAttributes(EffectAttribute.CONVOLUTION)
    // the default 0.03 is as bright as the ink itself in this linear buffer, so night outlines were skipped
    this.minEdgeThreshold = 0.006
  }
}

function DrawingFxaaPass() {
  const effect = useMemo(() => new DrawingFxaa(), [])
  useEffect(() => () => effect.dispose(), [effect])
  return <primitive object={effect} />
}

/** React wrapper for PencilEffect. The effect instance is created once per mount. */
const PencilEffectPass = forwardRef<PencilEffect>(function PencilEffectPass(_props, ref) {
  const { normalPass } = useContext(EffectComposerContext)
  const effect = useMemo(() => new PencilEffect(), [])
  useImperativeHandle(ref, () => effect, [effect])
  useEffect(() => {
    effect.setNormalBuffer(normalPass?.texture ?? null)
  }, [effect, normalPass])
  useEffect(() => () => effect.dispose(), [effect])

  useFrame(({ camera, size }) => {
    const z = camera.zoom
    const mid = MathUtils.smoothstep(z, ZOOM_CASE, ZOOM_MID)
    const close = MathUtils.smoothstep(z, ZOOM_CLOSE_START, ZOOM_CLOSE_END)
    effect.setZoomStyle(
      MathUtils.lerp(MathUtils.lerp(OUTLINE_CASE, OUTLINE_MID, mid), OUTLINE_CLOSE, close),
      MathUtils.lerp(MathUtils.lerp(OUTLINE_SCALE_CASE, OUTLINE_SCALE_MID, mid), OUTLINE_SCALE_CLOSE, close),
      MathUtils.lerp(MathUtils.lerp(GRAIN_CASE, GRAIN_MID, mid), GRAIN_CLOSE, close),
      MathUtils.lerp(MathUtils.lerp(HATCH_CASE, HATCH_MID, mid), HATCH_CLOSE, close),
    )

    const w = useWorld.getState()
    const bandTier = COARSE ? 0 : (BAND_TIER[quality.level] ?? 0)
    const bandZoom = 1 - MathUtils.smoothstep(z, BAND_ZOOM_FULL, BAND_ZOOM_OFF)
    effect.setBand(w.photo ? bandTier * bandZoom * Math.min(1, w.photoTiltShift) : bandTier * bandZoom)
    const baseTilt =
      z <= DOF_ZOOM_DEFAULT
        ? DOF_AT_DEFAULT * MathUtils.smoothstep(z, DOF_ZOOM_OFF, DOF_ZOOM_DEFAULT)
        : DOF_AT_DEFAULT + (DOF_AT_CLOSE - DOF_AT_DEFAULT) * MathUtils.smoothstep(z, DOF_ZOOM_DEFAULT, DOF_ZOOM_CLOSE)
    const k = w.photo ? Math.max(baseTilt, DOF_PHOTO_MIN) * w.photoTiltShift : baseTilt
    if (k <= 0.001) {
      effect.setFocus(0, 1e4, 0)
      return
    }
    const f = w.focus
    camera.updateMatrixWorld()
    _focusV.set(f.x, 0, f.z).applyMatrix4(camera.matrixWorldInverse)
    const halfH = camera instanceof OrthographicCamera ? (camera.top - camera.bottom) / 2 / z : size.height / 2 / z
    effect.setFocus(_focusV.z, halfH * DOF_RANGE, k)
  })

  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const get = useThree((s) => s.get)
  useEffect(
    () =>
      normalPass
        ? trimNormalPass(normalPass, scene, camera, () => {
            const { size, viewport } = get()
            return { height: size.height, dpr: viewport.dpr }
          })
        : undefined,
    [normalPass, scene, camera, get],
  )
  return <primitive object={effect} />
})

// Bloom strength by camera zoom. Bloom spreads over a share of the screen, so a lamp that fills 3x more pixels
// when zoomed in throws 3x the glare: at close-up zooms a pendant lamp or a passing wheel bulb turned into a white
// flash. Ease the intensity down from the overview to the close-up.
const BLOOM_FAR = 1.5
const BLOOM_NEAR = 0.55
const BLOOM_ZOOM_FROM = 45
const BLOOM_ZOOM_TO = 110

function useZoomedBloom() {
  const ref = useRef<BloomEffect>(null)
  useFrame(({ camera }) => {
    const b = ref.current
    if (!b) return
    const k = MathUtils.smoothstep(camera.zoom, BLOOM_ZOOM_FROM, BLOOM_ZOOM_TO)
    b.intensity = BLOOM_FAR + (BLOOM_NEAR - BLOOM_FAR) * k
  })
  return ref
}

// Corner shading (AoPass.tsx) loads by itself, and never on touch screens. Low tiers on a desktop only switch it off.
// It is only a finish, so if the chunk fails to load the picture simply goes without.
const loadAo = (): Promise<{ default: ComponentType<{ enabled: boolean }> }> => import('./AoPass').catch(() => ({ default: () => null }))
const AoPass = lazy(loadAo)
if (!COARSE) void loadAo() // fetch it alongside the scene, not after it

export function PencilEffects({ multisampling = 4 }: { multisampling?: number }) {
  const bloom = useZoomedBloom()
  const shaded = multisampling > 0
  // once drawn it stays, only switched off: building its shaders again would stutter each time the tier climbs back
  const [keepAo, setKeepAo] = useState(shaded)
  if (shaded && !keepAo) setKeepAo(true)
  return (
    <EffectComposer enableNormalPass stencilBuffer multisampling={multisampling}>
      {keepAo ? (
        <Suspense fallback={null}>
          <AoPass enabled={shaded} />
        </Suspense>
      ) : (
        <></>
      )}
      <Bloom ref={bloom} luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur intensity={BLOOM_FAR} radius={0.6} />
      <PencilEffectPass />
      {/* no MSAA on phones and low tiers: one cheap pass over the finished drawing smooths the stair steps instead */}
      {multisampling === 0 ? <DrawingFxaaPass /> : <></>}
    </EffectComposer>
  )
}
