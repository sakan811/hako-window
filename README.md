# Hakoniwa (箱庭)

A cozy isometric sim world drawn in **colored pencil on warm paper**. Stroll around, take in the lights, and talk to the people who live there — no goals, scores, or fail states.

**[Play Live → hakoniwa.fukudev.org](https://hakoniwa.fukudev.org)**

## Current Map: Winter Market (*Fuyu no Ichi*)

A night-time riverside Christmas market split into three side-by-side strips:

- **Central Promenade** — Hedge-lined walkway with festooned lights, a towering Christmas tree, and a glass market hall.
- **London Market (West)** — Elizabeth Tower, a pub, red double-decker café, black cabs, Ferris wheel, carousel, ice rink, and chalet street.
- **Tokyo Market (East)** — Kaminarimon gate, Nakamise *yatai* stalls under paper lanterns, shrine, koi pond, illumination tunnel, *izakaya* alley, and *konbini*.

## Features

- **Colored-pencil shader** — Custom post-processing pass with wobbly Sobel & normal outlines, paper grain, pencil-tooth streaks, contour-following shadow hatching, and bloom.
- **Lively miniature world** — NPCs with schedules, wandering paths, dialogue choices, and emotes; interactive bells, benches, cocoa stalls, and reindeer.
- **Two camera modes** — Isometric view with rotation/zoom, plus a first-person **Street View** (`V`), and **Photo Mode** (`P`) to save PNG snapshots.
- **Procedural Web Audio** — Wind, crowd murmur, dialogue blips, and a sparse generative music box that ducks during conversations.
- **Atmospheric details** — GPU snowfall that swirls around the player, fading snow footprints, breath puffs, fireflies, and rippling toon river water.

## Controls

| Input | Action |
| --- | --- |
| `WASD` / Arrow keys | Walk (or click ground / touch joystick) |
| `Shift` | Run |
| `E` / `Space` / `Enter` | Talk to NPCs & interact (`1`–`3` for dialogue choices) |
| `V` | Toggle Street View (first-person) |
| `Q` / `R` or Right-drag | Rotate camera |
| Scroll wheel | Zoom |
| `1` / `2` / `3` | Emotes (wave, dance, sit) |
| `P` (`Enter` to capture) | Photo Mode |
| `M` | Mute / unmute audio |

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

See [CLAUDE.md](./CLAUDE.md) for the full architecture and map conventions.

## License

[MIT](./LICENSE)
