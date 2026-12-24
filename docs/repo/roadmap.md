# Roadmap

Planned or in-progress work only; finished items are removed (see `git log` and the GitHub Releases page). Everything here stays true to Hako Window's frame: a handmade colored-pencil miniature under glass, watched freely from outside with no playable character, goals, or scores.

## Planned

- **Second diorama map: Haru Garden** (spring + garden, id `haru-garden`; proposed 2026-12-24, not started). A spring garden under cherry blossom, seen mostly from morning to golden hour: daylight and petals where Fuyu Market has night and snow. The river, tea pavilion, shrine, koi pond and bamboo can be adapted. Three districts and about 40 people to begin with:
  - **Hanami Park:** the central set piece, one giant cherry tree with picnic mats and food stalls.
  - **Tea Garden:** a tea house to go inside, a stepping-stone pond and a moon bridge.
  - **Walled Garden:** an English glasshouse to go inside, rose beds and a bandstand.

  One PR for each step:
  1. Move Fuyu Market into `src/maps/fuyu-market/` with no visible change, proven by `pnpm verify:full` and the logic suite (see [`maps.md`](../features/maps.md); the groundwork is in `core/mapConfig.ts`). 32 files outside `props/`, `scenery/` and `sections/` still read `LAYOUT` directly, and snow has to become a setting of each map.
  2. A way to switch maps, and the empty Haru Garden case.
  3. The three districts, one PR each.

  Other themes considered: **Umi Harbour** (fishing port at sunset; needs the most new building) and **Aki Valley** (hot-spring village in autumn; closest in mood to Fuyu Market).

## Not checked yet

The model, graphics and performance audits of 2026-12-22 and the screenshot sweep of 2026-12-24 (all 142 stops in the evening, 13 of them again at night and before dawn, all 29 sights from the guide, phone layouts in emulation) are done and their fixes have landed. What they could not cover needs real hardware or a person:

- GPU time beyond the outline pass below, flicker, and AO and MSAA on screen (the checks run on a software renderer).
- Real touch devices, Safari above all.
- Close-ups of each NPC, and full orbits outside the rooms.

## Decided against

**Outline normals as a second output of the main pass (MRT), dropped 2026-12-23.** The outline draws part of the scene a second time each frame for its normals (`trimNormalPass` in `fx/PencilEffects.tsx`). Median ms per frame with that pass on, then switched off completely, which is the most a rewrite could save:

| View | 1920x1080, tier 2 | 1440x810, tier 0 | 2880x1800, tier 2 |
|---|---|---|---|
| London | 15.4 / 12.2 | 9.8 / 7.5 | 26.1 / 25.6 |
| Tokyo | 15.9 / 12.5 | 10.5 / 7.7 | 27.3 / 26.2 |
| Strasbourg | 10.8 / 9.5 | 5.5 / 4.8 | 24.4 / 23.6 |
| Hall | 10.6 / 9.2 | 5.4 / 4.6 | 24.1 / 23.3 |

Measured on an Apple M4 (integrated GPU), Chrome on ANGLE Metal, dev mode, vsync off, opening views, 300 frames a block. Close-ups at zoom 48 gained 1 ms or less.

- Leaving tiny instanced props out of the pass came after this table and took 14-24% off its CPU time in London and Tokyo. About 2.5 ms at tier 0 and 0.9 ms at 2880x1800 (London) was then left to save.
- At 1080p the draw calls (CPU) are the limit. At 2880x1800 it is the GPU: every view misses 60 fps with or without the pass, and MRT would add GPU bandwidth there.
- It would also touch every material, MSAA and N8AO. Look at it again only if the pass grows or a weaker machine shows a bigger cost.
