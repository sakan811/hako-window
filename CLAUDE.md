# Hako Window

A 3D miniature in Three.js: a museum diorama in a glass display case that you watch from the outside, like a sim. NPCs walk, keep their schedules and interact with each other and the props; you move a free camera around the case, zoom in close and go inside the buildings. No playable character, no goals, scores or fail states. The art style is **colored pencil on warm paper**.

One map exists: **Fuyu Market** (`fuyu-market`), a night-time winter market in nine sections. More are planned; read [`docs/features/maps.md`](docs/features/maps.md) before adding a second one.

`AGENTS.md` is a symlink to this file and `.agents/skills` to `.claude/skills`: edit `CLAUDE.md` and `.claude/` only.

## Find things cheaply
- **`pnpm where <word>`** answers "where is X" as `path:line` from the source itself (NPCs, people, `LAYOUT` keys, activities, events, rooms, districts, exports, files). Run it before grepping or opening a file, and before naming an id, a token or an export you have not seen.
- **Never open a big file whole for one fact.** Read the lines around the hit. Biggest: `core/layout.ts`, `characters/npcs/*`, `sim/talks.ts`, `characters/CameraRig.tsx`.
- **Positions, counts and ids come from the code**, not from docs or from memory. If a doc and the code disagree, the code is right: fix the doc.
- Every `.mjs` script prints its flags with `--help`.

## Commands
- **`pnpm verify`**: conventions, typecheck, lint (about 2 s). Run it before every commit. The only expected lint warnings are fast-refresh ones in `props/parts.tsx` and the `*Room.tsx` files.
- `node .claude/skills/ship/gate.mjs`: the merge gate; runs only what the changed files need (`--plan` lists it).
- `node .claude/skills/playtest/playtest.mjs --audits --no-shots --section london,hall`: walkable void, floating solids, rail leaks, z-fights. Run it after moving anything, for the sections you touched.
- `node .claude/skills/playtest/sim.mjs`: what people do over two evenings. Run it after touching `sim/`, NPCs or activities.
- `pnpm dev`, `pnpm build`, `pnpm verify:full` (verify plus both of the above, about 3.5 minutes).
- When you correct the same mistake twice, add a rule to `scripts/check-conventions.mjs` instead of prose here.

## Working agreements
- **Never commit to `main`** (a hook blocks it). Every change goes on a new branch (`feat/...`, `fix/...`, `docs/...`) from `main` and through a pull request. To ship or merge use the `ship` skill (one change) or `pipeline` (plan to merged).
- **Ask before changing the dependency set or the architecture** (a package, a new top-level folder, splitting into `src/maps/`).
- **Bounded retries:** still failing after 2 fix rounds means stop and report the output and what you tried.
- **Verify against the real app**, not only types: [`docs/agentic-development/verification.md`](docs/agentic-development/verification.md).
- **Separate writing from review:** a read-only agent or another independent pass looks at the diff before a PR is marked ready.
- **Parallel agents get separate git worktrees.** Keep diffs small; revert a bad experiment rather than layering fixes on it.
- **Agent models:** Haiku for lookups and run-and-report, Sonnet for writing and rule-based audits, Opus for hard judgement; always pass `model` explicitly.

## Read when you need it
| Need | File |
|---|---|
| What each source file does | [`docs/src/architecture.md`](docs/src/architecture.md) (links to people, props, fx and UI) |
| People sim, visitors, events, adding an NPC | [`docs/features/simulation.md`](docs/features/simulation.md) |
| Walk-in buildings | [`docs/features/enterable-buildings.md`](docs/features/enterable-buildings.md) |
| Strasbourg, Nuremberg, Prague, Vienna | [`docs/features/north-south-sections.md`](docs/features/north-south-sections.md) |
| Guided tour | [`docs/features/guided-tour.md`](docs/features/guided-tour.md) |
| Colours: read before choosing or changing any | [`docs/visuals/palette-pastel-comfort.md`](docs/visuals/palette-pastel-comfort.md) |
| Planned work and what was decided against | [`docs/repo/roadmap.md`](docs/repo/roadmap.md) |
| Agents, skills, model routing | [`docs/agents/models-and-agents.md`](docs/agents/models-and-agents.md) |
| Controls | the table in [`README.md`](README.md) |

