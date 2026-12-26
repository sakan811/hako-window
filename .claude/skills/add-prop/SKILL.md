---
name: add-prop
description: Add a new 3D prop or scenery object (stall, bench, lantern, statue, tree, building...) to the current map in the colored-pencil style, with layout entry, colliders and glow. Use when asked to add, build, model or place an object in the world.
---

# Add a prop

Every prop goes through four steps: **layout → component → register → verify**.

## 1. Put it in `LAYOUT` first
Add its position, and its rotation or size if needed, to `LAYOUT` in `src/world/core/layout.ts`. Update the ASCII map comment at the top of that file if the prop is a landmark. Never hard-code world positions inside the component.

- -Z is far (top of the screen) and +Z is near. Things on the **+x / +z side are close to the camera**, so keep them low (walls, roofs and tall shapes there hide the people behind them).
- The walkable area is x -40..40, z -86..122 (less `NO_GO`), and everything drawn (backdrops too) must stay inside `LAYOUT.diorama`, the glass display case. The camera is freestyle (orbit, tilt, deep zoom), so give props a readable back and sides, not only a front. Put the prop in the strip that matches its theme (west London, east Tokyo, centre hallway) and leave paths at least 2 m wide between colliders. Fronts that should be seen must face +z or +x (the camera looks from the south-east).

## 2. Build the component
Solid props go in `src/world/props/<Name>.tsx`. Ground, trees, lamps and the like go in `src/world/scenery/`. Copy the style of an existing small prop such as `props/Sleigh.tsx`.

- Wrap everything in `<group position={[x, 0, z]} rotation={[0, rotY, 0]}>`, and build in local coordinates with Y up from the ground.
- Build shapes from the helpers in `props/parts.tsx`: `Box`, `Cyl` (geometries are cached by size), `Dots` (an `instancedMesh` for many small spheres such as bulbs, baubles and berries) and `ringPoints`.
- **Colours:** only `P.*` from `core/palette.ts`. If a colour is missing, add a named entry to `P`. Don't use inline hex values.
- **Materials:** use `pencil(P.red)` for lit toon surfaces and `glow(P.warmLight, k)` (or `lit={k}` on `Box`/`Cyl`) for bulbs, windows and lanterns. Bloom picks up anything above 1. Don't create other materials unless the surface needs transparency (see the glass in `MarketHall.tsx`). Pick a surface preset with `pencil(P.red, { kind })` or `kind="..."` on `Box`/`Cyl`: `snow` (snow caps, drifts, ice; `Box`/`Cyl` in `P.snow` get it automatically), `foliage` (pine, hedges, garlands, bushes, leaf tufts), `paper` (noren, awnings, bunting, shide, canopies); leave the rest `default`. Steam and smoke stay `default`. If you clone a pencil material and set your own `onBeforeCompile` (wind sway), call `applyPencilSurface(shader, kind)` first and set a `customProgramCacheKey`, as `scenery/windSway.ts` does.
- **Custom geometry** (tubes, lathes, extrusions) goes in `useMemo`, or at module level when it never changes.
- **Lights:** don't add `pointLight`s. Use glow and bloom to fake light. There are only a few real lights, and they live in `fx/Lighting.tsx`.
- **Animation:** use `useFrame` with refs, and mutate `ref.current.rotation` and similar. Never use React state per frame.
- Set `castShadow` on solid parts (the helpers do it for you). Set `receive` on floors and tabletops.

## 3. Colliders
NPCs must not walk through anything solid. Inside the component, add a `<Collide x={worldX} z={worldZ} r={...} />` (from `parts.tsx`) for each solid area.
- Colliders take **world** coordinates, not local ones. For a rotated prop, use `localToWorld(x, z, rotY, lx, lz)` (see `MarketStall.tsx`).
- Cover long or rectangular shapes with a row of overlapping circles. Round things need a single circle.
- Make the radius roughly match the footprint, slightly smaller rather than bigger, so people can get close.

## 3b. Something to do? Add an activity, not a prompt
There is no player and no E prompt. If people should *use* the prop (sit, sip, warm hands, pray, watch, play), add an
entry to `ACTIVITIES` in `src/world/interact/activities.ts` (stand spot `x, z` on open ground >= 0.4 m clear of every
collider, target `tx, tz` they face, `label`, `secs`, optional `sound` and `fx` burst). NPCs with a matching `hobbies`
kind will walk there and do it. Check that at least one wanderer in `characters/npcs/` has that hobby kind.

## 4. Register and verify
- Mount the component in the section it belongs to (`src/world/sections/<Name>Section.tsx`: London, Hall, Tokyo, Strasbourg, Nuremberg, Prague, Vienna, River or Grove; only the entered section is mounted). Put it inside the section's `<StaticBatch>`, which merges it with the other static props. Mark everything that moves, or it will look frozen: `userData={RIGID}` (`core/batches.ts`) on a group that moves as a whole (`Sway` does it already; its contents are merged inside it, and a moving group within it needs its own mark), `userData={LIVE}` on a single part that moves by itself. Inside a batch hide things (`visible` on a RIGID group), never unmount them. What is already instanced (lamps, festoons, groves) or made of particles or flocks stays outside.
- If the prop sells something (stall, cart, booth, shopfront), give it a keeper: add it to `characters/staffData.ts` (see `docs/features/enterable-buildings.md`, "Staff"). Use `boothRing` from `parts.tsx` for walk-behind booths.
- Make sure no NPC idle spot or wander point in `characters/npcs/` is now inside the new collider.
- Run the `check` skill, the audits (`node .claude/skills/playtest/playtest.mjs --audits`: geometry, collision, zfight and invariants in one run, about a minute, or 20 s with `--section <id>`), then the `screenshot` skill pointed at it, both views in one call: `--batch "front.png=__hako.look(x, z, 60) ;; back.png=__hako.look(x, z, 60, Math.PI)"`. It should have pencil outlines, toon bands and sparse hatching, and it shouldn't hide the people behind it. Add a `STOPS` entry in `playtest.mjs` for a landmark.
