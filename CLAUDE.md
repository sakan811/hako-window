# Hako Window

A 3D miniature in Three.js: a museum diorama in a glass display case that you watch from the outside, like a sim. NPCs walk, follow their schedules and interact with each other and the props; you move a free camera around the case to watch them, and zoom in close enough to see inside the buildings. There is no playable character, no goals, scores or fail states. The point is watching a cozy miniature world go about its evening. The art style is **colored pencil on warm paper**.

**The project will have more maps.** Only one exists so far: **Fuyu Market**, a night-time winter market in nine sections in one display case: a central **hallway** with **London** on the west and **Tokyo** on the east, **Strasbourg** and **Nuremberg** to the north and **Prague** and **Vienna** to the south, the **Riverside** between the hallway and the north, and the **Christmas Grove** with the great tree at the far south end. Everything under `src/world/` was written for that single map. See "Maps" below before adding a second one.

**Naming convention:** the project name pairs two syllables of Japanese with two of English (**Hako Window**: box + window); **map names follow the same rule: one two-syllable Japanese word in Romaji plus one two-syllable English word** (**Fuyu Market**: winter + market, id `fuyu-market`). Check the syllable count before naming a map. Use lowercase kebab-case for ids and folders (`fuyu-market`), and Title Case for display names. Use English for code identifiers.

## Core theme: a 3D miniature in a museum display case
Every map is a **3D miniature**: a **museum diorama in a glass display case**, viewed with a **freestyle camera**. This is the frame for every decision, on every map:
- **Miniature, not a world.** The map is a handmade model on a wooden plinth with a brass label, under a glass vitrine, standing on a table in a gallery (`scenery/DisplayCase.tsx`, bounds in `LAYOUT.diorama`). Everything drawn, backdrops and sky included, stays inside the case; the sky only shows through the glass (`insideCase()`). Nothing may poke through the glass or hang off the plinth, and there is no "beyond the horizon": distant landmarks are scaled-down set pieces placed inside the case.
- **You watch from outside; there is no player character.** This is an observation sim: the NPCs are the life of the model. They walk their routes, keep their schedules, use the activities (`interact/activities.ts`) and interact with each other, and the visitor watches. Any new feature should give the NPCs something to do or the visitor something to see, not give a player avatar something to do.
- **Freestyle camera is the only point of view.** The visitor moves the camera freely around the model: orbit (Q/R, right-drag sideways), tilt (PageUp/PageDown, right-drag up/down), pan (WASD / arrows, left-drag), reset (Home), zoom from a close-up at figure height out to the whole case on its table, click a person to follow them and click a building to go inside it. There is no first-person view. Don't add things that only read from one angle or that need a fixed camera; every side of the case gets seen. Zooming out must always land on a framed view of the whole case.
- **Buildings are rabbit holes.** From outside every enterable building is a closed box. Click one (or press `I` near it) and a paper loading card wipes over the screen, the rest of the miniature is hidden, and the camera drops into that one room on its own round table; `Esc` / `I` / the HUD button climb back out. Because nothing else is on screen, neighbours can never block the view, and a room may be bigger than its outside: rooms can carry an `annex` (extra rooms drawn only while you are inside, see `docs/features/enterable-buildings.md`). Inside, the camera-facing walls and roof drop away as before. The visitor chooses to go in; nothing here is driven by a player avatar (`core/rabbit.ts`).
- **No avatar code left:** the playable character and the first-person view were removed (no WASD walking, click-to-move, emotes, footprints, E prompts or dialogue choices). Code that needs "where the visitor is looking" reads the camera focus, `useWorld.getState().focus` (mutated in place every frame; never subscribe to it), and the person being followed, `watching`.
- **Handmade model look.** Props read as crafted miniatures: colored pencil on warm paper, chunky simple forms, small scale cues. Avoid UI or effects that break the "model under glass" illusion (full-screen skyboxes, infinite ground, fog that hides the case edges from outside).
- New maps get their own display case (their own plinth label and `LAYOUT.diorama`), not a new open world.

