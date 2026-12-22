import * as THREE from 'three'
import { smoothstep } from './math'
import { day, glowLevel } from './daycycle'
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

// Softer 8-step ramp for snow: same range, gentler band transitions.
let _softGradient: THREE.DataTexture | null = null
function softGradient(): THREE.DataTexture {
  if (_softGradient) return _softGradient
  const steps = [110, 140, 168, 194, 216, 234, 248, 255]
  const data = new Uint8Array(steps.flatMap((v) => [v, v, v, 255]))
  const tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat)
  tex.minFilter = THREE.NearestFilter
  tex.magFilter = THREE.NearestFilter
  tex.generateMipmaps = false
  tex.needsUpdate = true
  _softGradient = tex
  return tex
}

const cache = new Map<string, THREE.Material>()
const shared = new WeakSet<THREE.Material>()

/** Is this one of the cached pencil() / glow() materials themselves (not a clone with its own shader, such as wind sway)? */
export const isSharedMaterial = (m: THREE.Material): boolean => shared.has(m)

/**
 * Surface preset for pencil():
 * - default: the shared surface below
 * - snow: softer bands, cool shadows (P.waterLight), smoother tooth, sparse glints on lit tops
 * - foliage: dappled leaf stipple in world space (sway stays in scenery/windSway.ts)
 * - paper: wrap lighting, light bleeds into the shaded side with a warm glow-through; fibrous tooth
 */
export type PencilKind = 'default' | 'snow' | 'foliage' | 'paper'
const KIND_ID: Record<PencilKind, number> = { default: 0, snow: 1, foliage: 2, paper: 3 }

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
/** Fake warm point-light slots in the pencil surface pass (fx/WarmLights.tsx fills them with the nearest sources). */
export const PM_LIGHTS = 20

