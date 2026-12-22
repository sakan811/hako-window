import { useContext, useLayoutEffect, useMemo } from 'react'
import { EffectComposerContext, useDispose } from '@react-three/postprocessing'
import { N8AOPostPass } from 'n8ao'
import { P } from '../core/palette'

// Corner shading (N8AO): tinted toward the night green, not black. Radius is in world units (1 unit = 1 m).
const AO_RADIUS = 1.4
const AO_INTENSITY = 3

/**
 * The corner shading pass, in a chunk of its own: touch screens never use it, and it is a sixth of the first load.
 * It takes n8ao directly, because the `N8AO` wrapper of @react-three/postprocessing would pull it into the main bundle.
 */
export default function AoPass({ enabled }: { enabled: boolean }) {
  const composer = useContext(EffectComposerContext)
  if (!composer) throw new Error('AoPass needs an EffectComposer around it')
  const { scene, camera, requestRebuild } = composer
  const pass = useMemo(() => {
    const p = new N8AOPostPass(scene, camera)
    const c = p.configuration
    c.halfRes = true
    c.aoRadius = AO_RADIUS
    c.distanceFalloff = 0.6
    c.intensity = AO_INTENSITY
    c.color.set(P.nightDeep)
    // transparent things would otherwise be drawn a second time every frame, just to keep them out of the shading
    p.autoDetectTransparency = false
    c.transparencyAware = false
    p.setQualityMode('Low')
    return p
  }, [scene, camera])
  useDispose(pass)
  // it arrives after the composer has listed its passes: have it look again (it keeps the order of the JSX)
  useLayoutEffect(() => {
    requestRebuild()
  }, [pass, requestRebuild])
  return <primitive object={pass} enabled={enabled} />
}
