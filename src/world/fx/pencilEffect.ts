import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { Uniform } from 'three'
import { motion } from '../core/motion'
import type { Texture, WebGLRenderer, WebGLRenderTarget } from 'three'

// Post pass that turns the lit scene into a colored-pencil drawing:
// wobbly ink outlines (luminance + depth Sobel), paper grain, diagonal and
// cross hatching in shadows, a touch of desaturation, a soft vignette and a
// miniature depth of field around the camera focus (setFocus, driven by zoom).
// Built-ins provided by postprocessing: resolution, texelSize, time,
// cameraNear, cameraFar, readDepth(), getViewZ(). Our own names are prefixed
// with pc / uTime-style names so they do not collide with them.
const FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uOutline;
uniform float uOutlineScale;
uniform float uHatch;
uniform float uGrain;
uniform float uTilt;
uniform float uFocusZ;
uniform float uFocusRange;
uniform float uBand;
uniform sampler2D uNormalBuffer;
uniform float uHasNormal;

float pcHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float pcNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = pcHash(i);
  float b = pcHash(i + vec2(1.0, 0.0));
  float c = pcHash(i + vec2(0.0, 1.0));
  float d = pcHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float pcFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int k = 0; k < 4; k++) {
    v += a * pcNoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return v;
}

float pcLum(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

float pcViewZ(vec2 uv) {
  return getViewZ(readDepth(uv));
}

// Miniature focus: 0 within uFocusRange metres of view depth from the camera focus, 1 past 2.6x that.
float pcCoc(float vz) {
  return smoothstep(uFocusRange, uFocusRange * 2.6, abs(vz - uFocusZ));
}

// Depth-of-field blur for the tilt-shift miniature look: two staggered rings of 4 taps (8 total), each tap weighted
// by its own blur amount so a sharp, in-focus figure does not smear a halo into the blurred ground behind it.
vec3 pcFocusBlur(vec3 base, vec2 uv, float coc, float px) {
  float r = coc * uTilt * 4.5 * px;
  if (r < 0.4) return base;
  float cw = mix(1.0, 0.35, clamp((uTilt - 0.5) / 1.5, 0.0, 1.0));
  vec3 sum = base * cw;
  float wsum = cw;
  vec2 minUv = texelSize * 0.5;
  vec2 maxUv = vec2(1.0) - minUv;
  for (int k = 0; k < 8; k++) {
    float ring = k < 4 ? 1.0 : 0.5;
    float a = float(k) * 1.570796 + (k < 4 ? 0.0 : 0.785398);
    vec2 tuv = clamp(uv + vec2(cos(a), sin(a)) * texelSize * r * ring, minUv, maxUv);
    float w = 0.15 + 0.85 * pcCoc(pcViewZ(tuv));
    sum += texture2D(inputBuffer, tuv).rgb * w;
    wsum += w;
  }
  return mix(base, sum / wsum, clamp(coc * 1.2, 0.0, 1.0));
}

// Screen-space tilt-shift band: soft towards the top and bottom of the frame (8 taps in two staggered rings, so a
// snowflake smears into a soft dot and not a small X).
float pcBandCoc(vec2 uv) {
  return smoothstep(0.3, 0.5, abs(uv.y - 0.5)) * uBand;
}

vec3 pcBandBlur(vec3 base, vec2 uv, float bc, float px) {
  float r = bc * 3.5 * px;
  if (r < 0.4) return base;
  vec2 o = texelSize * r;
  vec3 sum = base;
  sum += texture2D(inputBuffer, uv + vec2(o.x, o.y)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(-o.x, o.y)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(o.x, -o.y)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(-o.x, -o.y)).rgb;
  vec2 h = o * 0.75;
  sum += texture2D(inputBuffer, uv + vec2(h.x, 0.0)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(-h.x, 0.0)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(0.0, h.y)).rgb;
  sum += texture2D(inputBuffer, uv + vec2(0.0, -h.y)).rgb;
  return mix(base, sum / 9.0, clamp(bc * 1.5, 0.0, 1.0) * 0.8);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  // Resolution-independent stroke size (about 1 px at 720p, grows with the canvas).
  float px = clamp(resolution.y / 720.0, 0.75, 3.0);
  float coc = uTilt > 0.001 ? pcCoc(pcViewZ(uv)) * step(depth, 0.99999) : 0.0;
  vec3 col = pcFocusBlur(inputColor.rgb, uv, coc, px);
  float bandC = uBand > 0.001 ? pcBandCoc(uv) : 0.0;
  if (bandC > 0.0) col = pcBandBlur(col, uv, bandC, px);
  float L = pcLum(col);
  vec2 d = texelSize * px;
  vec2 dEdge = d * uOutlineScale;
  vec2 dGeom = max(dEdge, texelSize);
  vec2 frag = uv * resolution;

  // Boiling wobble: the offset field changes every 0.6 s, but cross-fades between the old and new field instead of
  // snapping, so outlines drift like a hand redrawing them rather than flashing (hard 0.25 s jumps strobed at low fps).
  float tt = uTime / 0.6;
  float tq = floor(tt);
  float blend = smoothstep(0.0, 1.0, fract(tt));
  vec2 seed = vec2(pcHash(vec2(tq + 1.0, 3.1)), pcHash(vec2(tq + 1.0, 9.7))) * 250.0;
  vec2 seedPrev = vec2(pcHash(vec2(tq, 3.1)), pcHash(vec2(tq, 9.7))) * 250.0;
  vec2 wobBase = frag / (14.0 * px);
  vec2 wobNew = vec2(pcNoise(wobBase + seed), pcNoise(wobBase + seed + vec2(31.7, 11.1)));
  vec2 wobOld = vec2(pcNoise(wobBase + seedPrev), pcNoise(wobBase + seedPrev + vec2(31.7, 11.1)));
  vec2 wob = mix(wobOld, wobNew, blend) - 0.5;
  vec2 c = uv + wob * dEdge * 1.1;

  // Sobel on luminance (bloomed bulbs are excluded so they keep glowing).
  float tl = pcLum(texture2D(inputBuffer, c + vec2(-dEdge.x,  dEdge.y)).rgb);
  float tc = pcLum(texture2D(inputBuffer, c + vec2( 0.0,      dEdge.y)).rgb);
  float tr = pcLum(texture2D(inputBuffer, c + vec2( dEdge.x,  dEdge.y)).rgb);
  float ml = pcLum(texture2D(inputBuffer, c + vec2(-dEdge.x,  0.0)).rgb);
  float mr = pcLum(texture2D(inputBuffer, c + vec2( dEdge.x,  0.0)).rgb);
  float bl = pcLum(texture2D(inputBuffer, c + vec2(-dEdge.x, -dEdge.y)).rgb);
  float bc = pcLum(texture2D(inputBuffer, c + vec2( 0.0,     -dEdge.y)).rgb);
  float br = pcLum(texture2D(inputBuffer, c + vec2( dEdge.x, -dEdge.y)).rgb);
  float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
  float gy = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);
  float lumEdge = smoothstep(0.32, 0.8, length(vec2(gx, gy)));
  lumEdge *= 1.0 - smoothstep(0.7, 0.95, L);

  // Depth discontinuities (silhouettes), scaled by view distance so far backdrops stay clean.
  float zc = pcViewZ(c);
  float dz = max(
    max(abs(zc - pcViewZ(c + vec2(dGeom.x, 0.0))), abs(zc - pcViewZ(c - vec2(dGeom.x, 0.0)))),
    max(abs(zc - pcViewZ(c + vec2(0.0, dGeom.y))), abs(zc - pcViewZ(c - vec2(0.0, dGeom.y))))
  );
  float depthThresh = 0.25 + 0.012 * abs(zc);
  float depthEdge = smoothstep(depthThresh, depthThresh + 0.55, dz);

  // View-normal discontinuities (Moebius-style Sobel): catches internal creases, roof ridges and character contours
  // even when adjacent faces have similar luminance. Attenuated with distance and masked to foreground geometry.
  float fg = 1.0 - step(0.99999, depth);
  float normalEdge = 0.0;
  if (uHasNormal > 0.5 && fg > 0.5) {
    vec3 ntl = texture2D(uNormalBuffer, c + vec2(-dGeom.x,  dGeom.y)).rgb;
    vec3 ntc = texture2D(uNormalBuffer, c + vec2( 0.0,      dGeom.y)).rgb;
    vec3 ntr = texture2D(uNormalBuffer, c + vec2( dGeom.x,  dGeom.y)).rgb;
    vec3 nml = texture2D(uNormalBuffer, c + vec2(-dGeom.x,  0.0)).rgb;
    vec3 nmr = texture2D(uNormalBuffer, c + vec2( dGeom.x,  0.0)).rgb;
    vec3 nbl = texture2D(uNormalBuffer, c + vec2(-dGeom.x, -dGeom.y)).rgb;
    vec3 nbc = texture2D(uNormalBuffer, c + vec2( 0.0,     -dGeom.y)).rgb;
    vec3 nbr = texture2D(uNormalBuffer, c + vec2( dGeom.x, -dGeom.y)).rgb;
    vec3 ngx = (ntr + 2.0 * nmr + nbr) - (ntl + 2.0 * nml + nbl);
    vec3 ngy = (nbl + 2.0 * nbc + nbr) - (ntl + 2.0 * ntc + ntr);
    float nMag = sqrt(dot(ngx, ngx) + dot(ngy, ngy));
    float distFade = 1.0 / (1.0 + 0.012 * abs(zc));
    normalEdge = smoothstep(0.35, 0.9, nMag) * distFade * (1.0 - smoothstep(0.75, 0.98, L));
  }

  // Lines are not perfectly continuous: noise breaks them a little.
  float brk = 0.7 + 0.3 * mix(pcNoise(frag / (6.0 * px) + seedPrev), pcNoise(frag / (6.0 * px) + seed), blend);
  float edge = max(max(lumEdge, depthEdge), normalEdge * 0.85);
  // out-of-focus areas draw softer lines, so the depth of field reads in the line work too
  float outlineMask = clamp(edge * brk, 0.0, 1.0) * uOutline * (1.0 - clamp(0.45 * uTilt, 0.0, 0.7) * coc) * (1.0 - 0.5 * bandC);

  // Paper grain and warm paper tint, stronger in bright areas.
  float tooth = mix(pcFbm(frag / (2.6 * px)), pcNoise(frag / (0.9 * px)), 0.35);
  col *= mix(1.0, 0.86 + 0.24 * tooth, uGrain);
  vec3 paperTint = vec3(0.953, 0.914, 0.839);
  col *= mix(vec3(1.0), paperTint, smoothstep(0.15, 0.7, L) * uGrain);

  // Pencil hatching on shadowed geometry (not on the sky). Two directions.
  float spacing = 3.2 * px;

  // Colored-pencil tooth: soft directional streaks across every surface,
  // modulating brightness slightly (like waxy pigment on textured paper). Kept light: pencil() materials
  // already carry a world-space tooth, so this only adds a faint paper layer on top.
  vec2 r0 = vec2(0.8192 * frag.x + 0.5736 * frag.y, -0.5736 * frag.x + 0.8192 * frag.y);
  float streak = pcNoise(vec2(r0.x / (spacing * 14.0), r0.y / (spacing * 0.9)));
  col *= mix(1.0, 0.82 + 0.3 * streak, fg * (0.14 + 0.18 * uGrain));

  // Sparse hatching only in the deepest shadows. Skip contour gradient taps on lit/sky pixels.
  float dark1 = 1.0 - smoothstep(0.012, 0.075, L);
  if (dark1 > 0.001 && fg > 0.5 && uHatch > 0.001) {
    float dark2 = 1.0 - smoothstep(0.004, 0.03, L);
    vec2 wd = d * 5.0;
    vec2 g2 = vec2(
      pcLum(texture2D(inputBuffer, c + vec2(wd.x, 0.0)).rgb) - pcLum(texture2D(inputBuffer, c - vec2(wd.x, 0.0)).rgb),
      pcLum(texture2D(inputBuffer, c + vec2(0.0, wd.y)).rgb) - pcLum(texture2D(inputBuffer, c - vec2(0.0, wd.y)).rgb)
    );
    float gm = length(g2);
    vec2 t0 = vec2(0.8192, 0.5736);
    vec2 tang = gm > 1e-4 ? vec2(-g2.y, g2.x) / gm : t0;
    tang *= sign(dot(tang, t0) + 1e-5);
    vec2 sd = normalize(mix(t0, tang, smoothstep(0.03, 0.2, gm) * 0.8));
    vec2 rd = vec2(dot(frag, sd), dot(frag, vec2(-sd.y, sd.x)));

    float across1 = rd.y / spacing;
    float line1 = 1.0 - smoothstep(0.06, 0.16, abs(fract(across1) - 0.5));
    float dash1 = smoothstep(0.35, 0.65, pcNoise(vec2(rd.x / (spacing * 7.0), floor(across1) * 3.17)));
    float h1 = line1 * dash1 * dark1;

    float h2 = 0.0;
    if (dark2 > 0.001) {
      vec2 r2 = vec2(0.766 * frag.x - 0.6428 * frag.y, 0.6428 * frag.x + 0.766 * frag.y);
      float across2 = r2.y / (spacing * 1.15);
      float line2 = 1.0 - smoothstep(0.06, 0.16, abs(fract(across2) - 0.5));
      float dash2 = smoothstep(0.4, 0.7, pcNoise(vec2(r2.x / (spacing * 6.0), floor(across2) * 5.41)));
      h2 = line2 * dash2 * dark2;
    }

    float hatch = clamp(max(h1, h2 * 0.8) * uHatch, 0.0, 1.0);
    vec3 graphite = vec3(0.022, 0.027, 0.064);
    col = mix(col, graphite, hatch * 0.45);
  }

  // Ink outlines in dark brown-graphite. This buffer is linear, so every constant colour here is linear too.
  vec3 ink = vec3(0.043, 0.027, 0.023);
  col = mix(col, ink, outlineMask * 0.9);

  // Slightly desaturated, mildly posterised pastel grade with a warm lift on lit areas.
  col = mix(vec3(pcLum(col)), col, 0.84);
  // by brightness, in even steps to the eye: stepping each channel on its own turned the darks red, olive or black
  float pcGrey = max(pcLum(col), 1e-4);
  float pcStep = floor(sqrt(pcGrey) * 12.0 + 0.5) / 12.0;
  col *= mix(1.0, pcStep * pcStep / pcGrey, 0.2);
  col += col * vec3(0.08, 0.04, 0.0) * smoothstep(0.45, 0.9, L);

  // Pigment pools along edges (darker rim) and blacks are lifted to about P.gallery instead of pure dark.
  col *= 1.0 - 0.1 * edge * uOutline;
  col = max(col, vec3(0.012, 0.017, 0.015));

  // Soft vignette.
  vec2 vc = (uv - 0.5) * vec2(1.0, 0.85);
  col *= 1.0 - 0.38 * smoothstep(0.30, 0.85, length(vc) * 1.5);

  outputColor = vec4(col, inputColor.a);
}
`

export interface PencilEffectOptions {
  /** Ink outline strength, 0..1. */
  outline?: number
  /** Ink outline tap & wobble scale relative to base pixel size. */
  outlineScale?: number
  /** Hatching strength, 0..1. */
  hatch?: number
  /** Paper grain strength, 0..1. */
  grain?: number
  /** Miniature depth-of-field strength, 0..2 (PencilEffects.tsx drives it by zoom every frame via setFocus). */
  tilt?: number
}

export class PencilEffect extends Effect {
  private readonly timeUniform: Uniform<number>
  private readonly outlineUniform: Uniform<number>
  private readonly outlineScaleUniform: Uniform<number>
  private readonly hatchUniform: Uniform<number>
  private readonly grainUniform: Uniform<number>
  private readonly normalUniform: Uniform<Texture | null>
  private readonly hasNormalUniform: Uniform<number>
  private readonly tiltUniform: Uniform<number>
  private readonly focusZUniform: Uniform<number>
  private readonly focusRangeUniform: Uniform<number>
  private readonly bandUniform: Uniform<number>

  constructor({ outline = 0.85, outlineScale = 1, hatch = 0.45, grain = 0.6, tilt = 0 }: PencilEffectOptions = {}) {
    const uTime = new Uniform(0)
    const uOutline = new Uniform(outline)
    const uOutlineScale = new Uniform(outlineScale)
    const uHatch = new Uniform(hatch)
    const uGrain = new Uniform(grain)
    const uTilt = new Uniform(tilt)
    const uFocusZ = new Uniform(0)
    const uFocusRange = new Uniform(1e4)
    const uBand = new Uniform(0)
    const uNormalBuffer = new Uniform<Texture | null>(null)
    const uHasNormal = new Uniform(0)
    super('PencilEffect', FRAGMENT, {
      // convolution: it reads neighbouring pixels, and the flag keeps the FXAA that follows in a pass of its own
      attributes: EffectAttribute.DEPTH | EffectAttribute.CONVOLUTION,
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ['uTime', uTime],
        ['uOutline', uOutline],
        ['uOutlineScale', uOutlineScale],
        ['uHatch', uHatch],
        ['uGrain', uGrain],
        ['uTilt', uTilt],
        ['uFocusZ', uFocusZ],
        ['uFocusRange', uFocusRange],
        ['uBand', uBand],
        ['uNormalBuffer', uNormalBuffer],
        ['uHasNormal', uHasNormal],
      ]),
    })
    this.timeUniform = uTime
    this.outlineUniform = uOutline
    this.outlineScaleUniform = uOutlineScale
    this.hatchUniform = uHatch
    this.grainUniform = uGrain
    this.normalUniform = uNormalBuffer
    this.hasNormalUniform = uHasNormal
    this.tiltUniform = uTilt
    this.focusZUniform = uFocusZ
    this.focusRangeUniform = uFocusRange
    this.bandUniform = uBand
  }

  /** Tunes outline weight, outline thickness scale, paper grain, and shadow hatching for the current zoom level. */
  setZoomStyle(outline: number, outlineScale: number, grain: number, hatch: number): void {
    this.outlineUniform.value = outline
    this.outlineScaleUniform.value = outlineScale
    this.grainUniform.value = grain
    this.hatchUniform.value = hatch
  }

  /**
   * Depth of field around the camera focus: `viewZ` is the focus point's view-space z, `range` the depth (m) kept
   * sharp on either side of it, `strength` 0..2 (0 turns the blur off).
   */
  setFocus(viewZ: number, range: number, strength: number): void {
    this.focusZUniform.value = viewZ
    this.focusRangeUniform.value = Math.max(range, 0.01)
    this.tiltUniform.value = strength
  }

  /** Screen-space top/bottom tilt-shift blur strength, 0..1 (0 skips it entirely). */
  setBand(strength: number): void {
    this.bandUniform.value = strength
  }

  setNormalBuffer(texture: Texture | null): void {
    this.normalUniform.value = texture
    this.hasNormalUniform.value = texture ? 1 : 0
  }

  override update(_renderer: WebGLRenderer, _inputBuffer: WebGLRenderTarget, deltaTime = 0): void {
    if (!motion.reduced) this.timeUniform.value += deltaTime // calm motion: the outlines hold still
  }
}
