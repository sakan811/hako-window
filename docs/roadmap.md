# Roadmap

Ideas researched and agreed on, but not built yet. Pick from here when planning the next round of map work.

## Look

- **Corner shading (ambient occlusion).** Soft darkening in corners, under eaves and where things meet the ground: the strongest cue that sells a physical miniature. Likely N8AO (`n8ao`, half resolution, tinted toward `P.night`) inside the `EffectComposer` in `src/world/fx/PencilEffects.tsx`, turned off at `quality.level` 0. Needs a new dependency and costs frame time. Check the case backdrop and gallery from outside the case, since half-resolution AO can go black where depth is 1.0.

## Life

- **Pairs of people who meet up.** NPC pairs (for example `salaryman` and `pub-regular`, `bobby` and `cab-driver`) walk to a meeting spot in a given phase, face each other and swap paired lines, so following one person leads the visitor to another. The light-tree benches (±4, 17.8) are a natural crossover between London and Tokyo. Builds on the event clock in `src/world/core/events.ts`.
- **Small stories across the phases.** Per-phase lines plus an object that changes hands. Example: `market-kid` drops a mitten on the koi-pond bridge in phase 0, `bobby` picks it up in phase 1 and returns it at the light tree in phase 2 with a heart burst. Gives the visitor a reason to come back and follow the same person again.
- **A market cat.** One ground critter with its own route: waiting for scraps in the izakaya alley in phase 0, by the pub fire in phase 1, curled up by the kotatsu in phase 2. Keep its spots off NPC seats and colliders.
- **A delivery worker.** A wanderer pushing a crate cart: restocking the yatai and chalets along the riverside walk in phase 0, collecting empties toward the market hall in phase 2.