`AGENTS.md` is a symlink to this file and `.agents/skills` is a symlink to `.claude/skills`, so Claude Code, Antigravity, Codex, Cursor, Copilot and any other agent that reads `AGENTS.md` get the same rules and skills. Edit `CLAUDE.md` and `.claude/` only; `pnpm check:rules` fails if a link breaks. Everything below is plain `pnpm` and `node` commands, so no agent-specific tooling is needed to follow it.

## Git workflow
**Never commit to `main`** (a hook in `.claude/settings.json` blocks it). Every change, however small, goes on a new branch (`feat/...`, `fix/...`, `docs/...`) created from `main` before the first edit, and reaches `main` only through a pull request. If you find yourself on `main`, branch first. Run `git branch --show-current` before committing. When the user asks to ship or merge, use the `ship` skill (one change) or `pipeline` (plan to merged, slice by slice); both merge only what passed the local gate.

## Colour direction
The target look is the **Pastel Comfort** palette (tea green, beige, sage mist, tangerine, clay). The five colours, their `P.*` tokens and usage rules are in [`docs/visuals/palette-pastel-comfort.md`](docs/visuals/palette-pastel-comfort.md). Read it before choosing or changing any colour.

## Stack
- pnpm (package manager; don't use npm or commit a package-lock.json), Vite 8, React 19, TypeScript 7 (strict, `verbatimModuleSyntax`: use `import type` for types)
- `@react-three/fiber` 9 as the framework, `@react-three/drei` 10 for helpers, `three` 0.187
- `@react-three/postprocessing` 3 / `postprocessing` 6 for bloom and the custom pencil shader
- `zustand` 5 for world state (camera focus and yaw, colliders, the followed NPC, photo / mute)

## Commands
- **`pnpm verify`: the one command that proves a change is sound** (conventions script, typecheck, lint; about 2 s). Run it before every commit. `pnpm verify:full` adds the scene audits and the people-sim test (about 3.5 minutes); run it after touching colliders, props, NPCs or `sim/`.
- `node .claude/skills/ship/gate.mjs`: the local CI gate. Runs only the checks the changed files need (`--plan` lists them) and stamps the tree that passed; `/ship` merges nothing else.
- `pnpm check:rules`: `scripts/check-conventions.mjs`, the CLAUDE.md rules a script can check (no local copies of `core/math.ts` helpers, no react/three in `sim/`, no hard-coded hex colours, no `walkStraight` in the map, agents pinned to haiku/sonnet/opus, pnpm only). When you have to correct the same mistake twice, add it there instead of adding prose here.
- `pnpm dev`: dev server
- `pnpm build`: typecheck (`tsc -b`) and production build
- `pnpm exec tsc -b --noEmit`: typecheck only
- `node .claude/skills/playtest/playtest.mjs --audits`: scene-wide audits (all nine sections, about a minute; `--section london,hall` for only what you touched) found by raycasting and bounding boxes (walkable void/water, floating or unsupported solids, ground steps, rail leaks, walkable solids, coplanar z-fight). Run after moving anything; fix reports rather than eyeballing.
- `pnpm lint`: oxlint. The only expected warnings are fast-refresh warnings in `props/parts.tsx` and the `*Room.tsx` files.

## Working agreements
- **Ask before changing the dependency set or the architecture** (adding or removing a package, a new top-level folder, splitting into `src/maps/`).
- **Bounded retries:** when `pnpm verify` or a playtest still fails after 2 fix rounds, stop and report the failing output and what you tried; do not keep patching on top of patches.
- **Verify against the real app**, not only types: run the audits / sim / screenshot skills for the area you touched (see `docs/agentic-development/verification.md`).
- **Separate writing from review:** before a PR is marked ready, have a read-only agent (`bug-hunter`, `placement-auditor`) or any other independent review pass look at the diff; the writer does not grade its own work.
- **Parallel agents get separate git worktrees** (`git worktree add ../hako-<task> -b <branch>`), never the same directory, so edits and dev servers do not collide.
- **Keep diffs small and scoped;** prefer reverting a bad experiment to layering fixes on it.

## Where to read more (open on demand, not every session)
| Need | File |
|---|---|
| Index of all docs | [`docs/README.md`](docs/README.md) |
| Features: people sim, visitors, adding an NPC | [`docs/features/simulation.md`](docs/features/simulation.md) |
| Features: Maps (adding a second map) | [`docs/features/maps.md`](docs/features/maps.md) |
| Features: enterable buildings | [`docs/features/enterable-buildings.md`](docs/features/enterable-buildings.md) |
| Features: guided tour | [`docs/features/guided-tour.md`](docs/features/guided-tour.md) |
| Visuals: colours | [`docs/visuals/palette-pastel-comfort.md`](docs/visuals/palette-pastel-comfort.md) |
| Src: file map (what lives where, keys, controls) | [`docs/src/architecture.md`](docs/src/architecture.md) |
| Repo: planned work | [`docs/repo/roadmap.md`](docs/repo/roadmap.md) |
| Agents: model routing, agent and skill lists | [`docs/agents/models-and-agents.md`](docs/agents/models-and-agents.md) |
| Agentic development: screenshots, playtests | [`docs/agentic-development/verification.md`](docs/agentic-development/verification.md) |
| Agent and skill definitions | `.claude/agents/*.md`, `.claude/skills/*/SKILL.md` (`.agents/skills` is a symlink to it); each says when to use it |

Hard rules that live in those docs: the sim decides and `characters/` only draws (no behaviour in components, no React or three in `sim/`); every `sim.agents` loop skips `a.gone`; never `walkStraight` inside the map; pick the agent model that fits the work (Haiku for lookups and run-and-report, Sonnet for writing and rule-based audits, Opus for hard judgement: bug hunts, performance, visual quality) and always pass `model` explicitly; don't split into `src/maps/` until a second map exists. When you change a convention, update the matching skill and doc.

## Conventions
- **Coordinates:** XZ ground plane with Y up, 1 unit ≈ 1 m. The camera looks from (+x, +y, +z), so -Z is far (top of screen) and +Z is near. At the default camera yaw, screen-up is world (-1, 0, -1); the camera orbits, so the default view is what layout rules aim at.
- **Map:** `WORLD` (walkable) is x ±40, z -86..122 (`core/store.ts`); `LAYOUT.diorama` is x ±56, z -92..130, glass top y 30 (`core/layout.ts`). Everything drawn, backdrops included, must stay inside the case; the river, grass and far bank run edge to edge of it. The river and bridge sit at z ≈ -16, with a walkable footbridge and promenade to the north (`LAYOUT.north`, `NO_GO`). Nine sections (`core/sections.ts`; the overview hub, then a district, then a room, see `core/rabbit.ts`):
  - **Centre = hallway** (|x| < 5, z -10.5..33): a straight promenade between hedge kerbs (`LAYOUT.hallway.gaps`), with the main street continuing the same axis north to z -80 and south to z 90.2, where it opens into the grove. Keep the axis walkable and the kerb gaps clear. The glass market hall closes the old south end (0, 36.5).
  - **West = London** (Elizabeth Tower, pub, wheel, ice rink, chalet street) and **east = Tokyo** (Kaminarimon, Nakamise, shrine, izakaya alley, konbini), z -11..41.
  - **River strip = Riverside** (`river`, the full case width, z -42..-8.3): Tower Bridge, the footbridge and north promenade (the only walkable ground north of the embankment), and the far bank's landmarks. London, the hallway and Tokyo still own the riverside walk (z > -12.3, `sectionAt`).
  - **North:** Strasbourg (west, x -41..-5.3) and Nuremberg (east, x 5.3..41), z -86..-42.4. **South:** Prague (west) and Vienna (east), z 47.3..90. Details and phases: [`docs/features/north-south-sections.md`](docs/features/north-south-sections.md).
  - **South end = Christmas Grove** (`grove`, `LAYOUT.grove`, z 90.5..126): the ~20 m great tree at (0, 107) on a round plaza, walkable x ±22 only (`NO_GO` closes the wood on both sides). Place things round the tree with `groveSpot(deg, r)`, which also turns them to face it.
  - Things facing the camera should face **+z or +x**: the default view looks from the south-east, so a front that faces -x or -z shows only its back. Deliberate back-facing exceptions (listed in the `layout.ts` header; do not rotate them): rows facing each other across a lane (chalet row z 24.8, yatai row z -1.1, izakaya row B), the market hall's open front (-z), the Strasbourg chalet ring (faces the tree), Nuremberg's east stall/house row, Vienna's east Ringstrasse row and the Prague / Vienna south-edge house rows at z 87.8. Single pieces (benches, signboards) face +x or +z.
  Put new things in `LAYOUT` first, in the section that matches their theme. Each new named area or room needs a tour stop (`core/tourStops.ts`).
- **Colour and materials:** always use `P.*` with `pencil()` / `glow()`. Don't create ad-hoc materials unless you need transparency (e.g. the hall glass). Pick a surface preset with `pencil(P.x, { kind })` or `kind="..."` on `Box`/`Cyl`: `snow` (snow caps, drifts, ice; `Box`/`Cyl` in `P.snow` get it automatically), `foliage` (pine, hedges, garlands, bushes, leaf tufts), `paper` (noren, awnings, bunting, shide, canopies); leave the rest `default`. Steam and smoke stay `default`. If you clone a pencil material and set your own `onBeforeCompile` (wind sway), call `applyPencilSurface(shader, kind)` first and set a `customProgramCacheKey`, as `scenery/windSway.ts` does.
- **Collision:** anything solid calls `useCollider` (or `<Collide>` / `<Collider>`). Long objects use several circles, spaced so an NPC (radius 0.4, as `resolveMovement(x, z, 0.4)` in `Npcs.tsx`) cannot slip between two (rule of thumb: spacing <= 2 * (r + 0.4) - 0.5, and a fence chain of r 0.3 every 0.8 m). Keep gates >= 2 m wide. Run `playtest.mjs --audits` after adding fences or buildings: it fails on rails an NPC can cross and on sealed pockets. Standing NPCs register a 0.4 m collider; wanderers do not, but they still go through `resolveMovement`. NPCs (routes and hobby outings) path around colliders with `core/nav.ts`; keep waypoints off colliders, because a waypoint inside one is snapped to the nearest free cell.
- **Layering flat things:** ground decals, rugs, slabs and sheens that overlap must sit >= 10 mm apart in y or they z-fight (flicker) on weak GPUs. `playtest.mjs --zfight --no-shots` (or `--audits`) lists coplanar overlaps.
- **Shared helpers:** `core/math.ts` holds `clamp01`, `lerp`, `ease`, `smoothstep` and `easeTo`; import them, never redefine a local copy. Agent model routing lives only in `docs/agents/models-and-agents.md`; controls live only in the `README.md` table.
- **Performance:** use `instancedMesh` for repeated small items (bulbs, baubles, cobbles) and `useMemo` geometries. Few real `pointLight`s; glow + bloom fake the rest. Per-frame logic goes in `useFrame` with refs; read the store with `useWorld.getState()`, never with React re-renders.
- **Walls near the camera** (+x / +z sides) must stay low, or they hide what's behind them. (Inside a room the camera-facing walls drop on their own; from outside, buildings stay closed.)
- **Pencil shader tuning:** uniforms `uOutline`, `uHatch`, `uGrain` in `fx/PencilEffects.tsx` (screen space); surface tooth and the warm/cool ramp live in `pencilSurface` in `core/materials.ts` (world space, sticks to meshes). Don't raise both streak layers at once or they double up. The buffer is linear: colour constants in `fx/pencilEffect.ts` are linear values, not sRGB. The night scene is mostly dark, so keep hatching thresholds low or it covers everything like a net.

