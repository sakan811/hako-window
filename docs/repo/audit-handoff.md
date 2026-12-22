# Audit handoff: fix batches

Findings from three read-only audits (3D models, graphics, performance) run on 2026-12-22 against the code merged in [PR 56](https://github.com/sakan811/hako-window/pull/56). Batches 1 (missing scenery and lights), 2 (quality, shadows and small wins), 3 (colour, light and screen), 4 (single model fixes) and 6 (the owner's decisions: the Riverside district and the district sky) have landed; the rest is open. Delete each batch when it lands, and this file with the last one.

Line numbers are from that day, so search for the symbol if one has moved. "Checked" = confirmed in the code a second time by the main session. Everything else was confirmed by the auditing agent only, so read the cited lines before editing.

## How to work through it

- One branch and one PR per batch, from `main`.
- Of batch 5 only the rest of 5.3 is left. It has been measured on a GPU (see below) and needs the owner's decision.
- Run `pnpm verify` before each commit and `pnpm verify:full` (about 3.5 min) after batch 5. The people sim is not seeded, so rerun a section that fails once before blaming the change. Restart the dev server first if you edited shared modules: hot reloading can leave two copies of a store and report people inside walls.
- Take before and after screenshots for every visual change. The audit screenshots were not kept.
- No GPU was available for the audits. Only 5.3 has been measured on one since; the shadow and quality changes that landed with batch 2 have not.

## Batch 5: draw calls (L, one PR per item)

Baseline, default view: London 4,167 colour + 4,104 normal-pass + 2,160 shadow draws (the last every 3rd frame at best); Tokyo about the same; the four outer cities 1,900-2,340 colour. Simulating every fix cut main-thread time from 66-87 to 15-20 ms in London and 44-56 to 14-16 ms in Vienna. Those times come from a busy machine: trust the ratios. They were taken before batch 1 mounted the missing scenery, so measure again first. Item 5.1 (mount only the people near the active layer) has landed: a district now holds 26-63 bodies instead of 261, and script time per frame fell by a fifth to a half in every view. Item 5.2 (`scenery/StaticBatch.tsx`) has landed too: whole-frame draws at the opening view went from 10,183 to 6,611 in London, 9,505 to 6,346 in Tokyo and 4,300-5,010 to 2,601-3,668 in the outer cities. Item 5.4 (`characters/mergeBody.ts`) went further than planned: each person is one skinned mesh, with the groups the poses already move as its bones, so no detail had to be hidden. With the quick half of 5.3, whole-frame draws at the opening view were then 2,886 in London, 2,817 in Tokyo, 1,129 in the Hall and 750-1,550 in the outer cities. Item 5.5 changed on measuring: turning off small casters at tiers 1 and 0 would have saved only 16-25 of about 2,900 draws a frame in London (the shadow map is redrawn every 4th or 6th frame there), while about 1,000 props were still drawn one by one, twice each, at every tier. So `StaticBatch` now also merges rides, swaying lamps and buildings inside their own moving group (`RIGID` in `core/batches.ts`): 1,592 draws in London, 1,748 in Tokyo, 645 in the Hall, 560-815 in the outer cities.

| # | Problem | Where | Fix | Expected |
|---|---|---|---|---|
| 5.3 | Rest of the outline pass: people, larger instanced meshes and moving props are still drawn a second time for the outline normals. Merged props count once per square, and parts under 3 pen strokes are skipped, instanced ones included (by their largest instance). | `fx/PencilEffects.tsx`, `trimNormalPass` | Write normals as a second output of the main pass. Touches every shader, MSAA and N8AO. Measured below: awaiting the owner's decision. | at most 2-3 ms at 1080p, under 1 ms at Retina size (L) |

### 5.3 measured on a GPU (2026-12-23)

Apple M4 (integrated GPU), Chrome on ANGLE Metal, dev mode, vsync off, opening views, blocks of 300 frames. Median ms per frame with the whole normal pass switched off, which is the most any rewrite could save:

| View | 1920x1080, tier 2 | 1440x810, tier 0 | 2880x1800, tier 2 |
|---|---|---|---|
| London | 15.4 to 12.2 | 9.8 to 7.5 | 26.1 to 25.6 |
| Tokyo | 15.9 to 12.5 | 10.5 to 7.7 | 27.3 to 26.2 |
| Strasbourg | 10.8 to 9.5 | 5.5 to 4.8 | 24.4 to 23.6 |
| Hall | 10.6 to 9.2 | 5.4 to 4.6 | 24.1 to 23.3 |

At 1080p the draw calls (CPU) are the limit; at Retina size the GPU is, and no view reaches 60 fps there with or without the pass. Close-ups at zoom 48 gain 1 ms or less at every size.

These were taken before small instanced meshes were left out of the pass. That cut 77-136 draws a frame in London and Tokyo and 14-24% of the CPU time spent in the pass. In the same run about 2.5 ms (tier 0) was still left for a rewrite to save, and 0.9 ms at Retina size in London.

`setLook` in `Npcs.tsx` was measured and is fine. Leave it alone.

## Not covered by the audits

Real GPU time (beyond 5.3) and flicker, real touch devices, AO and MSAA on screen, follow and photo cameras, fireworks and lantern events, full orbits, most rooms, evening and pre-dawn light, and close-ups of each NPC.