When you change a convention, update the matching skill and doc.

## Core theme: a 3D miniature in a museum display case
- **Miniature, not a world.** A handmade model on a wooden plinth under a glass vitrine, on a table in a gallery (`scenery/DisplayCase.tsx`, bounds in `LAYOUT.diorama`). Everything drawn, backdrops and sky included, stays inside the case; the sky shows only through the glass (`insideCase()`). Distant landmarks are scaled-down set pieces.
- **No player character.** New features give the NPCs something to do or the visitor something to see. For "where the visitor is looking" read `useWorld.getState().focus` (mutated every frame; never subscribe to it), and `watching` for the person being followed.
- **Freestyle camera only.** Orbit, tilt, pan, zoom from figure height to the whole case. Nothing may depend on one angle: every side gets seen. Zooming out always lands on the whole case.
- **Buildings are rabbit holes** (`core/rabbit.ts`): closed boxes from outside; clicked, everything else is hidden and the camera drops into that room, so a room may be bigger than its outside (`annex`).
- **Handmade look.** Chunky simple forms, small scale cues. No full-screen skybox, infinite ground, or fog that hides the case edges.
- **Map names** are one two-syllable Japanese word in Romaji plus one two-syllable English word (Fuyu Market). Ids and folders in kebab-case, display names in Title Case, code in English.

## Code conventions
- **Stack:** pnpm only, Vite 8, React 19, TypeScript 7 (strict, `verbatimModuleSyntax`: `import type` for types), three 0.187, `@react-three/fiber` 9, `drei` 10, `postprocessing` 6, zustand 5.
- **The sim decides, `characters/` only draws:** no behaviour in components, no React or three in `sim/`. Every `sim.agents` loop skips `a.gone`. Never `walkStraight` inside the map.
- **Coordinates:** XZ ground plane, Y up, 1 unit ≈ 1 m. -Z is far (top of the screen), +Z near. The default view looks from the south-east.
- **Sections** (`core/sections.ts`), north to south: Strasbourg (west) and Nuremberg (east); Riverside, the full width; London (west), hallway (|x| < 5), Tokyo (east); Prague (west) and Vienna (east); Christmas Grove. `WORLD` (`core/store.ts`) is where people can walk. Keep the hallway axis and the kerb gaps clear.
- **Placing things:** put them in `LAYOUT` first, in the section that matches. Fronts face **+z or +x**; the exceptions are in the header of `core/layout.ts`, do not rotate them. Walls on the camera side (+x / +z) stay low. Each new named area or room needs a tour stop (`core/tourStops.ts`).
- **Colour and materials:** `P.*` with `pencil()` / `glow()`; no ad-hoc materials except for transparency. Surface presets: `kind` `snow`, `foliage` or `paper`; the rest `default`. A cloned pencil material with its own `onBeforeCompile` calls `applyPencilSurface(shader, kind)` first and sets a `customProgramCacheKey` (see `scenery/windSway.ts`).
- **Collision:** anything solid calls `useCollider` (or `<Collide>` / `<Collider>`). An NPC has radius 0.4: space the circles of a long object at most 2 * (r + 0.4) - 0.5 apart; gates are 2 m or wider. Keep waypoints off colliders.
- **Flat things** that overlap sit at least 10 mm apart in y, or they z-fight.
- **Performance:** `instancedMesh` for repeats, `useMemo` for geometries, few real `pointLight`s. Per-frame logic goes in `useFrame` with refs and `useWorld.getState()`, never through React re-renders.
- **Shared helpers:** `clamp01`, `lerp`, `ease`, `smoothstep`, `easeTo` come from `core/math.ts`.
- **Pencil shader:** `uOutline`, `uHatch`, `uGrain` in `fx/PencilEffects.tsx` (screen space); tooth and the warm/cool ramp in `pencilSurface`, `core/materials.ts` (world space). Do not raise both streak layers at once. Colour constants in `fx/pencilEffect.ts` are linear, not sRGB. Keep hatching thresholds low: the night scene is mostly dark.
