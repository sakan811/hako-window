<p align="center">
  <img src="public/logo.png" alt="Hako Window logo" width="160" />
</p>

# Hako Window

A cozy 3D miniature, a museum diorama in a glass display case, drawn in **colored pencil on warm paper**. Watch it like a sim: the little people walk, keep their schedules and go about their evening while you look on from outside — no player character, no goals, scores, or fail states.

**[Play Live → hakoniwa.fukudev.org](https://hakoniwa.fukudev.org)**

## The Idea: a Miniature Under Glass

Every map is a **3D miniature**: a handmade **museum diorama in a glass display case**, sitting on a wooden plinth with a brass label in a quiet gallery. You are the visitor, not a character in it. A **freestyle camera** lets you look at it however you like: orbit around the case, tilt, pan, zoom right down to figure height, or pull back to see the whole vitrine on its table. Zoom in close and the buildings open up like cut-away models, so you can watch what goes on inside. The sky, the river and the far-off landmarks are all part of the model.

## Current Map: Winter Market (*Fuyu no Ichi*)

A night-time riverside Christmas market split into three side-by-side strips:

- **Central Promenade** — Hedge-lined walkway with festooned lights, a towering Christmas tree, and a glass market hall.
- **London Market (West)** — Elizabeth Tower, a pub, red double-decker café, black cabs, Ferris wheel, carousel, ice rink, and chalet street.
- **Tokyo Market (East)** — Kaminarimon gate, Nakamise *yatai* stalls under paper lanterns, shrine, koi pond, illumination tunnel, *izakaya* alley, and *konbini*.

## Features

- **Colored-pencil shader** — Custom post-processing pass with wobbly Sobel & normal outlines, paper grain, pencil-tooth streaks, contour-following shadow hatching, and bloom.
- **Lively miniature world** — NPCs with schedules and wandering paths who ring bells, sit on benches, buy cocoa, feed the reindeer, warm up in the pub and chat with each other.
- **Follow and overhear** — Click anyone to follow them with the camera and read what they are saying as a typed caption.
- **Freestyle camera** — Orbit, tilt, pan and zoom from figure height out to the whole display case on its gallery table. **Cut-away buildings**: zoom in near the pub, konbini or cottage and the camera-facing walls and roof drop away to show the people inside. **Photo Mode** (`P`) saves PNG snapshots.
- **Procedural Web Audio** — Wind, crowd murmur, voice blips for overheard captions, activity chimes, and a sparse generative music box, mixed by where the camera looks.
- **Atmospheric details** — GPU snowfall, breath puffs, fireflies, and rippling toon river water.

## Controls

| Input | Action |
| --- | --- |
| `WASD` / Arrow keys | Pan the camera (hold `Shift` to pan faster) |
| Left-drag | Pan |
| Right-drag | Orbit (sideways) and tilt (up / down) |
| `Q` / `R` | Orbit |
| Shift + left-drag | Orbit and tilt |
| `+` / `-` | Zoom |
| `Z` / `X` | Snap-orbit by 90° |
| `I` | Toggle peek (see inside buildings) |
| `PageUp` / `PageDown` | Tilt |
| Scroll wheel | Zoom toward the cursor: in to see inside buildings, out to the whole display case |
| `Home` | Reset the camera |
| Click a person | Follow them and overhear what they say |
| `Esc` / click the ground / pan | Stop following |
| `1`–`6` | Glide to a postcard vantage point |
| `[` / `]` | Follow the previous / next person |
| `P` | Photo Mode (`Enter` saves a PNG, `Space` pauses / resumes, `Esc` leaves) |
| `M` | Mute / unmute audio |
| `H` | Hide / show the title card |
| Touch: one-finger drag · pinch · two-finger twist | Pan · zoom · orbit |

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