export const pencilSurface = {
  uPmTooth: { value: 0.34 },
  uPmCool: { value: tint(P.night) },
  uPmWarm: { value: tint(P.beige) },
  uPmShadeCool: { value: 0.32 },
  uPmShadeWarm: { value: 0.22 },
  uPmContact: { value: 0.24 },
  uPmDust: { value: 0.08 },
  uPmSnowCool: { value: tint(P.waterLight) },
  uPmSnowShade: { value: 0.45 },
  uPmGlint: { value: 0.14 },
  /** 0..1 how fully snow surfaces are covered (thin and patchy early in the evening, full later); see tickSnowCover */
  uPmSnowCover: { value: 1 },
  uPmLeaf: { value: 0.3 },
  /** how lit a surface is (reflected light over albedo) in full shade (x) and facing the key light (y) right now; see tickSurfaceLight */
  uPmLitRange: { value: new THREE.Vector2(0.1, 0.42) },
  /** moonlit rim strength: 1 at night, 0 by day */
  uPmRim: { value: 1 },
  uPmPaperWrap: { value: 0.4 },
  // warm light wash: xyz = position, w = reach (m); colour is pre-multiplied by strength (0 = slot off)
  uPmLightPos: { value: Array.from({ length: PM_LIGHTS }, () => new THREE.Vector4(0, -100, 0, 0.001)) },
  uPmLightCol: { value: Array.from({ length: PM_LIGHTS }, () => new THREE.Color(0, 0, 0)) },
  uPmLightN: { value: 0 },
  /** overall strength of the warm wash, relative to albedo */
  uPmLightK: { value: 1.1 },
  /** how much flat ground keeps of the wash (scenery/LightPools.tsx already paints warm pools there); raised tops keep 0.6 */
  uPmLightGround: { value: 0.35 },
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
uniform vec3 uPmSnowCool;
uniform float uPmSnowShade;
uniform float uPmGlint;
uniform float uPmSnowCover;
uniform float uPmLeaf;
uniform vec2 uPmLitRange;
uniform float uPmRim;
uniform float uPmPaperWrap;
#define PM_LIGHTS ${PM_LIGHTS}
uniform vec4 uPmLightPos[PM_LIGHTS];
uniform vec3 uPmLightCol[PM_LIGHTS];
uniform int uPmLightN;
uniform float uPmLightK;
uniform float uPmLightGround;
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
// Sum of the fake warm lights: (1 - d / r)^2 falloff with a wrapped N.L, so faces turned toward a lamp catch more
// and faces turned away (outside walls of a lit room, roofs above a lantern) catch nothing.
vec3 pmWarmLights(vec3 p, vec3 n) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < PM_LIGHTS; i++) {
    if (i >= uPmLightN) break;
    vec4 L = uPmLightPos[i];
    vec3 d = L.xyz - p;
    float d2 = dot(d, d);
    if (d2 >= L.w * L.w) continue;
    float dist = sqrt(d2);
    float f = 1.0 - dist / L.w;
    float wrap = clamp((dot(n, d / max(dist, 1e-3)) + 0.35) / 1.35, 0.0, 1.0);
    sum += uPmLightCol[i] * (f * f * wrap);
  }
  return sum;
}
`
const PM_FRAG = /* glsl */ `
{
  vec3 pmN = normalize(vPmWN);
  // How lit this fragment is relative to its own albedo, against the range the current sun or moon gives.
  float pmLit = pmLum(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) / max(pmLum(diffuseColor.rgb), 0.02);
  float pmT = smoothstep(uPmLitRange.x, uPmLitRange.y, pmLit);
  vec3 pmCol = outgoingLight - totalEmissiveRadiance;
  float pmToothK = uPmTooth;
  float pmDustK = uPmDust;
  #if PM_KIND == 3
    // Paper: wrap lighting, the shaded side is lifted and glows warm as if lit through the sheet.
    float pmWrapT = mix(pmT, 1.0, uPmPaperWrap);
    pmCol *= mix(1.0, 1.0 + 0.6 * uPmPaperWrap, 1.0 - pmT);
    pmCol += diffuseColor.rgb * uPmWarm * (1.0 - pmT) * 0.06;
    pmT = pmWrapT;
    pmToothK *= 1.25;
  #endif
  // Hue-shifted ramp: shaded bands drift cool, lit bands drift warm, luminance kept.
  #if PM_KIND == 1
    pmCol *= mix(vec3(1.0), uPmSnowCool, (1.0 - pmT) * uPmSnowShade);
    pmToothK *= 0.55;
    pmDustK = 0.0;
    // Thin early cover: patchy, slightly greyer snow that fills in as the evening goes on (no-op at cover 1).
    float pmThin = 1.0 - uPmSnowCover;
    float pmPatch = smoothstep(0.35, 0.75, pmNoise(vPmWorld.xz * 1.3 + vPmWorld.y * 2.1));
    pmCol *= 1.0 - pmThin * (0.1 + 0.16 * pmPatch);
    pmToothK += pmThin * 0.25;
  #else
    pmCol *= mix(vec3(1.0), uPmCool, (1.0 - pmT) * uPmShadeCool);
  #endif
  pmCol *= mix(vec3(1.0), uPmWarm, pmT * uPmShadeWarm);
  // Warm lamp wash, stepped like the toon ramp (with a little world-space jitter so band edges look hand-shaded).
  vec3 pmW = pmWarmLights(vPmWorld, pmN);
  float pmWl = pmLum(pmW);
  if (pmWl > 0.002) {
    float pmJit = (pmNoise(vPmWorld.xz * 5.0 + vPmWorld.y * 3.7) - 0.5) * 0.12;
    // steps are even in sqrt space, so the faint outer bands are finer than the bright core (0.06, 0.25, 0.56, 1)
    float pmWs = floor(sqrt(clamp(pmWl * (1.0 + pmJit * 2.5), 0.0, 1.2)) * 4.0 + 0.5) / 4.0;
    pmW *= pmWs * pmWs / pmWl;
    // up-facing surfaces keep less: flat ground (already pooled by LightPools) the least, raised tops (roofs under
    // a lantern string) a bit more, so the wash reads on walls, counters and figures rather than as blotches on tops
    float pmUpW = smoothstep(0.7, 0.95, pmN.y);
    float pmLow = 1.0 - smoothstep(0.15, 0.5, vPmWorld.y);
    pmCol += diffuseColor.rgb * pmW * uPmLightK * mix(1.0, mix(0.6, uPmLightGround, pmLow), pmUpW);
  }
  #if PM_KIND == 2
    // Foliage: blotchy dapple at two scales, like stippled leaf clusters.
    float pmLeafN = 0.65 * pmNoise(vPmWorld.xz * 2.6 + vPmWorld.y * 1.9) + 0.35 * pmNoise(vPmWorld.xy * 7.0 + vPmWorld.z * 3.1);
    pmCol *= mix(1.0, 0.7 + 0.6 * pmLeafN, uPmLeaf * 1.4);
    // Lift the shaded side toward its lit colour so conifers keep readable green, never past what the light allows.
    pmCol = mix(pmCol, diffuseColor.rgb * vec3(1.0, 1.08, 0.9) * min(0.85, uPmLitRange.y * 1.3), (1.0 - pmT) * 0.65);
    // Warm-cool ramp up the crown: sunlit-feeling tips, cooler base, plus a few paler leaf flecks.
    pmCol *= mix(vec3(0.94, 0.98, 1.02), vec3(1.08, 1.04, 0.92), smoothstep(0.2, 4.0, vPmWorld.y));
    pmCol += diffuseColor.rgb * step(0.78, pmNoise(vPmWorld.xz * 13.0 + vPmWorld.y * 9.0)) * 0.1 * min(1.0, uPmLitRange.y * 1.4);
    pmToothK *= 0.9;
    pmDustK = 0.0;
  #endif
  // Pencil tooth in world space: paper specks show through the pigment.
  float pmTo = pmTooth(vPmWorld, pmN);
  pmCol *= mix(1.0, 0.8 + 0.4 * pmTo, pmToothK);
  // Ground contact: side faces darken in the last ~40 cm above the ground.
  float pmSide = 1.0 - max(pmN.y, 0.0);
  pmCol *= 1.0 - uPmContact * pmSide * (1.0 - smoothstep(0.0, 0.4, vPmWorld.y));
  // Raised tops (roofs, counters, hats) get a pale dusting toward warm paper.
  float pmUp = smoothstep(0.6, 0.95, pmN.y) * smoothstep(0.3, 1.5, vPmWorld.y);
  pmCol = mix(pmCol, uPmWarm * pmLum(pmCol) * 1.15, pmUp * pmDustK);
  #if PM_KIND == 1
    // Snow glints: rare 3 cm specks, kept under the bloom threshold on lit, upward faces.
    vec2 pmGc = floor(vPmWorld.xz * 32.0 + vPmWorld.y * 7.0);
    float pmG = step(0.994, pmHash(pmGc)) * pmT * smoothstep(0.3, 0.8, pmN.y);
    pmCol += vec3(pmG * uPmGlint);
  #endif
  outgoingLight = pmCol + totalEmissiveRadiance;
}
`

/**
 * Inject the pencil surface pass into a toon shader. pencil() calls it; materials that clone a pencil()
 * material and set their own onBeforeCompile (wind sway) must call it first, or the clone loses the surface.
 */
export function applyPencilSurface(shader: THREE.WebGLProgramParametersWithUniforms, kind: PencilKind = 'default'): void {
  Object.assign(shader.uniforms, pencilSurface)
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${PM_VERT_PARS}`)
    .replace('#include <fog_vertex>', `#include <fog_vertex>\n${PM_VERT}`)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>\n#define PM_KIND ${KIND_ID[kind]}\n${PM_FRAG_PARS}`)
    .replace('#include <opaque_fragment>', `${PM_FRAG}\n#include <opaque_fragment>`)
    // Subtle cool moonlight Fresnel rim so dark silhouettes read cleanly against the night.
    .replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
