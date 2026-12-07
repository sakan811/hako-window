import { Points, type Object3D, type Scene } from 'three'
import type { NormalPass } from 'postprocessing'
import { useThree } from '@react-three/fiber'
import { forwardRef, useContext, useEffect, useImperativeHandle, useMemo } from 'react'
import { Bloom, EffectComposer, EffectComposerContext } from '@react-three/postprocessing'
import { PencilEffect } from './pencilEffect'

/**
 * The normal pass's override material draws every THREE.Points as solid squares (it ignores the sprite map),
 * and the Sobel outline then traces them. Hide points for that pass only, plus anything tagged
 * `userData.noNormalPass` (the display case's glass and backdrop would otherwise cover the whole map
 * in that buffer). Returns an undo function.
 */
function hidePointsDuringPass(pass: NormalPass, scene: Scene) {
  const original = pass.render.bind(pass)
  // reused every frame: no per-frame array or closure allocation
  const hidden: Object3D[] = []
  const hide = (o: Object3D) => {
    if ((o instanceof Points || o.userData.noNormalPass === true) && o.visible) {
      o.visible = false
      hidden.push(o)
    }
  }
  pass.render = (...args: Parameters<typeof original>) => {
    hidden.length = 0
    scene.traverse(hide)
    try {
      original(...args)
    } finally {
      for (const o of hidden) o.visible = true
    }
  }
  return () => {
    pass.render = original
  }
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

  const scene = useThree((s) => s.scene)
  useEffect(() => (normalPass ? hidePointsDuringPass(normalPass, scene) : undefined), [normalPass, scene])
  return <primitive object={effect} />
})

export function PencilEffects({ multisampling = 4 }: { multisampling?: number }) {
  return (
    <EffectComposer enableNormalPass stencilBuffer multisampling={multisampling}>
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur intensity={1.2} radius={0.6} />
      <PencilEffectPass />
    </EffectComposer>
  )
}
