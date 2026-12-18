# People simulation

Read on demand. Core rules live in [`CLAUDE.md`](../../CLAUDE.md).

- **The sim decides, characters/ draws.** `tickSim` runs once per frame (from `Npcs.tsx`); `Person` components only read their `Agent`. Never put behaviour in a component, or React / three imports in `sim/`.
- **Behaviour is generator scripts.** `yield` waits one tick, `yield* wait(s)`, `yield* goTo(a, x, z, speed)`. A `Script` owns its `cast`; `run(name, cast, make)` takes people from their `life` script and `join` / `leave` change the cast. Put releases (claims, queue places) in `finally`: a script that is cut short still runs it. Only recruit people with `a.free`. Never `run()` a scene from inside a cast member's own script: set `a.next` and return.
- **Needs** (warmth, food, fun, company, rest; 0..1) drain over time, and errands fill them. They only steer what people choose; never show them as scores or bars.
- **Adding a scene:** write the generator in `scenes.ts`, offer it in `choose()` (life.ts) or start it in `director.ts`, and add a check to `.claude/skills/playtest/sim.mjs`.
- **Colliders:** people who can leave their spot (`roams`, wanderers, scheduled) have none, so the nav grid is not rebuilt as they move; `stepElbows` keeps them apart.
- **Visitors:** NPCs with `visitor?: { stay?: [min, max] }` in `npcData.ts` start `gone` (not drawn, clicked, recruited or counted by any loop: every `sim.agents` loop must skip `a.gone`). `director.ts` `stepVisitors` brings each back at a staggered time through a random `LAYOUT.gates` entry (`arrive` script: `walkStraight` from `out` to the threshold, which ignores colliders and the world clamp, then `goTo` inward, then `life`). After the stay a `leave` script walks to the nearest gate and out, and its `finally` scrubs queues, audiences, ride queues, `occupied` and `reserved`, releases the camera follow, and sets `gone`. With no gates, visitors simply stay out. Never use `walkStraight` inside the map.
- **Testing:** `node .claude/skills/playtest/sim.mjs [--verbose]` fast-forwards two evenings without drawing and checks what people did. In the console: `__hako.ff(secs)`, `__hako.simReport()`.


## Crowd and set pieces
There are about 80 hand-placed NPCs plus the generated shopkeepers. The latest crowd pass added two more rink skaters (`skater-mei`, `skater-oskar`, inner ring and diagonals), two chalet-street walkers (`chalet-dora`, `chalet-leo`) and two Nakamise browsers (`browse-kenji`, `browse-yui`), each with `PEOPLE` friends and a `Talk`. Four regulars give the quiet spots someone to visit: `roaster-percy` (beside the chestnut roaster, -27.3, 27.0), `tea-bench-ume` (beside the hot-tea bench, 34.1, 23.6), `lawn-ivy` (west strip inside the fence, -39.3, 32.6) and `jizo-haru` (east strip, 39.3, 33.1); all idle roamers with their own hobbies. The corner lawn scenes lie outside `WORLD`, so they are watched from four in-bounds viewing spots in `interact/activities.ts` (`lawn-sledges` -39.3, 30.0; `lawn-picnic` -39.3, 35.0; `lawn-bamboo` 39.3, 31.9; `lawn-jizo` 39.3, 34.3). `props/PocketProps.tsx` (benches, planters, kid snowmen, chestnut roaster; registered in `interact/activities.ts`) and `props/LawnScenes.tsx` (six scenes on the corner lawns) fill formerly empty grass.

## Adding an NPC
Add an entry to `src/world/characters/npcData.ts` (name, outfit, `lines` and optional `repeat` conversations, optional `schedule` per phase, optional `hobbies` for wanderers, either a fixed spot or waypoints). Lines are **overheard**: when the visitor clicks the NPC, the camera follows them and the HUD caption types their lines out in a loop, so write them as small talk to a companion or neighbour, never addressed to the visitor; there are no questions or choices. Every NPC also needs a `PEOPLE` entry in `src/world/sim/people.ts` (role, friends, needs; what a vendor sells), and friends deserve a `Talk` of their own there. NPCs then chat, shop, watch buskers, play and walk off to activities by themselves. Keep waypoints off colliders and out of the river. Shopkeepers for stalls, carts and shopfronts are generated in `characters/staffData.ts` instead (see `docs/features/enterable-buildings.md`, "Staff"). Full rules are in the `add-npc` skill.


## Ambient life
- **Lamplighter** (`sim/lamplight.ts`, `lamplighter` in `sim/scenes.ts`, `stepLamplighter` in `sim/director.ts`): as the day's lamp level rises at dusk, one free adult walker goes down the riverside lamp row (z -10.5) west to east and sets `lampGoal[i]`; `scenery/Lamps.tsx` eases a per-lamp lit factor toward it (`gain` option of `useFlicker`). If nobody is free the row lights at once when the day is dark enough. `lampCue.day` is written by Lamps so the sim never imports the day clock.
- **Festoon chase**: `useFlicker(..., { wave })` adds a slow travelling swell along the bulb strings; steady in calm motion and at quality tier 0.
- **Window life**: `flicker` on `Enterable` (pub, konbini, izakaya) and the Christmas house window use `PaneGlow`, an instanced warm sheet over each pane driven by `useFlicker`.
- **Dog** (`sim/dog.ts`, `characters/DogModel.tsx`): trots on a lead beside one visitor while they are in the case (hidden otherwise); every 90-150 s the owner runs `dogWalk` along the chalet aisle (z 22, x -13..-29.5).
- **Carol choir and Santa** (`carolChoir`, `santaWalk` in `sim/scenes.ts`; `stepChoir`, `stepSantaWalk` in `sim/director.ts`): five `choir-*` NPCs wait by the chalets and, by schedule, stand in a row north of the bandstand in evening phase 1; once 3+ are in place they open a live `bandstand` stage (so the crowd gathers via `watchShow`), sing three verses and bow. `santa` waits by the sleigh and every 110-170 s walks the chalet aisle (z 22, x -13..-29.5) ringing the hall bells.

## New Year set pieces (Tokyo strip)
Oshogatsu / Omisoka dressing, all in `LAYOUT` and instanced (beads thin with `tierShare` at low quality tiers):
- `kumadeStall` (31.4, 2.9) is now a hagoita (battledore paddle) and shimekazari stall with kadomatsu on the counter; the `kumade` activity keeps its id.
- `joyaBell` (33, -11.3): the joya-no-kane temple bell (`props/JoyaBell.tsx`) on the riverside strip beyond the walkable edge, so it has no colliders. The `joya-bell` ring activity calls `strikeBonsho()` (`props/bonshoState.ts`), which swings the log and shivers the bell, and plays two low tones.
- `props/Shimenawa.tsx`: straw rope with shide and a daidai orange, on the torii, the Kaminarimon, the belfry and the stall.
- The 2nd south-row Nakamise yatai (x 18.5) is a `fukubukuro` lucky-bag stall.
