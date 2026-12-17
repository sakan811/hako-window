# Enterable buildings

Read on demand. Core rules live in [`CLAUDE.md`](../../CLAUDE.md).

Walk-in buildings: Xmas cottage (bespoke), Pub and Konbini (via `props/Enterable.tsx`). NPCs walk in and use them (pub bar and fire, konbini oden, cottage fireplace); the visitor sees inside by zooming in: when the camera zoom passes `CUTAWAY_ZOOM` and the focus is within `CUTAWAY_RANGE` of the building (`core/view.ts` `isCutaway`), the walls facing the camera (decided per frame from `camYaw`, so it works at every orbit) ease down to a curb and the roof squashes flat; zoomed out they stand again. To make another building enterable, render `<Enterable x z rotY W D wallH wall trim floor windows roof interior>` (rotY a multiple of PI/2), put everything above the walls (upper floor, roof, sign band) in `roof` and furniture in `interior`, and register furniture with `LocalColliders`. Rules:
- Walls get 0.3 m collider circles (r 0.3), the door gap is 2 m. Walls are thick, so the walkable interior is about 0.7 m smaller on every side: size the footprint accordingly (pub 8 x 6, konbini 8 x 6).
- NPCs and activity spots must stand on open floor, not in pockets behind a counter or between shelves: nav pads colliders by 0.4 and an NPC is itself a collider, so a spot with less than ~1.6 m clear around it fails the `npcs: reachable` check.
- The interior must read from the camera when zoomed in: whichever walls face the camera drop, so from the default view the +x / +z walls go; keep tall furniture (shelves, bar back, fireplace) against the back (-x/-z in the world) walls and below ~2.3 m, and leave the camera-side floor open so the NPCs inside are visible. The logic suite's `cutaway:` tests count tall parts on the camera side.
- Add an `-inside` `STOPS` entry in `playtest.mjs` for each interior (zoom 90, plus an orbited one) and add the building to the `cutaway:` tests.

