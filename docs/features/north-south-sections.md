# North and South sections (planned)

Read on demand. Status: **phase 1 (the frame), the North (access, Strasbourg, Nuremberg) and the South access plus Prague (3a, `WORLD` to z 90) are built; Vienna (3b) and the Tallinn corner are still empty ground.** Core rules live in [`CLAUDE.md`](../../CLAUDE.md); map rules in [`maps.md`](maps.md).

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
   - **Done (2a):** footbridge, promenade, `WORLD` to z -86, `NO_GO`.
   - **Done (2b), Strasbourg Winter Market** (`LAYOUT.strasbourg`, x -41..-5.3, z -86..-42.4): the main street continues the hallway axis x 0 north to z -80 (hedge kerbs at x +-5.3 with side openings at z -49.5..-44.5, -64..-54 and -76..-71, mirrored for Nuremberg; closing hedge at z -80; the promenade end was already open) and its west gaps lead to lane A (south), lane B (into the square) and lane C (cathedral forecourt). Cathedral (-27.5, -81.5) with a ~25 m spire; Petite France: 5 half-timbered houses along a walkable frozen canal on the west edge and 3 on the north edge, a stork on the nest of the (-38, -56.1) house; the giant ~14 m tree in a cobbled square at (-20, -60) ringed by 12 chalets (reused `MarketStall` plus new `AlsaceChalet`: bredele, vin chaud, bretzel, pain d'epices, baubles); a tarte flambee cart (-12.5, -77); a nativity crib (-37, -76.2). Four hand-written NPCs (Lotte, Mamie Odile, Ines, Paul) plus a keeper for every stall (`staffData.ts`) and `sb-*` ACTIVITIES. The east side of the street is Nuremberg's.
   - **Done (2c), Nuremberg Christkindlesmarkt** (`LAYOUT.nuremberg`, x 5.3..41, z -86..-42.4): the east kerb openings (z -49.5..-44.5, -64..-54, -76..-71) lead to lane A' (the aisle z -46.8 between two rows of 7 red-and-white striped stalls, 14 in all), lane B' into the Hauptmarkt (21, -60) with the ~10 m gilded Schoener Brunnen (fenced basin, golden wish ring), lane C' to the Frauenkirche front (21, -82.2; stepped gable ~16 m, clock with the Maenleinlaufen, porch roof = balcony with the Christkind figure), and lane D' (the quay) in front of 5 half-timbered houses on the east edge; 2 more houses on the north edge, a Rostbratwurst grill cart (29, -76.5), 2 stalls facing the fountain and the Kaiserburg castle backdrop on the north-east edge (35, -82.8; round + pentagonal tower, wall, footing colliders). Stall goods: lebkuchen, bratwurst, Zwetschgenmaennle, Feuerzangenbowle, toys, glass baubles (`NurembergMarket.tsx`). Five hand-written NPCs (Christkind performer, baker Kunigunde, Fritzi, tourists Theo and Mei) plus a keeper for every stall (`staffData.ts`), `nb-*` ACTIVITIES, lamps, festoons across the aisle and the Hauptmarkt loop, light pools. The street's closing hedge (z -80) and the hedge at z -42.4 are unchanged.
3. **South:** Prague then Vienna, then the Tallinn corner, NPC routes and activities.
   - **Done (3a), access and Prague** (`LAYOUT.south`, `LAYOUT.prague`): `WORLD` now runs z -86..90 (nav grid, no-go and the fence follow; new fence at z 90.5). The old south fence (z 41.5) and the 30-pine row stay: the fence got a collider chain (open at the two south gates and at two new openings beside the hall, x +-18), and the pines are left out only in `LAYOUT.south.pineGaps` (the four openings and the boulevard strip, where the south-strip clump pines stood). Behind them runs the cobbled **boulevard** (z 45.2, x -39.5..39.5) with a hedge on each side (openings: gates, hall flanks, the Prague lane x -21.5, the Vienna lane x 21.5), and the **main street** continues the hallway axis along x +-5.3 from z 47.3 to a closing hedge at z 86 (kerb openings z 50.5..55.5, 62..73, 78..83, mirrored for Vienna). Regions `south-promenade`, `south-street`, `prague` (with Tyn church, Old Town Hall, Old Town Square, burgher houses) and `vienna`, strips Prague / Vienna in the HUD (Vienna is a placeholder for 3b).
   - **Prague Old Town Square** (x -41..-5.3, z 47.3..90): the Tyn church (-29, 52.5) and the Old Town Hall with its ~25 m tower and animated Astronomical Clock (-13.5, 52.5) on the north edge facing +z, the Prague lane (x -21.5) between them, a cobbled ice-less square with the Jan Hus monument (-21.5, 67.6) on the lane axis, a ~12 m tree (-13.5, 67.6), 14 wooden stalls in two facing rows (z 59.2 and 76) plus two beside the monument (trdelnik with spinning spits, klobasa, medovina, toys, Bohemian glass), a nativity crib (-33.2, 63.3) with an animal pen (-33, 69.8: three sheep, a lamb, a goat), and 14 pastel burgher houses (west edge facing +x, south edge two-storey facing -z). Five hand-written NPCs (Zdenka, Honza, Bara, Milos, Eliska) plus a keeper for every stall, `pg-*` ACTIVITIES, lamps, festoons, light pools.
4. **Polish:** palette pass, `--audits` and `verify:full`, update `docs/features/maps.md`, `docs/src/architecture.md`, README.

Open question: whether to keep `WORLD` as one rectangle (simplest) or give the sections separate walk areas joined by the hallway.
