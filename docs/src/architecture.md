# Architecture

Read on demand. To find one thing, run `pnpm where <word>`: it prints the matching NPCs, layout entries, activities, events, rooms, exports and files as `path:line`, from the code itself.

| Folder | What | File notes |
|---|---|---|
| `src/world/core/` | Shared contracts: palette, materials, layout, store, camera, clocks, events | below |
| `src/world/sim/`, `src/world/characters/`, `src/world/interact/` | People: the sim decides, `characters/` draws, `interact/` lists what there is to do | [`people.md`](people.md) |
| `src/world/scenery/`, `src/world/props/`, `src/world/sections/` | What stands on the map; one lazy chunk per district | [`scenery-and-props.md`](scenery-and-props.md) |
| `src/world/fx/`, `src/audio/`, `src/ui/` | Light, pencil shader, sky, sound, HUD | [`fx-audio-ui.md`](fx-audio-ui.md) |

## App and `core/`

- `src/App.tsx`: Canvas (orthographic, iso camera at +x+y+z), composes everything
- `src/world/core/palette.ts`: `P`, the only source of colours
- `src/world/core/materials.ts`: `pencil(color)` is the cached toon material (4-step gradient) with a world-space surface pass (triplanar pencil tooth, warm/cool ramp, ground-contact darkening, dusted tops) tuned by the shared `pencilSurface` uniforms; `glow(color, k)` is unlit and above 1, so it blooms; `lightPoolMaterial(map, color, opacity, ...)` makes the lamp and lantern light pools
- `src/world/core/layout.ts`: `LAYOUT`, the single source of truth for where everything sits
- `src/world/core/store.ts`: the `useWorld` zustand store, `WORLD`, `NO_GO`, `resolveMovement()` (circle colliders and `WORLD` bounds); collider adds and removes in one tick become one store update (`queueCollider`)
- `src/world/core/sections.ts`: `SECTIONS`, the nine districts (bounds, camera start, zoom, overview tile)
- `src/world/core/useCollider.ts`: `useCollider(x, z, r)` registers a static circle collider on the ground plane
- `src/world/core/regions.ts`: regionAt(x, z): named areas from LAYOUT.regions (first rect wins, strip fallback); the HUD title card shows the area at the camera focus
- `src/world/core/nav.ts`: grid A* built from the colliders: findPath(), and steerTarget(follower, ...) used by NPC routes and hobby outings
- `src/world/core/wheelInput.ts`: tells a mouse wheel from a touchpad scroll or pinch and names what it should do (pan, zoom, pinch, orbit; `scrollMode` in the settings overrules it), read by CameraRig
- `src/world/core/camInput.ts`: camera commands from the HUD (held zoom / orbit / tilt, reset, snap, cycle, zoomTo), read by CameraRig every frame
- `src/world/core/view.ts`: isCutaway(x, z): true for the building you have gone into (walk-in buildings open up only then); activeInteriorAt() feeds interior light and audio (only while you are inside a room)
- `src/world/core/rabbit.ts`: the rabbit hole: enterInterior / leaveInterior / toggleInterior, the veil timeline (tickRabbit, from CameraRig), isolate() / restore() of the scene, ROOM_ZOOM / ROOM_PAN, roomZoom(id) (a room's zoom, stepped back on small screens), viewSize; useRabbit store for the HUD (ui/RabbitUi.tsx: loading card, hover hint)
- `src/world/core/interiors.ts`: INTERIORS (ids, names, kinds; `InteriorId` is typed from it), ANNEX_RECTS (floor of each building's annex rooms, which count as indoors only while you are inside), the floor-plan registry (registerFootprint, interiorAt, insideFootprint, doorFront, nearestInterior)
- `src/world/core/tour.ts`: the guided tour: useTour store (off / playing / paused / away), framing of each stop, tickTour (called by fx/EventFx.tsx); dev: __hako.tour. See `docs/features/guided-tour.md`
- `src/world/core/tourStops.ts`: TOUR_STOPS: the itinerary, one stop per named area and room plus district openers and the two looks at the whole case
- `src/world/core/mapConfig.ts`: the current map as data (id, name, bounds, strips, regions): the groundwork for a second map, see `docs/features/maps.md`
- `src/world/core/footbridge.ts`: height of the footbridge deck under a point; Npcs.tsx lifts walkers by it (the nav grid is flat)
- `src/world/core/math.ts`: clamp01, lerp, ease, smoothstep, easeTo: the one copy of these number helpers (import, never redefine)
- `src/world/core/debug.ts`: window.__hako (dev only): look(x, z, zoom?, yaw?, pitch?), selectNpc(id), camera(), store, layout, findPath, npcs, activities, debug.scene
- `src/world/core/quality.ts`: quality.level (0-2) set by App's PerformanceMonitor; Snow and Fireflies draw PARTICLE_SHARE[level] of their particles
- `src/world/core/tierHold.ts`: settles the PerformanceMonitor on the lower tier when a machine keeps switching between two (per section)
- `src/world/core/motion.ts`: motion.reduced is prefers-reduced-motion or the "calm motion" setting (calms gusts, snow and rides, stops camera coasting; `calm-motion` class on <html> for CSS); App pauses the frameloop while the tab is hidden
- `src/world/core/wind.ts`: gust(t): shared 0..1 wind swell driving snow drift, breath puffs and the wind audio bed
- `src/world/core/pace.ts`: frame rate on touch devices: every refresh while the visitor does something or the camera travels, 30 fps after 5 s without; also tells the PerformanceMonitor to ignore the idle frames. Desktops always draw every refresh
- `src/world/core/settings.ts`: useSettings: volumes, mute (read and set it through useWorld), render scale (auto | 1..3x), particles, camera inertia, captions, calm motion, random events (`surprises`), Christmas and New Year mode (only 'on' is kept) and follow people when idle, persisted in localStorage; `reset()` puts them all back; edited in the HUD's settings panel. App reads it for dpr, AmbientAudio feeds the volume to audio/ambience.ts setVolume()
- `src/world/core/phase.ts`: marketPhase(t): 3 phases of 90 s for NPC schedules and beats (not the light)
- `src/world/core/season.ts`: season(): a mode that is on by itself on an eve and the day after it (visitor's calendar) or by the settings switch; the base of the next two. In both, bulbs stay lit by day (daycycle.ts); the hour is still the visitor's own
- `src/world/core/christmas.ts`: isChristmas(): Christmas mode, 24 and 25 December (dev date: ?xmas=1 / ?xmas=0); midnight rings the bells (events.ts 'midnight')
- `src/world/core/newYear.ts`: isNewYear(): New Year mode, 31 December and 1 January (dev date: ?newyear=1 / ?newyear=0). The last minute is counted down (events.ts stepCountdown sets `useWorld.countdown`, ui/Countdown.tsx shows it) and midnight starts the 'new-year' beat: bells, lanterns, the long fireworks show, Auld Lang Syne. Switching one mode on switches the other off. A moment picked in the guide makes it a New Year's night for this visit only (beginNewYearNight), until the clock is moved
- `src/world/core/moments.ts`: CHRISTMAS_MOMENTS and NEW_YEAR_MOMENTS: the hours a visitor can jump to (the guide's Events tab: New Year's always, Christmas's in its mode); playMoment sets the day clock and the market clock just before the beats of that hour
- `src/world/core/daycycle.ts`: the day / night clock: follows the visitor's local time at real speed; 6 phases (evening 17:30, night 19:30, pre-dawn 03:30, sunrise 05:30, day 07:30, golden hour 15:30). The settings panel sets a time, jumps to a phase, holds it or syncs back (setDayHour, selectDayPhase, setDayLocked, syncDayToReal); dev: __hako.pinDay(u)
- `src/world/core/events.ts`: evening beats keyed to the phase (phase chime + lamp glow, hall bell, lantern release, fireworks over the river); tickEvents(t) per frame, fx/EventFx.tsx draws them. Dev: __hako.fireBeat(id), skipToPhase, pinPhase, holdEvents
- `src/world/core/sights.ts`: SIGHTS: the events a visitor can pick (the guide's Events tab), each with its hours, place and what it starts: something overhead (`sky`), a scene for the townspeople (`scene`, via sim/cues.ts) or a clock beat (`beat`). playSight(s, t) sets the clock, goes there and starts it; tickSights(t) starts one that suits the hour every 50-80 s (settings `surprises`); those marked `newYear` start by themselves only at New Year (comesUp). Dev: __hako.sights, playSight(id), holdEvents({ sight: 0..1 })
- `src/world/core/lightSources.ts`: LIGHT_SOURCES: the one list of warm lights (ground pool, light on surfaces, and the room it belongs to); scenery/LightPools.tsx draws the pools, fx/WarmLights.tsx feeds the wash. Add a lamp or lit room here
