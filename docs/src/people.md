# People and activities (`sim/`, `characters/`, `interact/`)

Read on demand. Rules for changing them: [`../features/simulation.md`](../features/simulation.md). For "where is X", run `pnpm where X` first.

- `src/world/sim/`: the people simulation, headless (no React, no three): happening.ts (the chats and performances going on now, for the HUD), core.ts (agents, needs, walking, generator scripts), life.ts (what someone does on their own: `choose()` scores every errand by need, distance and luck), scenes.ts (things people do together: chat, buy, audience, invite, snowballs, tag, meetings, story steps), director.ts (ticks it all, starts meetings and stories), cat.ts (the market cat), people.ts (data: roles, friends, meetings, stories), talks.ts (`TALKS`, every conversation), types.ts
- `src/world/characters/mergeBody.ts`: draws a figure as one skinned mesh: the groups Character.tsx poses are its bones, colours are per vertex. A part the animation moves by its own ref needs `userData={MOVES}`; one that swaps its shape or comes and goes needs `LOOSE`. `?batch=off` (dev) draws the parts one by one
- `src/world/characters/`: Character (chibi mesh + anim; CharacterParts, HeldItem), CatModel, Npcs (draws sim agents, no behaviour), npcs/ (one file per district plus visitors.ts: names, overheard lines, outfits, routes, schedules, hobbies), npcData.ts (joins them with the staff into `NPCS`), CameraRig (the free camera: pan, orbit, tilt, zoom, follow the watched NPC; writes useWorld.getState().focus every frame)
- `src/world/sim/ids.ts`: ids of people the sim treats specially (skaters, the pigeon feeder); warns in dev if one is missing from NPCS
- `src/world/sim/dog.ts,`: characters/DogModel.tsx  the visitor's dog on its lead: state in the sim, drawing in characters/
- `src/world/sim/lamplight.ts`: the lamplighter's hand-off between the sim and scenery/Lamps.tsx
- `src/world/interact/bursts.ts`: spawn({kind: heart|steam|note|sparkle|snow|ripple|ember}); drained by BurstEffects.tsx's pool
- `src/world/interact/`: activities.ts: ACTIVITIES, the one table of things people do (bells, benches, reindeer, cocoa, fires, tables...); NPCs with `hobbies` (characters/npcs/, wanderers only) walk to free ones, do them for a while (emote, sound, burst) and carry on. BurstEffects.tsx draws the bursts. Add new things to do there.
