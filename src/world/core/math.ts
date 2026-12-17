/** Small shared number helpers. One copy each: import from here instead of redefining them per file. */

export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k

/** Hermite ease 0..1 -> 0..1. */
export const ease = (x: number): number => x * x * (3 - 2 * x)

/** GLSL-style smoothstep. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/** Eases v toward t by fraction k, snapping once close (cut-away fades, doors). */
export const easeTo = (v: number, t: number, k: number): number => {
  const n = v + (t - v) * k
  return Math.abs(t - n) < 0.003 ? t : n
}
