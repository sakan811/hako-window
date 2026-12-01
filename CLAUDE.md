# Hakoniwa (箱庭)

An isometric sim world in Three.js for strolling around as if you were inside a sim. You control a chibi character with a red bobble hat. You walk, look around and interact (talk to NPCs, and later more). There are no goals, scores or fail states. The point is being in a cozy miniature world. The art style is **colored pencil on warm paper**.

**The project will have more maps.** Only one exists so far: **Winter Market** (Fuyu no Ichi), a night-time riverside Christmas market. Everything under `src/world/` was written for that single map. See "Maps" below before adding a second one.

**Naming convention:** the project and its maps use Japanese names in Romaji (e.g. `hakoniwa`, `fuyu-no-ichi`). Use lowercase kebab-case for ids and folders, and Title Case for display names. Use English for code identifiers.

`AGENTS.md` is a symlink to this file. Edit `CLAUDE.md` only.

## Stack
- pnpm (package manager; don't use npm or commit a package-lock.json), Vite 8, React 19, TypeScript 7 (strict, `verbatimModuleSyntax`: use `import type` for types)
- `@react-three/fiber` 9 as the framework, `@react-three/drei` 10 for helpers, `three` 0.187
- `@react-three/postprocessing` / `postprocessing` 6 for bloom and the custom pencil shader
- `zustand` 5 for world state (player position, colliders, dialogue)

## Commands
- `pnpm dev`: dev server
- `pnpm build`: typecheck (`tsc -b`) and production build
- `pnpm exec tsc -b --noEmit`: typecheck only
- `pnpm lint`: oxlint. The only expected warnings are fast-refresh warnings in `props/parts.tsx`.

## Layout
```
src/App.tsx                 Canvas (orthographic, iso camera at +x+y+z), composes everything
src/world/core/             shared contracts: read these first
  palette.ts                P: the ONLY source of colours
  materials.ts              pencil(color): cached toon material with 4-step gradient
                            glow(color, k): unlit, toneMapped:false, >1 colour so it blooms
  layout.ts                 LAYOUT: single source of truth for where everything sits on the map
  store.ts                  useWorld zustand store, resolveMovement() (circle colliders + WORLD bounds)
  useCollider.ts            useCollider(x, z, r): registers a static ground-plane circle collider
src/world/scenery/          ground/paths, river and embankment, twin-tower bridge backdrop, lamps,
                            big Christmas tree, hall trees, bare trees, snow
src/world/props/            market stalls, ferris wheel, carousel, glass market hall, sleigh, bells, cocoa hut + standing tables, benches, snowman,
                            ice rink + igloo, star flyer, festive arch, spiral light tree, statue, pavilions
                            (parts.tsx = Box/Cyl/Dots/Collide helpers)
src/world/characters/       Character (chibi mesh + walk anim), Player (WASD), Npcs (+ npcData.ts
                            with names, lines, outfits, routes), CameraRig (follow + wheel zoom)
src/world/fx/               Lighting (moon + hemisphere + fog), PencilEffects (Bloom, then a
                            custom PencilEffect: wobbly Sobel outlines, paper grain, pencil
                            tooth streaks, sparse hatching in deep shadow, pastel grade, vignette)
src/ui/Hud.tsx              DOM overlay: title, controls hint, "Press E" prompt, typewriter dialogue
```

## Conventions
- **Coordinates:** XZ ground plane with Y up, 1 unit ≈ 1 m. The camera looks from (+x, +y, +z), so -Z is far (top of screen) and +Z is near. Screen-up movement is world (-1, 0, -1).
- **Map:** river and bridge at z ≈ -16 (not walkable; `WORLD` clamps z ≥ -11), `WORLD` is x ±27, z -11..29. Big-tree plaza at the centre (0, -3), market row in the west, fair (ferris wheel and carousel, star flyer) in the east, covered market hall in the south, ice rink + igloo in the south-west, market street (two chalet rows + festive arch) in the south-east, south plaza (light tree, statue, pavilions), domed hall backdrop beyond the west edge. Put new things in `LAYOUT` first.
- **Colour and materials:** always use `P.*` with `pencil()` / `glow()`. Don't create ad-hoc materials unless you need transparency (e.g. the hall glass).
- **Collision:** anything solid calls `useCollider` (or `<Collide>` / `<Collider>`). Long objects use several circles. Wanderers do not register colliders, but they still go through `resolveMovement`.
- **Performance:** use `instancedMesh` for repeated small items (bulbs, baubles, cobbles) and `useMemo` geometries. Few real `pointLight`s; glow + bloom fake the rest. Per-frame logic goes in `useFrame` with refs; read the store with `useWorld.getState()`, never with React re-renders.
- **Walls near the camera** (+x / +z sides) must stay low, or they hide what's behind them.
- **Pencil shader tuning:** uniforms `uOutline`, `uHatch`, `uGrain` in `fx/PencilEffects.tsx`. The night scene is mostly dark, so keep hatching thresholds low or it covers everything like a net.

## Maps
- **Now:** one map (Winter Market). `LAYOUT`, `WORLD` bounds, `scenery/`, `props/`, `npcData.ts`, the lighting mood and the HUD title all belong to it.
- **Later:** each map gets its own folder named by its Romaji id (e.g. `src/maps/fuyu-no-ichi/`) holding its layout, bounds, scenery, props, NPCs and mood (lighting, fog, palette accents). Shared code (`core/` materials, store, colliders, `characters/Character`, Player, CameraRig, `fx/PencilEffects`, the HUD) stays map-agnostic.
- Don't do this split up front. Do it when the second map is actually added. Until then, avoid new hard-coded Winter Market assumptions in shared code (e.g. read positions from `LAYOUT`, not literals).

## Adding an NPC
Add an entry to `src/world/characters/npcData.ts` (name, outfit, dialogue lines, either a fixed spot or waypoints). Keep waypoints off colliders and out of the river. Full rules are in the `add-npc` skill.

## Verifying visually
There is no GPU in the headless environment (≈1–2 fps), so movement in screenshots looks slow. Use `node .claude/skills/screenshot/shot.mjs --out /tmp/shot.png [--keys "KeyW:3000,KeyE"]`. It runs the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl` and starts `pnpm dev` if needed. Then open the PNG.

## Claude tooling (`.claude/`)
- **Skills:** `check` (typecheck, lint, build), `screenshot`, `add-npc`, `add-prop`.
- **Agents** (all Haiku; use them to keep logs and lookups out of the main context):
  - `checker`: runs the checks and returns failures as `path:line`.
  - `screenshotter`: takes and inspects screenshots, optionally after walking or talking.
  - `npc-writer`: adds or edits NPCs in `npcData.ts`.
  - `auditor`: read-only pre-publish audit (secrets, personal info, infra details, gitignore, stray files). Run before pushing.
  - `scout`: read-only "where is X" lookups and "is (x, z) free?" checks.
- When you change a convention above, update the matching skill too.
