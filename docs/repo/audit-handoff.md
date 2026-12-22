# Audit handoff: fix batches

Findings from three read-only audits (3D models, graphics, performance) run on 2026-12-22 against the code merged in [PR 56](https://github.com/sakan811/hako-window/pull/56). Batches 1 (missing scenery and lights), 2 (quality, shadows and small wins), 3 (colour, light and screen) and 4 (single model fixes) have landed; the rest is open. Delete each batch when it lands, and this file with the last one.

Line numbers are from that day, so search for the symbol if one has moved. "Checked" = confirmed in the code a second time by the main session. Everything else was confirmed by the auditing agent only, so read the cited lines before editing.

## How to work through it

- One branch and one PR per batch, from `main`. Batch 5 is best split into one PR per item.
- Next is batch 5. Batch 6 is decisions for the owner. Ask before starting any of it.
- Run `pnpm verify` before each commit and `pnpm verify:full` (about 3.5 min) after batch 5. The people sim is not seeded, so rerun a section that fails once before blaming the change. Restart the dev server first if you edited shared modules: hot reloading can leave two copies of a store and report people inside walls.
- Take before and after screenshots for every visual change. The audit screenshots were not kept.
- No GPU was available, so no GPU time has been measured. If you have one, check batch 5 on it, and the shadow and quality changes that landed with batch 2.
- PR 56 was merged without the independent review that CLAUDE.md asks for. A `bug-hunter` pass over `core/nav.ts`, `sim/core.ts` (`walkStep`), `sim/director.ts` and `sim/dog.ts` would close that gap.

## Batch 5: draw calls (L, one PR per item)

Baseline, default view: London 4,167 colour + 4,104 normal-pass + 2,160 shadow draws (the last every 3rd frame at best); Tokyo about the same; the four outer cities 1,900-2,340 colour. Simulating every fix cut main-thread time from 66-87 to 15-20 ms in London and 44-56 to 14-16 ms in Vienna. Those times come from a busy machine: trust the ratios. They were taken before batch 1 mounted the missing scenery, so measure again first. Item 5.1 (mount only the people near the active layer) has landed: a district now holds 26-63 bodies instead of 261, and script time per frame fell by a fifth to a half in every view. Item 5.2 (`scenery/StaticBatch.tsx`) has landed too: whole-frame draws at the opening view went from 10,183 to 6,611 in London, 9,505 to 6,346 in Tokyo and 4,300-5,010 to 2,601-3,668 in the outer cities.

| # | Problem | Where | Fix | Expected |
|---|---|---|---|---|
| 5.3 | Rest of the outline pass: people and moving props are still drawn a second time for the outline normals. The quick half has landed (merged props count once per square, parts under 3 pen strokes are skipped). | `fx/PencilEffects.tsx`, `trimNormalPass` | Write normals as a second output of the main pass. Touches every shader, MSAA and N8AO, so try 5.4 first and measure again on a GPU. | most of what the pass still costs (L) |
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

- Now and then the people sim reports someone frozen in a ride queue (Prague's wheel once, the star flyer once at 95 s). Likely cause: `ride()` in `sim/scenes.ts` looks at `giveUp` (35 s) only between steps, and each step up the queue may spend another 25 s in `goTo`, so a wait can pass the 75 s limit. In all it has shown up four times (up to 104 s), in four different runs.
- The people sim once reported `[npc] eliska: (-12.5, 52.8) is unreachable from (-12.2, 56.3)` in Prague.
- The logic test `watch: selectNpc follows the person` fails on some runs and passes on others.

## Not covered by the audits

Real GPU time and flicker, real touch devices, AO and MSAA on screen, follow and photo cameras, fireworks and lantern events, full orbits, most rooms, evening and pre-dawn light, and close-ups of each NPC.
