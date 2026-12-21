# North and South sections (planned)

Read on demand. Status: **plan only, nothing built yet.** Core rules live in [`CLAUDE.md`](../../CLAUDE.md); map rules in [`maps.md`](maps.md).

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

## Case change (needs `LAYOUT.diorama` + `WORLD` edits)

Today: diorama z -42..47, `WORLD` z -11..41, river z -16.5, far bank (scenery only) z -42..-20, 6 m of rim south of the hall.

Proposed (tune after a screenshot of the framed whole case):
- `diorama.minZ` -42 -> about -72, `diorama.maxZ` 47 -> about 88. `CameraRig` framing, `DisplayCase`, `Ground` and `Snow` already derive from `LAYOUT.diorama`, so they follow; `Trees.tsx` clumps, `Ground` `GRASS`/`FAR_BANK` and `Boundary` use literals or `WORLD` and need edits.
- `WORLD.minZ` -11 -> about -66 and `WORLD.maxZ` 41 -> about 84. `core/nav.ts` sizes its grid from `WORLD`; the river needs colliders along both banks with the bridge deck as the one crossing (today the bridge is not walkable).
- Glass top (30 m) stays; the Strasbourg spire and Old Town Hall tower must stay under it (about 24-26 m).

## Existing things that move

- Far bank (`LAYOUT.farBank`: lamps, cottages, pines, rocks, `farSkyline`) is replaced by the walkable north section; its dressing becomes the section's backdrop at the new north edge.
- Pagoda (14,-27) and Tokyo Tower (30,-31) stay as Tokyo backdrops: shift to the far NE corner of the new north edge, or keep them across a narrow canal at the east end.
- Gates `north`/`north-east` (z -10.4) and `south-*` (z 40.6) are re-thresholded to the new edges; `regions` and `strips` in `mapConfig.ts` gain north/south strips (HUD title card, camera hop buttons).

## Phases (each lands as its own PR with `pnpm verify`)

1. **Frame:** extend diorama and `WORLD`, ground, boundary, nav, trees, regions and camera framing, with empty sections. Screenshot the whole case, run `playtest.mjs --audits`.
2. **North:** walkable bridge and river colliders, Strasbourg then Nuremberg set pieces, colliders and glow, NPC routes.
3. **South:** Prague then Vienna, then the Tallinn corner, NPC routes and activities.
4. **Polish:** palette pass, `--audits` and `verify:full`, update `docs/features/maps.md`, `docs/src/architecture.md`, README.

Open question: whether to keep `WORLD` as one rectangle (simplest) or give the sections separate walk areas joined by the hallway.
