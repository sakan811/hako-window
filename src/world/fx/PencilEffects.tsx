import { forwardRef, useContext, useEffect, useImperativeHandle, useMemo } from 'react'
import { Bloom, EffectComposer, EffectComposerContext } from '@react-three/postprocessing'
import { PencilEffect } from './pencilEffect'

/** React wrapper for PencilEffect. The effect instance is created once per mount. */
const PencilEffectPass = forwardRef<PencilEffect>(function PencilEffectPass(_props, ref) {
  const { normalPass } = useContext(EffectComposerContext)
  const effect = useMemo(() => new PencilEffect(), [])
  useImperativeHandle(ref, () => effect, [effect])
  useEffect(() => {
    effect.setNormalBuffer(normalPass?.texture ?? null)
  }, [effect, normalPass])
  useEffect(() => () => effect.dispose(), [effect])
  return <primitive object={effect} />
})

export function PencilEffects({ multisampling = 4 }: { multisampling?: number }) {
  return (
    <EffectComposer enableNormalPass multisampling={multisampling}>
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} mipmapBlur intensity={1.2} radius={0.6} />
      <PencilEffectPass />
    </EffectComposer>
  )
}
