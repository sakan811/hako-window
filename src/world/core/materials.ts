import * as THREE from 'three'
import { P } from './palette'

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

/** Palette colour scaled to unit luminance, so it tints without darkening. */
function tint(hex: string): THREE.Color {
  const c = new THREE.Color(hex)
  const l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
  return c.multiplyScalar(1 / Math.max(l, 1e-4))
}

/**
 * Shared surface uniforms for every pencil() material (one object, so tuning here retunes the whole map).
 * - tooth: world-space colored-pencil grain + waxy streaks that stick to surfaces instead of the screen
 * - shadeCool / shadeWarm: hue-shifted toon ramp, shaded bands lean to P.night, lit bands to P.beige
 * - contact: darkening of walls where they meet the ground; dust: pale lift on raised upward faces
 */
export const pencilSurface = {
  uPmTooth: { value: 0.34 },
  uPmCool: { value: tint(P.night) },
  uPmWarm: { value: tint(P.beige) },
  uPmShadeCool: { value: 0.32 },
  uPmShadeWarm: { value: 0.22 },
  uPmContact: { value: 0.24 },
  uPmDust: { value: 0.08 },
}

const PM_VERT_PARS = /* glsl */ `
varying vec3 vPmWorld;
varying vec3 vPmWN;
`
const PM_VERT = /* glsl */ `
{
  vec4 pmWp = vec4(transformed, 1.0);
  mat3 pmM = mat3(modelMatrix);
  #ifdef USE_INSTANCING
    pmWp = instanceMatrix * pmWp;
    pmM = pmM * mat3(instanceMatrix);
  #endif
  vPmWorld = (modelMatrix * pmWp).xyz;
  vPmWN = normalize(pmM * objectNormal);
}
`
const PM_FRAG_PARS = /* glsl */ `
varying vec3 vPmWorld;
varying vec3 vPmWN;
uniform float uPmTooth;
uniform vec3 uPmCool;
uniform vec3 uPmWarm;
uniform float uPmShadeCool;
uniform float uPmShadeWarm;
uniform float uPmContact;
uniform float uPmDust;
float pmHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float pmNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(pmHash(i), pmHash(i + vec2(1.0, 0.0)), u.x), mix(pmHash(i + vec2(0.0, 1.0)), pmHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
// One plane of pencil tooth: long diagonal waxy streaks (~0.6 m x 6 cm) over fine paper grain (~10 cm).
float pmPlane(vec2 q, float seed) {
  vec2 r = vec2(0.8192 * q.x + 0.5736 * q.y, -0.5736 * q.x + 0.8192 * q.y);
  float streak = pmNoise(vec2(r.x * 1.7, r.y * 16.0) + seed);
  float grain = pmNoise(q * 9.0 + seed * 1.7);
  return 0.6 * streak + 0.4 * grain;
}
// Triplanar blend so the tooth wraps boxes, cylinders and characters without UVs.
float pmTooth(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  w /= (w.x + w.y + w.z + 1e-5);
  return pmPlane(p.zy, 3.1) * w.x + pmPlane(p.xz, 7.7) * w.y + pmPlane(p.xy, 1.3) * w.z;
}
float pmLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`
const PM_FRAG = /* glsl */ `
{
  vec3 pmN = normalize(vPmWN);
  // How lit this fragment is relative to its own albedo (≈0.1 in moon shadow, ≈0.45 fully moonlit).
  float pmLit = pmLum(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(pmLum(diffuseColor.rgb), 0.02);
  float pmT = smoothstep(0.1, 0.42, pmLit);
  vec3 pmCol = outgoingLight - totalEmissiveRadiance;
  // Hue-shifted ramp: shaded bands drift cool, lit bands drift warm, luminance kept.
  pmCol *= mix(vec3(1.0), uPmCool, (1.0 - pmT) * uPmShadeCool);
  pmCol *= mix(vec3(1.0), uPmWarm, pmT * uPmShadeWarm);
  // Pencil tooth in world space: paper specks show through the pigment.
  float pmTo = pmTooth(vPmWorld, pmN);
  pmCol *= mix(1.0, 0.8 + 0.4 * pmTo, uPmTooth);
  // Ground contact: side faces darken in the last ~40 cm above the ground.
  float pmSide = 1.0 - max(pmN.y, 0.0);
  pmCol *= 1.0 - uPmContact * pmSide * (1.0 - smoothstep(0.0, 0.4, vPmWorld.y));
  // Raised tops (roofs, counters, hats) get a pale dusting toward warm paper.
  float pmUp = smoothstep(0.6, 0.95, pmN.y) * smoothstep(0.3, 1.5, vPmWorld.y);
  pmCol = mix(pmCol, uPmWarm * pmLum(pmCol) * 1.15, pmUp * uPmDust);
  outgoingLight = pmCol + totalEmissiveRadiance;
}
`

/** Toon material with the shared pencil gradient and world-space pencil surface. Cached per color. */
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
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, pencilSurface)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${PM_VERT_PARS}`)
        .replace('#include <fog_vertex>', `#include <fog_vertex>\n${PM_VERT}`)
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${PM_FRAG_PARS}`)
        .replace('#include <opaque_fragment>', `${PM_FRAG}\n#include <opaque_fragment>`)
        // Subtle cool moonlight Fresnel rim so dark silhouettes read cleanly against the night.
        .replace(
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
