import { isChristmasDate, setChristmas } from './christmas'
import { season } from './season'
import { useSettings } from './settings'

/**
 * New Year mode: on by itself on 31 December and 1 January, or by the settings switch (core/season.ts; dev: `?newyear=1`). The lights
 * stay on all day, the last minute before midnight is counted down (core/events.ts `stepCountdown`), and midnight sets off the
 * 'new-year' beat. Where both modes are on, midnight is New Year's.
 */
const newYear = season('newYearMode', 'newyear', [11, 31], [0, 1])

/** A New Year's night the visitor started from the guide: it is New Year until they move the clock again, whatever the date and the mode. */
let night = false
export const beginNewYearNight = (): void => {
  night = true
}
export const leaveNewYearNight = (): void => {
  night = false
}

/** Whether such a night is on (not the mode, nor the date). */
export const isNewYearNight = (): boolean => night

export const isNewYear = (now?: Date): boolean => night || newYear.on(now)
export const isNewYearMidnight = (chosenHour: boolean, now?: Date): boolean => (night && chosenHour) || newYear.midnight(chosenHour, now)

// a switch left on from another day gives way to the feast the calendar has now
if (newYear.onCalendar() && useSettings.getState().christmasMode === 'on') setChristmas(false)
if (isChristmasDate() && useSettings.getState().newYearMode === 'on') newYear.set(false)

/** Only one of the two at a time: switching one on puts the other away. */
export function setNewYear(on: boolean): void {
  newYear.set(on)
  night = false
  if (on) setChristmas(false)
}
export function chooseChristmas(on: boolean): void {
  setChristmas(on)
  if (!on) return
  newYear.set(false)
  night = false
}

/** The year the countdown leads to: the next one, or in January the one that has just begun (a chosen hour can put the countdown on any day). */
export const yearBeginning = (now: Date = new Date()): number => now.getFullYear() + (now.getMonth() === 0 ? 0 : 1)

/** Hours since New Year's midnight on the visitor's calendar; below 0 in the old year. */
export const hoursIntoNewYear = (now: Date = new Date()): number => (now.getTime() - new Date(yearBeginning(now), 0, 1).getTime()) / 3.6e6
