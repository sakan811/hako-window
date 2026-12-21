# North and South sections (planned)

Read on demand. Status: **phase 1 (the frame) is built; the sections are still empty ground.** Core rules live in [`CLAUDE.md`](../../CLAUDE.md); map rules in [`maps.md`](maps.md).

Goal: the hallway's two ends open onto two new continental-Europe Christmas-market sections, so the case grows from three W-E strips to a cross: **North** across the river, **South** beyond the market hall. Each section is split W/E like the London/Tokyo strips, with the hallway axis (x = 0) running through.

## Cities (research summary)

Sources are travel round-ups, so treat dates and rankings as flavour, not fact. Re-check before putting any number on a signboard.

| Section | Strip | City | Set pieces to model (small, chunky, colored pencil) |
|---|---|---|---|
| North | west | **Strasbourg** | cathedral spire backdrop, half-timbered Grande Ile / Petite France houses, giant tree, ~300-chalet market (founded 1570, "Capital of Christmas"), stork on a chimney |
| North | east | **Nuremberg** | Hauptmarkt with red-and-white canopy stalls, Frauenkirche front, gilded Schoener Brunnen fountain, Christkind on the balcony, lebkuchen and bratwurst-in-a-bun stalls (market dates to 1628) |
| South | west | **Prague** | Old Town Hall tower with the Astronomical Clock, twin-spired Tyn church, trdelnik stalls, tree in the square |
| South | east | **Vienna** | Rathaus (city hall) with a skating trail through the park, punch huts, Vienna Children's Choir stage |
| South | corner | Tallinn (small) | Town Hall Square tree (said to be Europe's first public tree, 1441), Raeapteek front |

Spares if a slot opens: Quebec City, Chicago (Christkindlmarket), Sapporo (Munich market). Not enough reliable material found for Seoul.

## Case change (phase 1, done)

- `LAYOUT.diorama` is now z -92..97 (was -42..47). `LAYOUT.fuyuCore` keeps the original z -42..47: the far bank, river, pagoda, Tokyo Tower, hedge rows and margin pine clumps are laid out against it, so they did not move. **Nothing from the original layout is removed or relocated.**
- New ground: `Ground.tsx` has a grass plane for the North (z -92..-42, beyond the far bank) and the grass plane already ran to `diorama.maxZ` (South). `bermY` now rises only on the east margin of the original map and fades out before z 46, so the South has no ridge.
- `Snow` count doubled, shadow camera widened to +-100 with a 4096 map, original margin pine clumps and snow scatter pinned to `fuyuCore` so their layout is unchanged.
- `WORLD` (walkable bounds, nav grid, fence) is **unchanged**; the sections are not walkable yet. Phases 2 and 3 extend it.

Original far-bank dressing (lamps, cottages, pines, skyline), pagoda and Tokyo Tower stay where they are; the North section starts beyond them (z < -42), reached over the bridge.

## Gates and regions (phases 2 and 3)

Gates `north`/`north-east` (z -10.4) and `south-*` (z 40.6) stay as they are; the sections add their own openings. `regions` and `strips` in `mapConfig.ts` gain north/south strips (HUD title card, camera hop buttons).

## Phases (each lands as its own PR with `pnpm verify`)

1. **Frame (done):** extend the diorama, ground, berm, snow, shadows; empty sections. `WORLD`, nav, boundary and regions follow in phases 2 and 3.
2. **North:** walkable bridge and river colliders, Strasbourg then Nuremberg set pieces, colliders and glow, NPC routes.
3. **South:** Prague then Vienna, then the Tallinn corner, NPC routes and activities.
4. **Polish:** palette pass, `--audits` and `verify:full`, update `docs/features/maps.md`, `docs/src/architecture.md`, README.

Open question: whether to keep `WORLD` as one rectangle (simplest) or give the sections separate walk areas joined by the hallway.
