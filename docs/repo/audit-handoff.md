# Audit handoff: fix batches

Findings from three read-only audits (3D models, graphics, performance) run on 2026-12-22 against the code merged in [PR 56](https://github.com/sakan811/hako-window/pull/56). Batches 1 (missing scenery and lights), 2 (quality, shadows and small wins) and 3 (colour, light and screen) have landed; the rest is open. Delete each batch when it lands, and this file with the last one.

Line numbers are from that day, so search for the symbol if one has moved. "Checked" = confirmed in the code a second time by the main session. Everything else was confirmed by the auditing agent only, so read the cited lines before editing.

## How to work through it

- One branch and one PR per batch, from `main`. Batch 5 is best split into one PR per item.
- Suggested order: 4, then 5. Batch 6 is decisions for the owner. Ask before starting any of it.
- Run `pnpm verify` before each commit and `pnpm verify:full` (about 3.5 min) after batch 5. The people sim is not seeded, so rerun a section that fails once before blaming the change. Restart the dev server first if you edited shared modules: hot reloading can leave two copies of a store and report people inside walls.
- Take before and after screenshots for every visual change. The audit screenshots were not kept.
- No GPU was available, so no GPU time has been measured. If you have one, check batch 5 on it, and the shadow and quality changes that landed with batch 2.
- PR 56 was merged without the independent review that CLAUDE.md asks for. A `bug-hunter` pass over `core/nav.ts`, `sim/core.ts` (`walkStep`), `sim/director.ts` and `sim/dog.ts` would close that gap.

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

Baseline, default view: London 4,167 colour + 4,104 normal-pass + 2,160 shadow draws (the last every 3rd frame at best); Tokyo about the same; the four outer cities 1,900-2,340 colour. Simulating every fix cut main-thread time from 66-87 to 15-20 ms in London and 44-56 to 14-16 ms in Vienna. Those times come from a busy machine: trust the ratios. They were taken before batch 1 mounted the missing scenery, so measure again first.

| # | Problem | Where | Fix | Expected |
|---|---|---|---|---|
| 5.1 | Everyone is mounted and animated in every section and room (about 8,400 meshes). | `characters/Npcs.tsx:301`, `characters/Character.tsx` | Mount `<Person>` only for people in the active section, checked twice a second with a margin. At least skip `useFrame` when hidden. | 10-20 % in London, about half in rooms (M) |
| 5.2 | Static props are thousands of single meshes: 2,310 in London with 112 material combinations. | `props/parts.tsx:71, 102`; the stall files | A `<StaticBatch>` that merges static children by material and shadow flags. Leave out `StallShutter`, dropping walls and anything animated. Keep the originals for the audits in dev. | 35-40 % (M-L) |
| 5.3 | The scene is drawn twice for the outline normals. | `fx/PencilEffects.tsx:179` | Quick: tag parts under about 2 px `noNormalPass`. Full: write normals as a second output of the main pass. | 25-50 % (S-M / L) |
| 5.4 | About 32 draws per person at every zoom. | `characters/CharacterParts.tsx:39` | Below zoom 35 hide face, mitten and boot detail and cut segments. Later merge or instance by bone. | 10-25 % (S, then L) |
| 5.5 | Quality tiers never reduce draw calls. | `App.tsx:171-184`, `core/quality.ts` | At tiers 1 and 0 apply 5.3 and 5.4 and turn off small casters. The tiers themselves work since batch 2. | low tiers only (S) |
| 5.6 | Touch devices download AO code they do not use. | N8AO import | Lazy-load on first use. | about 65 of 610 kB gzip (S-M) |

`setLook` in `Npcs.tsx` was measured and is fine. Leave it alone.

## Batch 6: decisions for the owner

1. **River, bridge and north promenade.** `River`, `RiverFx`, `RiverMist`, `Bridge`, `NorthPromenade`, `FarBankRocks`, `FarBankSkyline`, `Pagoda`, `TokyoTower` and `FarBankSetPieces` (`props/Streetscape.tsx`) are finished but no section covers z -41..-15. Restore them, or delete them and correct CLAUDE.md?
2. **A glass case and sky per district.** `DisplayCase` mounts only on the hub, so stars, moon and aurora never show in a district and noon sits in a dark void. `usesDioramaCase` in `core/sections.ts:23` is read but never set. Full: a light case per section in `scenery/SectionStage.tsx`. Minimum: blend the background from `P.gallery` toward `day.skyLow`.

## Found while fixing

- `playtest/phone.mjs` is out of date: its "next / previous" and "tap follows a person" steps run on the hub, where nobody is drawn and a tap opens a district. They fail on `main` from before batch 3 as well. Enter a section first.
- On a landscape phone the first whisper card sits under the gesture card (`l844 first load: overlap`).

## Not covered by the audits

Real GPU time and flicker, real touch devices, AO and MSAA on screen, follow and photo cameras, fireworks and lantern events, full orbits, most rooms, evening and pre-dawn light, and close-ups of each NPC.
