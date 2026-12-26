import { season } from './season'

/**
 * Christmas mode: on by itself on 24 and 25 December, or by the settings switch (core/season.ts; dev: `?xmas=1`). The market is a
 * Christmas market all winter; only what belongs to these two days asks here (the opening hour, the daytime lights, the bells at
 * midnight, the moments of core/moments.ts in the guide).
 */
const christmas = season('christmasMode', 'xmas', [11, 24], [11, 25])

export const isChristmas = christmas.on
export const isChristmasDate = christmas.onCalendar
export const setChristmas = christmas.set
/** Whether the midnight just struck is Christmas midnight. */
export const isChristmasMidnight = christmas.midnight