float pcRim = pow(1.0 - max(normalize(vNormal).z, 0.0), 3.0); // orthographic camera: the view direction is always +z
gl_FragColor.rgb += vec3(0.11, 0.14, 0.22) * pcRim * 0.28 * uPmRim;`,
    )
}

/** The pencil preset a material was made with (kept in userData so clones still know it). */
export function pencilKind(m: THREE.Material): PencilKind | undefined {
  return m.userData.pencilKind as PencilKind | undefined
}

/** Toon material with the shared pencil gradient and world-space pencil surface. Cached per color and preset. */
export function pencil(
  color: string,
  opts: { emissive?: string; emissiveIntensity?: number; kind?: PencilKind } = {},
): THREE.MeshToonMaterial {
  const kind = opts.kind ?? 'default'
  const key = `${color}|${opts.emissive ?? ''}|${opts.emissiveIntensity ?? 0}|${kind}`
  let m = cache.get(key) as THREE.MeshToonMaterial | undefined
  if (!m) {
    m = new THREE.MeshToonMaterial({
      color,
      gradientMap: kind === 'snow' ? softGradient() : pencilGradient(),
      emissive: opts.emissive ?? 0,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    })
    m.userData.pencilKind = kind
    m.onBeforeCompile = (shader) => applyPencilSurface(shader, kind)
    m.customProgramCacheKey = () => `pencil_${kind}`
    cache.set(key, m)
    shared.add(m)
  }
  return m
}

let _painted: THREE.MeshToonMaterial | null = null
/** pencil() for a mesh that carries its colours per vertex (characters/mergeBody.ts). */
export function paintedPencil(): THREE.MeshToonMaterial {
  if (_painted) return _painted
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: pencilGradient() })
  m.userData.pencilKind = 'default'
  m.onBeforeCompile = (shader) => applyPencilSurface(shader)
  m.customProgramCacheKey = () => 'pencil_default'
  _painted = m
  return m
}

/**
 * Snow cover over the day: thin at the start of the evening, filling in through the night, full by morning, then
 * easing back toward the thin look through golden hour so the wrap into the next evening has no jump.
 * Writes one shared uniform; call once per frame after tickDay.
 */
export function tickSnowCover(): void {
  const u = day.u
  const full = u < 0.34 ? 0.45 + 0.55 * smoothstep(0, 0.34, u) : u < 0.83 ? 1 : 1 - 0.55 * smoothstep(0.83, 1, u)
  pencilSurface.uPmSnowCover.value = full
}

const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b

/** Tells the pencil surface how bright "in shade" and "facing the light" are right now. Call once per frame after tickDay. */
export function tickSurfaceLight(): void {
  const key = lum(day.key) * day.keyI
  const sky = lum(day.hemiSky) * day.hemiI + lum(day.ambient) * day.ambientI
  // the pencil gradient's darkest band keeps about a third of the key light; 1 / PI is three's diffuse term
  const shade = (sky * 0.8 + key * 0.35) / Math.PI
  pencilSurface.uPmLitRange.value.set(shade, Math.max(shade + 0.02, (sky + key) / Math.PI))
  pencilSurface.uPmRim.value = day.stars
}

/** Patches an unlit material so its colour follows the day / night cycle's lamp level (shared uniform uGlowLevel). */
export function applyGlowLevel(shader: THREE.WebGLProgramParametersWithUniforms): void {
  shader.uniforms.uGlowLevel = glowLevel
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uGlowLevel;')
    .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= uGlowLevel;')
}

/** Fire colours burn day and night; everything else is a lamp that switches off in daylight. */
const isFire = (color: string) => color === P.flame || color === P.ember

/**
 * Unlit glowing material for bulbs, lanterns, windows and fires. Picked up by bloom. It dims with the lamps by day unless
 * `always` is set (the default for the fire colours P.flame and P.ember).
 */
export function glow(color: string, intensity = 2.5, { always = isFire(color) }: { always?: boolean } = {}): THREE.MeshBasicMaterial {
  const key = `glow|${color}|${intensity}|${always}`
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false })
    if (!always) {
      m.userData.glowLevel = true
      m.onBeforeCompile = applyGlowLevel
      m.customProgramCacheKey = () => 'glowLevel'
    }
    cache.set(key, m)
    shared.add(m)
  }
  return m
}

/**
 * Soft additive light pool (a warm glow on the floor or table under a lamp, hearth or stove).
 * This is the one sanctioned exception to "use pencil() / glow()": it must be transparent,
 * additive and unlit (so it brightens what is under it and is not hatched by the pencil
 * shader), which neither preset can do. Pass the radial `map` texture, a P.* colour and the
 * opacity; `fog: false` is for the display-case pools that sit outside the scene fog.
 */
export function lightPoolMaterial(
  map: THREE.Texture | null,
  color: string,
  opacity: number,
  opts: { fog?: boolean } = {},
): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map,
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    ...(opts.fog === false ? { fog: false } : {}),
  })
}
