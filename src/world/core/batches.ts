/** `?batch=off` (dev only) draws every prop and body part on its own: the scene audits measure props one by one. */
export const BATCH_OFF = import.meta.env.DEV && new URLSearchParams(window.location.search).get('batch') === 'off'

/**
 * `userData` for a group that moves or drops as a whole (a ride's wheel, a building's roof): scenery/StaticBatch.tsx merges
 * what is inside it, in the group's own space, so the group can still be moved. What moves inside it needs its own mark.
 */
export const RIGID = { rigid: true }
/** `userData` for a part that moves by itself: scenery/StaticBatch.tsx leaves it alone. */
export const LIVE = { live: true }

/** Counts up each time scenery/StaticBatch.tsx merges a district, so fx/PencilEffects.tsx knows to look the scene over again. */
export const batches = { version: 0 }
