# Audit handoff: fix batches

Findings from three read-only audits (3D models, graphics, performance) run on 2026-12-22 against the code merged in [PR 56](https://github.com/sakan811/hako-window/pull/56). **Nothing here is fixed yet.** Delete each batch when it lands, and this file with the last one.

Line numbers are from that day, so search for the symbol if one has moved. "Checked" = confirmed in the code a second time by the main session. Everything else was confirmed by the auditing agent only, so read the cited lines before editing.

## How to work through it

- One branch and one PR per batch, from `main`. Batch 5 is best split into one PR per item.
- Suggested order: 1, 2, 3, 4, 5. Batch 6 is decisions for the owner. Ask before starting any of it.
- Run `pnpm verify` before each commit and `pnpm verify:full` (about 3.5 min) after batches 1, 2 and 5. Batch 1 adds colliders, so expect the audits and the people sim to complain about routes and seats at first.
- Take before and after screenshots for every visual change. The audit screenshots were not kept.
- No GPU was available, so no GPU time has been measured. If you have one, check batches 2 and 5 on it.
- PR 56 was merged without the independent review that CLAUDE.md asks for. A `bug-hunter` pass over `core/nav.ts`, `sim/core.ts` (`walkStep`), `sim/director.ts` and `sim/dog.ts` would close that gap.

## Batch 1: missing scenery and lights (S-M, most visible)

Main cause: commit `17c03a7` split `FuyuSection.tsx` into London, Hall and Tokyo and dropped most shared scenery. 25 finished component files are never mounted.

| # | Problem | Where | Fix |
|---|---|---|---|
| 1.1 | Grand Tree Plaza has no tree, though the `big-tree` activity still sends people to admire it. London is almost treeless. Checked. | `sections/HallSection.tsx`; `scenery/Trees.tsx:55` (`BigTree`) | Export `BigTree` and `HallTree`, mount them in the Hall. Give `Trees` a `bounds` prop for London and Tokyo. |
| 1.2 | People sit in mid-air: benches are not mounted but their seats are. Checked for `bench-*`; by code only for `pocket-bench-*`, `chestnut-roaster` and `lawn-*`. | `interact/activities.ts:76-81, 215, 219, 285-288`; `props/Bench.tsx` | Mount `Benches` in the Hall, `PocketProps` and `LawnScenes` in London and Tokyo by bounds. Otherwise remove those activities. |
| 1.3 | Strasbourg, Nuremberg, Prague and Vienna have no street lamps, festoons or light pools. Nuremberg's festoon posts poke bare through the awnings. Checked. | the four files in `sections/`; `scenery/Lamps.tsx`, `Festoon.tsx`, `LightPools.tsx` | Mount all three with `bounds`. The data for these cities already exists. `LightPools` needs a new `bounds` prop (1.5). |
| 1.4 | The same four cities, and 5 rooms (shrine, Strasbourg cathedral, Frauenkirche, Prague Town Hall, Rathaus), have no warm light on surfaces and people. Checked for the cities. | `fx/WarmLights.tsx:36-92` (`buildSources`) | Share one source list with `LightPools` and add the five rooms. |
| 1.5 | Light pools, steam, snow and sky lanterns draw in the empty space around a district. | `scenery/LightPools.tsx:39-190`, `scenery/Snow.tsx:12-16`, `fx/Steam.tsx`, `fx/SkyLanterns.tsx` | Filter by section: `inSection()` in `core/sections.ts:146`, or a `bounds` prop like `Lamps` has. |
| 1.6 | The main street is blank in Nuremberg, Prague and Vienna; paths stop dead in snow. | `scenery/StrasbourgStreet.tsx` (draws the north street), `scenery/SouthStreet.tsx` (unmounted) | Split the street out of `StrasbourgStreet` and mount it in Nuremberg too. Mount `SouthStreet`, clipped by bounds, in Prague and Vienna. |
| 1.7 | Landmark tops are cut off on arrival: Elizabeth Tower's clock, the cathedral spire, the Tyn spires. | `cx` / `cz` / `defaultZoom` in `core/sections.ts` | Try `defaultZoom` 13-14, or move the centre a few metres toward -x/-z. Check by screenshot. |

Also unmounted, worth restoring by bounds while here: `PathLanterns`, `Vignettes` (11 hidden scenes), `Streetscape`, `Boundary`. The unmounted models were never rendered in the audit, so check how they look. Remaining unmounted files: `props/` CrateStalls, EntranceGate, Pavilion, Signboards; `scenery/` Birds, DomedHall, Pagoda, Smoke, TokyoTower, plus the river set in batch 6. Decide per file: mount or delete.

**Done when:** all seven sections have trees or street furniture as designed, lit lamps, no floating sitters and nothing glowing outside the slab, and `pnpm verify:full` passes.

## Batch 2: quality, shadows and small wins (S-M)

| # | Problem | Where | Fix |
|---|---|---|---|
| 2.1 | Smooth machines drop to the lowest quality after about 12 s, for good. drei's monitor starts at factor 0.5, so the first improvement lowers quality; every step also counts as a flip-flop, and the fallback is permanent. Checked. | `src/App.tsx:169-185` | Pass `factor={1}`, drop `flipflops={3}`, and make the fallback keep the current tier. |
| 2.2 | The shadow camera covers 200 x 200 m for a 40-50 m section and sits 39-49 m from the origin, so at low sun the outer districts lose their shadows (Prague at golden hour draws 22 of 1,137 casters, Vienna at sunrise 232 of 1,206). Frustum checked. | `fx/Lighting.tsx:15, 66-86`; `core/daycycle.ts:46-49` | Centre the light target on the active section or room, put the light at target + direction x 120, shrink the frustum to about +-40 m. 2048 is then sharper than 4096 is today. Check bias and edges. |
| 2.3 | Geometries leak on every section visit (Tokyo 134, London 104, Hall 72). | `useMemo(() => new ...Geometry())`: `scenery/Ground.tsx:147`, `ChristmasHouseInterior.tsx:545`, `Shrine.tsx:122`, `YukitsuriPines.tsx:22-28`, `StrasbourgStreet.tsx:64`, others | `useDisposable` (`props/parts.tsx:15`), or module constants for fixed sizes. |
| 2.4 | Matrices are recomputed twice per frame (14 of 75 ms in London, 22 of 48 ms in the konbini). | both scene passes | Update once, then `scene.matrixWorldAutoUpdate = false` for the normal pass. Small gain alone; most comes with 5.1. |
| 2.5 | The crowd check compares everyone with everyone (1.9 of 4.4 ms sim time). | `sim/core.ts:544` (moved slightly in PR 56) | Compare squared distance before `Math.hypot`, or use a coarse grid. |
| 2.6 | Every `Box` and `Cyl` casts a shadow, even 2 cm trim (London 2,160 shadow draws). | `props/parts.tsx:71, 102` | Default `castShadow` off when the smallest side is under about 5 cm. |

**Done when:** the hub stays at top quality for 60 s on a smooth machine, Prague and Vienna cast shadows at sunrise and golden hour, and repeat section visits keep `renderer.info.memory.geometries` flat.

## Batch 3: colour, light and screen (S-M, needs a visual eye)

| # | Problem | Where | Fix |
|---|---|---|---|
| 3.1 | Pencil constants are sRGB values in a linear buffer: night ink is lighter than what it outlines and blacks turn flat purple. | `fx/pencilEffect.ts:240, 245, 255` | Linear ink about (.043, .027, .023), graphite about (.022, .027, .064). Replace the black floor with a small lift near `P.gallery`. Then re-tune the hatch thresholds (`:203`, `:205`) and raise the night light a little in the same change. |
| 3.2 | `glow()` falls to 10 % by day, so the London ice rink, igloo and hub portal rings turn black and flames go out. | `core/daycycle.ts:236, 388`; `core/materials.ts:301-306`; `props/IceRink.tsx:97, 174` | Ice and igloo: `pencil(P.coolLight, { kind: 'snow' })`. Add `glow(color, k, { always: true })` for flames, embers and portal rings. |
| 3.3 | Trees and hedges look self-lit at night. | `core/materials.ts:176-177, 215` | Scale the foliage lift by current light and derive the 0.1-0.42 range from `day.keyI`. |
| 3.4 | At night a room's empty table is brighter than the room. | `scenery/RoomStage.tsx:29` | Use `P.floorWood` or `P.wood`. Do it after 1.4. |
| 3.5 | Speech bubbles: washed-out glyphs in a square outline. | `characters/Bubble.tsx:26`, `characters/Npcs.tsx:184` | Set `colorSpace = SRGBColorSpace` and tag the quad `noNormalPass`. Same tag may be missing on `props/MarketHall.tsx:182` and `LightPools`. |
| 3.6 | Phones do not open on the whole case (zoom 26.6 or 5; a 390 px screen needs about 1.7). First frame not reproduced. | `characters/CameraRig.tsx:297, 875-882`; `core/rabbit.ts:44` | On the hub use `Math.min(OVERVIEW_ZOOM, width / CASE_FIT_W, height / CASE_FIT_H)` in all three places. Test with `phone.mjs`. |
| 3.7 | The tilt-shift blur turns snowflakes into small X shapes. | `fx/pencilEffect.ts:98-108` | 8 taps in two staggered rings, or cut the radius from 3.5 to about 1.5 px. |
| 3.8 | The outline wobble ignores reduced motion. | `fx/pencilEffect.ts:345` | Skip the time step when `motion.reduced`. |
| 3.9 | No antialiasing on phones and low tiers. | `App.tsx:86, 138, 176`; `fx/PencilEffects.tsx:176` | Final SMAA or FXAA when `multisampling === 0`. Measure the cost first. |
| 3.10 | Rim light uses a perspective view direction with an orthographic camera (tiny effect). | `core/materials.ts:263` | `vec3(0., 0., 1.)`, multiplied by `day.stars`. |

Do 3.1 first and on its own: it shifts the whole night picture, and 3.3 and 3.4 should be judged after it. Read `docs/visuals/palette-pastel-comfort.md` before choosing colours.

## Batch 4: single model fixes (S each)

| # | Problem | Where | Fix |
|---|---|---|---|
| 4.1 | Snow slabs float above three landmark roofs (0.5 m on the Kaiserburg, 0.2 m on the others). | `props/Kaiserburg.tsx:75`, `TownHall.tsx:149`, `Rathaus.tsx:205` | Place snow at the roof slab's centre plus about 0.13 m along its normal. Kaiserburg slope: `atan2(2.6, 1.9)`. |
| 4.2 | The Prague Town Hall bay is a grey drum covering a window and overhanging the corner. | `props/TownHall.tsx:39, 144-145` | Remove the x 3.5 window pair, centre the bay there, use small lit panes, add a corbel and cap. |
| 4.3 | Koi pond bridge rails float above their posts. | end of `props/KoiPond.tsx` | Split the rail into 4 segments that follow the post tops; full-height end posts. |
| 4.4 | Rink scratches look like brown planks. | `props/IceRink.tsx:132-152` | Copy the Vienna trail: `P.snow`, 0.006 high. |
| 4.5 | The frozen canal and the Vienna skating trail read as grass. | `scenery/StrasbourgStreet.tsx`, `scenery/ViennaSquare.tsx` | `P.coolLight` for the ice, a few cracks. Do it with 3.2. |
| 4.6 | Reindeer are all boxes, and the tail swings with the head. | `props/ReindeerPen.tsx` (about line 102) | Move the tail out of `<Sway>`; capsule body, sphere head. |
| 4.7 | Sake barrels sit inside the charm counter; mug and jar shelves hang over low walls. | `props/ShrineRooms.tsx:148-150`; `props/MoreAnnexes.tsx:103, 124` | Move the barrels to a free corner; add shelf posts or lower the shelves to about 0.8. |
| 4.8 | Many stalls show blank red backs to the default camera. The facings are documented exceptions, so do not rotate them. | `props/AlsaceStalls.tsx:115-128`, `NurembergMarket.tsx:220`, Prague stalls | Move the plank lines to z -1.01 (outside face); add a shutter, wreath or crates. |
| 4.9 | Shrine roof slightly skewed (plausible, barely visible). | `props/Shrine.tsx:88-89` | Put the scale on an outer group, as Kaminarimon does. |

## Batch 5: draw calls (L, one PR per item)

Baseline, default view: London 4,167 colour + 4,104 normal-pass + 2,160 shadow draws (the last every 3rd frame at best); Tokyo about the same; the four outer cities 1,900-2,340 colour. Simulating every fix cut main-thread time from 66-87 to 15-20 ms in London and 44-56 to 14-16 ms in Vienna. Those times come from a busy machine: trust the ratios.

| # | Problem | Where | Fix | Expected |
|---|---|---|---|---|
| 5.1 | Everyone is mounted and animated in every section and room (about 8,400 meshes). | `characters/Npcs.tsx:301`, `characters/Character.tsx` | Mount `<Person>` only for people in the active section, checked twice a second with a margin. At least skip `useFrame` when hidden. | 10-20 % in London, about half in rooms (M) |
| 5.2 | Static props are thousands of single meshes: 2,310 in London with 112 material combinations. | `props/parts.tsx:71, 102`; the stall files | A `<StaticBatch>` that merges static children by material and shadow flags. Leave out `StallShutter`, dropping walls and anything animated. Keep the originals for the audits in dev. | 35-40 % (M-L) |
| 5.3 | The scene is drawn twice for the outline normals. | `fx/PencilEffects.tsx:179` | Quick: tag parts under about 2 px `noNormalPass`. Full: write normals as a second output of the main pass. | 25-50 % (S-M / L) |
| 5.4 | About 32 draws per person at every zoom. | `characters/CharacterParts.tsx:39` | Below zoom 35 hide face, mitten and boot detail and cut segments. Later merge or instance by bone. | 10-25 % (S, then L) |
| 5.5 | Quality tiers never reduce draw calls. | `App.tsx:171-184`, `core/quality.ts` | At tiers 1 and 0 apply 5.3 and 5.4 and turn off small casters. Needs 2.1 first. | low tiers only (S) |
| 5.6 | Touch devices download AO code they do not use. | N8AO import | Lazy-load on first use. | about 65 of 610 kB gzip (S-M) |

`setLook` in `Npcs.tsx` was measured and is fine. Leave it alone.

## Batch 6: decisions for the owner

1. **River, bridge and north promenade.** `River`, `RiverFx`, `RiverMist`, `Bridge`, `NorthPromenade`, `FarBankRocks` and `FarBankSkyline` are finished but no section covers z -41..-15. Restore them, or delete them and correct CLAUDE.md?
2. **A glass case and sky per district.** `DisplayCase` mounts only on the hub, so stars, moon and aurora never show in a district and noon sits in a dark void. `usesDioramaCase` in `core/sections.ts:23` is read but never set. Full: a light case per section in `scenery/SectionStage.tsx`. Minimum: blend the background from `P.gallery` toward `day.skyLow`.

## Not covered by the audits

Real GPU time and flicker, real touch devices, AO and MSAA on screen, follow and photo cameras, fireworks and lantern events, full orbits, most rooms, evening and pre-dawn light, and close-ups of each NPC.
