---
name: add-npc
description: Add or edit an NPC (name, outfit, overheard lines, idle spot or wander route, hobbies) in the current map. Use when asked to add a character, villager, shopkeeper or passer-by, or to change what an NPC says, where they stand or what they do.
---

# Add an NPC

NPCs are pure data. Add an entry to the file of the district they stand in, `src/world/characters/npcs/<district>.ts` (`visitors.ts` for people who come and go through a gate). You don't need to change any rendering code.

Hako Window is an observation sim: there is no player. The visitor watches from the free camera and clicks a person to
follow them; the HUD then shows that person's `lines` (then each `repeat` conversation) as an **overheard caption**,
typed out and looping. NPCs never talk *to* the visitor and there are no questions or choices.

```ts
{
  id: 'baker',                       // unique, kebab-case, stable (used as a React key + lookup)
  name: 'Odile',                     // shown on hover ("click to follow") and on the caption
  lines: [                           // 2–4 short lines, overheard in order, then `repeat` conversations, looping
    'Fresh stollen, still warm from the oven.',
    'The secret is patience. And a little too much butter.',
  ],
  outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie' },
  route: { kind: 'idle', x: -10.5, z: 5.5, rotY: Math.PI / 4 },
},
```

## Rules
- **Colours:** use only `P.*` from `src/world/core/palette.ts`. For coats, look at `coatGreen`, `coatBlue`, `coatRed`, `coatMustard`, `purple`, `teal` and `plum`. For skin, use `skin` or `skinTan`. Vary outfits so the NPC isn't a copy of a neighbour.
- **hatStyle:** one of `'beanie' | 'bobble' | 'none' | 'santa'`.
- **route `idle`:** a fixed spot. `rotY` is the facing angle: `Math.PI / 4` faces the default camera (screen-down) and `-Math.PI / 4` faces screen-left (yaw = atan2(dx, dz); standing NPCs also glance at a neighbour within a few metres). Idle NPCs register a 0.4 m collider automatically.
- **route `wander`:** `points` are visited in a loop, with a random 1.5–4 s pause at each one. `speed` is about 1.0–1.4. Wanderers have no collider, but they still go through `resolveMovement` (radius 0.4) and path around colliders with `core/nav.ts`.
- **Optional `hobbies`** (needs `PEOPLE` `roams: true` in `sim/people.ts`, or a `wander` route; otherwise they never go out and `checkNpcData` in `sim/core.ts` logs an error in dev): activity kinds from `src/world/interact/activities.ts` (`sit`, `sip`, `warm`, `wish`, `pet`, `watch`, `play`, ...). Every so often the NPC walks to a free activity of one of those kinds nearby, does it for a while (emote, sound, burst) and carries on. This is how NPCs use the market and meet each other at benches, braziers and stalls.
- **Optional `schedule`:** per-phase routes (`core/phase.ts`), e.g. rest on a bench in phase 1. Every scheduled route follows the same placement rules.
- **Optional `companion`:** a second, silent figure that stands next to an idle NPC (e.g. a couple). Give it its own outfit.

## Placement checks (do all of these)
1. **Stay walkable:** `WORLD` in `src/world/core/store.ts` is x -40..40, z -86..122. The river (z about -16) is closed apart from the footbridge and promenade (`NO_GO`). The hallway (|x| < 5) has hedge kerbs at x ±5.3 that are solid except at the gaps in `LAYOUT.hallway.gaps`.
2. **Stay clear of colliders:** read `LAYOUT` in `src/world/core/layout.ts`. Each point must be at least the prop's radius + 0.6 away from it. Typical radii: stalls and yatai ~0.85 (three circles), carousel 2.8, big tree 1.8, statue 1.0, lamps 0.25, hedge kerb 0.5 every 1 m, market-hall walls 0.6, pub 2.3 (row), shrine 1.35 (row). Match the zone: west (x < -5) London, east (x > 5) Tokyo, hallway neutral. A wander route that passes an aisle lamp needs ≥ 0.65 clearance from it. Also keep 1 m or more from the other NPCs' spots in `npcData.ts`.
3. **Straight wander legs:** a straight line between two consecutive points must not cross a collider, or the NPC will slide along it and look stuck.
4. **Reachable:** every spot and waypoint (schedules included) must be reachable with `findPath` from the hallway; NPCs inside a walk-in building (pub, konbini, cottage) stand on open floor, not in a pocket behind a counter. Place indoor NPCs where they read from the camera when the building is cut away (zoomed in).

## Writing the lines
Write warm, cozy small talk that fits the map's setting and the NPC's role, as something **overheard**: the NPC talks to
their companion, a stallholder, a neighbour or themselves, never to the visitor ("you", questions to the camera, "want
to try?"). Keep each line under ~90 characters (it is typed out in a small caption). Don't use emoji. Each line should
stand on its own, because the visitor may stop following mid-conversation. There are no questions or reply choices.

## Verify
Run the `check` skill and `node .claude/skills/playtest/playtest.mjs --audits --section <id>` (the `npcs:` test checks
every spot, leg, closing leg and schedule in that section for clearance and nav reachability). Then follow the NPC in a screenshot:
`node .claude/skills/screenshot/shot.mjs --go <district> --out <scratchpad>/npc.png --eval "__hako.selectNpc('cottage-baker')" --frames 24`
and confirm the caption shows the right name and the first line.

## The people simulation

Every NPC also needs an entry in `PEOPLE` in `src/world/sim/people.ts`: `role`, `friends` (mutual, 2-4), and optionally `drain`, `roams` (leaves an idle spot to do things), `sells` (vendors), `plays` (performers) and `prop`. Write at least one `Talk` between them and a friend. Then run `node .claude/skills/playtest/sim.mjs`.
