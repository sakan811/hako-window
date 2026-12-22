/** `?batch=off` (dev only) draws every prop and body part on its own: the scene audits measure props one by one. */
export const BATCH_OFF = import.meta.env.DEV && new URLSearchParams(window.location.search).get('batch') === 'off'

/** Counts up each time scenery/StaticBatch.tsx merges a district, so fx/PencilEffects.tsx knows to look the scene over again. */
export const batches = { version: 0 }
