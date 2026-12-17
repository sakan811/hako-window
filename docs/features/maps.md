# Maps

Read on demand. Core rules live in [`CLAUDE.md`](../../CLAUDE.md).

- **Now:** one map (Winter Market, with its London / hallway / Tokyo strips). `LAYOUT`, `WORLD` bounds, `scenery/`, `props/`, `npcData.ts`, the lighting mood and the HUD title all belong to it.
- **Later:** each map gets its own folder named by its Romaji id (e.g. `src/maps/fuyu-no-ichi/`) holding its layout, bounds, scenery, props, NPCs and mood (lighting, fog, palette accents). Shared code (`core/` materials, store, colliders, view, `characters/Character`, CameraRig, `fx/PencilEffects`, the HUD) stays map-agnostic.
- Don't do this split up front. Do it when the second map is actually added. Until then, avoid new hard-coded Winter Market assumptions in shared code (e.g. read positions from `LAYOUT`, not literals).

