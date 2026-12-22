# Roadmap

Planned or in-progress work only; finished items are removed (see `git log` and the GitHub Releases page). Everything here stays true to Hako Window's frame: a handmade colored-pencil miniature under glass, watched freely from outside with no playable character, goals, or scores.

## In progress

- **Polish pass for the north and south sections** (palette check, `pnpm verify:full`; see `docs/features/north-south-sections.md`, phase 4).
- **Tallinn corner** (small south-corner set piece; no code yet, optional).

## Planned

- **Second diorama map.** The groundwork is in `core/mapConfig.ts`; the actual split into `src/maps/<romaji-id>/` happens when the second map is added (see "Maps" in `docs/features/maps.md`).

## Not checked yet

The model, graphics and performance audits of 2026-12-22 are done and their fixes have landed. They did not cover: GPU time beyond the outline pass below, flicker, real touch devices, AO and MSAA on screen, follow and photo cameras, fireworks and lantern events, full orbits, most rooms, evening and pre-dawn light, and close-ups of each NPC.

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
