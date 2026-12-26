<p align="center">
  <img src="public/logo.png" alt="Hako Window logo" width="160" />
</p>

# Hako Window

A cozy 3D miniature, a museum diorama in a glass display case, drawn in **colored pencil on warm paper**. Watch it like a sim: the little people walk, keep their schedules and go about their evening while you look on from outside — no player character, no goals, scores, or fail states.

**[Play Live → hakowindow.fukudev.org](https://hakowindow.fukudev.org)**

## The Idea: a Miniature Under Glass

Every map is a **3D miniature**: a handmade **museum diorama in a glass display case**, sitting on a wooden plinth with a brass label in a quiet gallery. You are the visitor, not a character in it. A **freestyle camera** lets you look at it however you like: orbit around the case, tilt, pan, zoom right down to figure height, or pull back to see the whole vitrine on its table. Click a building and it becomes a rabbit hole: a paper loading card, then just that room on its own little table, cut away so you can watch what goes on inside (some rooms have extra back rooms the outside never showed). The sky, the river and the far-off landmarks are all part of the model.

## Current Map: Fuyu Market

A night-time winter market in nine sections under one glass case, joined by a hedge-lined main street. Click a section on the overview table to go into it:

- **Central Promenade** — Hedge-lined walkway with festooned lights, a towering Christmas tree, and a glass market hall.
- **London Market (west)** — Elizabeth Tower, a pub, red double-decker café, black cabs, Ferris wheel, carousel, ice rink, and chalet street.
- **Tokyo Market (east)** — Kaminarimon gate, Nakamise *yatai* stalls under paper lanterns, shrine, koi pond, illumination tunnel, *izakaya* alley, and *konbini*.
- **Riverside (north of the promenade)** — Twin-towered Tower Bridge, a lantern barge and ice floes, a footbridge to the north promenade, and the far bank's pagoda, Tokyo Tower, cathedral and Mount Fuji.
- **Strasbourg (north-west)** — Cathedral and spire, Petite France half-timbered houses along a frozen canal, a giant tree ringed by chalets.
- **Nuremberg (north-east)** — Hauptmarkt with red-and-white stalls, the gilded Schöner Brunnen, Frauenkirche and the Kaiserburg castle.
- **Prague (south-west)** — Old Town Hall with the Astronomical Clock, the twin-spired Týn church, trdelník stalls and the Jan Hus monument.
- **Vienna (south-east)** — Rathaus, a skating trail through the Rathauspark, punch huts, a children's choir stage and the Riesenrad.
- **Christmas Grove (south end)** — A 20-metre Christmas tree hung with baubles, stars, bells and candles, a toy train running round its foot, carol singers, fire bowls and people who come to stand and look up.

## Features

- **Colored-pencil shader** — Custom post-processing pass with wobbly Sobel & normal outlines, paper grain, pencil-tooth streaks, contour-following shadow hatching, and bloom.
- **Lively miniature world** — NPCs with schedules and wandering paths who ring bells, sit on benches, buy cocoa, feed the reindeer, warm up in the pub and chat with each other.
- **Guided tour** — Press `T` or the Tour button and the camera visits every district, named area and room, with a card saying what you are looking at. Pause, skip, join at a district, or wander off and come back.
- **Follow and overhear** — Click anyone to follow them with the camera and read what they are saying as a typed caption.
- **Freestyle camera** — Orbit, tilt, pan and zoom from figure height out to the whole display case on its gallery table. **Buildings are rabbit holes**: click the pub, konbini or cottage (or press `I` near one) and you drop into that room alone, with the camera-facing walls and roof cut away to show the people inside; `Esc` steps back out. **Photo Mode** (`P`) saves PNG snapshots.
- **46 events, day and night** — Hot-air balloons at sunrise, mochi pounding at eleven, a toast in the izakaya, the night watch in the alley, shooting stars after midnight: something in every district, some of it indoors. One starts by itself about once a minute, with a note that takes you there. Pick any of them under Events in Places.
- **Christmas mode** — Comes on by itself on 24 and 25 December, or any day from the settings panel. While it is on, Events in Places can jump to Christmas morning, Christmas Day, lights-on, the late market or midnight.
- **New Year mode** — Comes on by itself on 31 December and 1 January, or any day from the settings panel. The last minute of the year is counted down on your own clock, and midnight brings every bell, sky lanterns, a minute of fireworks and Auld Lang Syne. Every district keeps it in its own way: soba, the temple bell and the first shrine visit in Tokyo, Auld Lang Syne under the clock tower in London, the first waltz in Vienna. They happen at their own hours on your clock, and you can pick any of them on any day under Events, New Year in Places.
- **Procedural Web Audio** — Wind, crowd murmur, voice blips for overheard captions, activity chimes, and a sparse generative music box, mixed by where the camera looks.
- **Atmospheric details** — GPU snowfall, breath puffs, fireflies, and rippling toon river water.

## Controls

| Input | Action |
| --- | --- |
| `WASD` / Arrow keys | Pan the camera (hold `Shift` to pan faster) |
| Left-drag | Pan |
| Right-drag | Orbit (sideways) and tilt (up / down) |
| `Q` / `E` (or `R`) | Orbit |
| Shift or Ctrl + left-drag | Orbit and tilt |
| `+` / `-` | Zoom |
| `Z` / `X` | Snap-orbit by 90° |
| `I` / click a building | Go inside the nearest building (a loading card, then just that room); `I` or `Esc` steps back out. The **Go inside** button shows when a building is near |
| `Esc` / **Back** button (top left) | One step out: room to district, district to the overview map |
| `F` / `V` or `PageUp` / `PageDown` | Tilt |
| Mouse wheel | Zoom toward the cursor: in to figure height, out to the whole display case |
| Touchpad: two-finger scroll · pinch | Pan · zoom toward the cursor (in Safari on a Mac, a two-finger twist orbits) |
| `Shift` + scroll | Orbit; on a touchpad also tilt |
| `Ctrl` or `Cmd` + scroll | Zoom, whatever the scroll setting |
| Double-click / double-tap | Zoom in, or back out |
| `0` / `Home` | Reset the camera |
| Click a person | Follow them and overhear what they say; the camera goes along when they walk into a building or another district |
| `Esc` / click the ground / pan | Stop following |
| `1`–`6` / **Postcards** button | Go to a postcard vantage point, in whichever district, room or overview it is |
| `[` / `]` | Follow the previous / next person |
| `T` / **Tour** button | `T` starts the guided tour, pauses or resumes it, or returns to it after you stepped off; the button opens the tour panel (start, carry on, or join at a district) |
| `Space` (on tour) | Pause / resume |
| `[` / `]` (on tour) | Previous / next stop |
| `Esc` (on tour) | End the tour |
| Move the camera, follow someone or go elsewhere (on tour) | Step off the tour; it waits until **Back to the tour** or `T` |
| Toolbar (top right) | **Tour**, **Places** (districts, rooms, people, events), **Postcards**, **Photo**, reset view, mute, settings, `?` (controls) |
| Dock (phones and narrow screens) | **Tour**, **Places**, **Postcards**, **Photo**, **Settings**; touch gestures can be shown again from Settings |
| The phone's own **Back** (phones and narrow screens) | Close what is open, one step at a time: photo mode, panel, tour, followed person, room, district |
| Settings | Sound, time of day, random events, Christmas and New Year mode, picture, camera and motion (with what the wheel or a two-finger scroll does: **Auto**, **Move** or **Zoom**), captions, and **Reset all settings**. They are kept for the next visit, mute included; the time of day is not |
| `P` | Photo Mode (`Enter` saves a PNG, `Space` pauses / resumes, `Esc` leaves) |
| `M` | Mute / unmute audio |
| `H` | Hide / show the title card |
| Touch: one-finger drag · pinch · two-finger twist · two-finger swipe up / down | Pan · zoom · orbit · tilt |
| Touch: tap, then drag up / down · two-finger tap | Zoom with one finger · zoom out |

## Development

Requires [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm dev
```

Other scripts:

- `pnpm build` — TypeScript check (`tsc -b`) and Vite production build
- `pnpm lint` — Run `oxlint`

## Stack

- **Three.js** + **React Three Fiber** (`@react-three/fiber`, `@react-three/drei`)
- **@react-three/postprocessing** / **postprocessing** (Bloom + custom GLSL pencil effect)
- **Zustand** for world state
- **React 19**, **TypeScript**, **Vite 8**

See [CLAUDE.md](./CLAUDE.md) for the rules and [docs/src/architecture.md](./docs/src/architecture.md) for the file map. Release notes are on the [GitHub Releases](../../releases) page.

## License

[MIT](./LICENSE)
