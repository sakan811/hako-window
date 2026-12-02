/** Adaptive quality tier set by App's PerformanceMonitor: 0 low, 1 medium, 2 high. Read in frames. */
export const quality = { level: 2 }

/** Share of particles (snow, fireflies) drawn at each tier. */
export const PARTICLE_SHARE = [0.35, 0.65, 1] as const
