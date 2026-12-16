# People simulation, maps and enterable buildings

Read on demand. Core rules live in [`CLAUDE.md`](../CLAUDE.md).

## People simulation (`src/world/sim/`)
- **The sim decides, characters/ draws.** `tickSim` runs once per frame (from `Npcs.tsx`); `Person` components only read their `Agent`. Never put behaviour in a component, or React / three imports in `sim/`.
- **Behaviour is generator scripts.** `yield` waits one tick, `yield* wait(s)`, `yield* goTo(a, x, z, speed)`. A `Script` owns its `cast`; `run(name, cast, make)` takes people from their `life` script and `join` / `leave` change the cast. Put releases (claims, queue places) in `finally`: a script that is cut short still runs it. Only recruit people with `a.free`. Never `run()` a scene from inside a cast member's own script: set `a.next` and return.
- **Needs** (warmth, food, fun, company, rest; 0..1) drain over time, and errands fill them. They only steer what people choose; never show them as scores or bars.
- **Adding a scene:** write the generator in `scenes.ts`, offer it in `choose()` (life.ts) or start it in `director.ts`, and add a check to `.claude/skills/playtest/sim.mjs`.
- **Colliders:** people who can leave their spot (`roams`, wanderers, scheduled) have none, so the nav grid is not rebuilt as they move; `stepElbows` keeps them apart.
- **Visitors:** NPCs with `visitor?: { stay?: [min, max] }` in `npcData.ts` start `gone` (not drawn, clicked, recruited or counted by any loop: every `sim.agents` loop must skip `a.gone`). `director.ts` `stepVisitors` brings each back at a staggered time through a random `LAYOUT.gates` entry (`arrive` script: `walkStraight` from `out` to the threshold, which ignores colliders and the world clamp, then `goTo` inward, then `life`). After the stay a `leave` script walks to the nearest gate and out, and its `finally` scrubs queues, audiences, ride queues, `occupied` and `reserved`, releases the camera follow, and sets `gone`. With no gates, visitors simply stay out. Never use `walkStraight` inside the map.
- **Testing:** `node .claude/skills/playtest/sim.mjs [--verbose]` fast-forwards two evenings without drawing and checks what people did. In the console: `__hako.ff(secs)`, `__hako.simReport()`.

## Maps
- **Now:** one map (Winter Market, with its London / hallway / Tokyo strips). `LAYOUT`, `WORLD` bounds, `scenery/`, `props/`, `npcData.ts`, the lighting mood and the HUD title all belong to it.
- **Later:** each map gets its own folder named by its Romaji id (e.g. `src/maps/fuyu-no-ichi/`) holding its layout, bounds, scenery, props, NPCs and mood (lighting, fog, palette accents). Shared code (`core/` materials, store, colliders, view, `characters/Character`, CameraRig, `fx/PencilEffects`, the HUD) stays map-agnostic.
- Don't do this split up front. Do it when the second map is actually added. Until then, avoid new hard-coded Winter Market assumptions in shared code (e.g. read positions from `LAYOUT`, not literals).

## Enterable buildings
Walk-in buildings: Xmas cottage (bespoke), Pub and Konbini (via `props/Enterable.tsx`). NPCs walk in and use them (pub bar and fire, konbini oden, cottage fireplace); the visitor sees inside by zooming in: when the camera zoom passes `CUTAWAY_ZOOM` and the focus is within `CUTAWAY_RANGE` of the building (`core/view.ts` `isCutaway`), the walls facing the camera (decided per frame from `camYaw`, so it works at every orbit) ease down to a curb and the roof squashes flat; zoomed out they stand again. To make another building enterable, render `<Enterable x z rotY W D wallH wall trim floor windows roof interior>` (rotY a multiple of PI/2), put everything above the walls (upper floor, roof, sign band) in `roof` and furniture in `interior`, and register furniture with `LocalColliders`. Rules:
- Walls get 0.3 m collider circles (r 0.3), the door gap is 2 m. Walls are thick, so the walkable interior is about 0.7 m smaller on every side: size the footprint accordingly (pub 8 x 6, konbini 8 x 6).
- NPCs and activity spots must stand on open floor, not in pockets behind a counter or between shelves: nav pads colliders by 0.4 and an NPC is itself a collider, so a spot with less than ~1.6 m clear around it fails the `npcs: reachable` check.
- The interior must read from the camera when zoomed in: whichever walls face the camera drop, so from the default view the +x / +z walls go; keep tall furniture (shelves, bar back, fireplace) against the back (-x/-z in the world) walls and below ~2.3 m, and leave the camera-side floor open so the NPCs inside are visible. The logic suite's `cutaway:` tests count tall parts on the camera side.
- Add an `-inside` `STOPS` entry in `playtest.mjs` for each interior (zoom 90, plus an orbited one) and add the building to the `cutaway:` tests.

## Adding an NPC
Add an entry to `src/world/characters/npcData.ts` (name, outfit, `lines` and optional `repeat` conversations, optional `schedule` per phase, optional `hobbies` for wanderers, either a fixed spot or waypoints). Lines are **overheard**: when the visitor clicks the NPC, the camera follows them and the HUD caption types their lines out in a loop, so write them as small talk to a companion or neighbour, never addressed to the visitor; there are no questions or choices. Every NPC also needs a `PEOPLE` entry in `src/world/sim/people.ts` (role, friends, needs; what a vendor sells), and friends deserve a `Talk` of their own there. NPCs then chat, shop, watch buskers, play and walk off to activities by themselves. Keep waypoints off colliders and out of the river. Full rules are in the `add-npc` skill.

