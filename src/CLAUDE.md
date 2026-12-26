# Code conventions (`src/`)

Rules for writing code. The project, commands and agreements are in the root `CLAUDE.md`. `pnpm verify` enforces the ones a script can check: colours, `sim/` imports, shared helpers, `walkStraight`.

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
