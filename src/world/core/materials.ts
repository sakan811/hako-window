import * as THREE from 'three'

// Shared stepped gradient for a hand-shaded, colored-pencil toon look.
// 4 bands: deep shade, shade, mid, lit.
let _gradient: THREE.DataTexture | null = null
export function pencilGradient(): THREE.DataTexture {
  if (_gradient) return _gradient
  const data = new Uint8Array([90, 90, 90, 255, 150, 150, 150, 255, 210, 210, 210, 255, 255, 255, 255, 255])
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  _gradient = tex
  return tex
}

const cache = new Map<string, THREE.Material>()

/** Toon material with the shared pencil gradient. Cached per color. */
export function pencil(color: string, opts: { emissive?: string; emissiveIntensity?: number } = {}): THREE.MeshToonMaterial {
  const key = `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}`
  let m = cache.get(key) as THREE.MeshToonMaterial | undefined
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color,
      gradientMap: pencilGradient(),
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    })
    // Subtle cool moonlight Fresnel rim so dark silhouettes read cleanly against the night.
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
float pcRim = pow(1.0 - max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0), 3.0);
gl_FragColor.rgb += vec3(0.11, 0.14, 0.22) * pcRim * 0.28;`,
      )
    }
    cache.set(key, m)
  }
  return m
}

/** Unlit glowing material for bulbs, lanterns, windows. Picked up by bloom. */
export function glow(color: string, intensity = 2.5): THREE.MeshBasicMaterial {
  const key = `glow|${color}|${intensity}`
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false })
    cache.set(key, m)
  }
  return m
}
