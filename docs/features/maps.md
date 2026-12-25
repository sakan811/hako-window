# Maps

Read on demand. Core rules live in [`CLAUDE.md`](../../CLAUDE.md).

- **Now:** one map (Fuyu Market, a winter market in nine sections in one case: Strasbourg and Nuremberg north, the Riverside below them, the hallway with London and Tokyo in the middle, Prague and Vienna south, the Christmas Grove at the south end; see [`north-south-sections.md`](north-south-sections.md)). `LAYOUT`, `WORLD` bounds (x ±40, z -86..122), `LAYOUT.diorama` (x ±56, z -92..130), `core/sections.ts` (the nine districts and their overview tiles), `scenery/`, `props/`, `characters/npcs/`, the lighting mood and the HUD title all belong to it.
- **Later:** each map gets its own folder named by its id (e.g. `src/maps/fuyu-market/`) holding its layout, bounds, scenery, props, NPCs and mood (lighting, fog, palette accents). Shared code (`core/` materials, store, colliders, view, `characters/Character`, CameraRig, `fx/PencilEffects`, the HUD) stays map-agnostic.
- A new named area or room needs a tour stop (`core/tourStops.ts`, see [`guided-tour.md`](guided-tour.md)).
- Don't do this split up front. Do it when the second map is actually added. Until then, avoid new hard-coded Fuyu Market assumptions in shared code (e.g. read positions from `LAYOUT`, not literals).


## Winter gift corner (Fuyu Market)
`props/AdventStall.tsx` (west carol lane, `LAYOUT.adventStall`): advent-calendar board of 24 doors as one `instancedMesh` (five lit), ribbon spools and gifts; NPCs "open an advent door" via `ACTIVITIES` (`advent-stall`, kind `wish`). `props/SnowGlobeMaker.tsx` (`LAYOUT.snowGlobeMaker`, market hall west bay): work table, two glass domes and a seated maker (static prop, no NPC).
