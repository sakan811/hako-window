# Guided tour

Read on demand. Core rules live in [`CLAUDE.md`](../../CLAUDE.md); keys are in [`README.md`](../../README.md).

`core/tour.ts` runs it, `core/tourStops.ts` is the itinerary, `ui/TourUi.tsx` and `ui/useTourInput.ts` are the HUD side. It only does what a visitor could: open a district, go inside, look at a spot.

## A stop
`TOUR_STOPS` is in walking order and covers every district, every named area (`LAYOUT.regions`) and every room (`INTERIORS`), with a look at the whole case first and last. Each stop has `id`, `section` (`''` for the whole case), `title` and `text`, plus:

- `x`, `z`: the spot on the ground to look at; `fit`: metres of ground the view must be wide enough for.
- `up` (optional): metres above the ground that belong in the middle, for tall things; `yaw` (optional): camera angle.
- `foot` (optional): look at the spot itself and ignore `up` and the card (the London Eye turns see-through once the view passes behind it).
- `room` (optional): go inside this building.

Within a district use the helpers in `tourStops.ts`: `look(id, at, fit, title, text, { up, foot, yaw })` and `inside(room, title, text)`. Keep a district's stops together: each district is one chapter, which the tour panel can start at. A new named area or room needs a stop.

## Framing
`viewOf` in `core/tour.ts`: the zoom comes from `fit` and the screen size (never below the district's `minZoom`). The camera looks past the subject by an amount worked out from `up` and the card's height, so it sits in the free part of the screen, and the focus is clamped to the district's bounds. Rooms use `roomFocus` / `roomZoom`; the whole case uses the overview fit. A new district opens a little wider and the camera moves in. At a stop the camera turns slowly (not with reduced motion).

A stop lasts 4.5 s plus one second per 17 characters of `text`. The clock waits while the loading card is up, in photo mode and while a HUD panel is open. A layer that will not open is skipped.

## Modes
| Mode | Meaning |
| --- | --- |
| `off` | No tour. `index` remembers where to carry on (also saved in `localStorage`; cleared after the last stop) |
| `playing` | Moving from stop to stop by itself |
| `paused` | Stays on the stop; previous / next still work |
| `away` | The visitor moved the camera, followed someone or went elsewhere; the tour waits at its stop |

## Testing
`node .claude/skills/playtest/tour.mjs` checks that every area and room has a stop, that the tour reaches them all and that it waits when the camera is taken. Usage is in the [playtest reference](../../.claude/skills/playtest/reference.md). In dev, `__hako.tour` holds the stops, state and controls.
