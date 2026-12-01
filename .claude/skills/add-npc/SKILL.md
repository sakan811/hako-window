---
name: add-npc
description: Add or edit an NPC (name, outfit, dialogue, idle spot or wander route) in the current map. Use when asked to add a character, villager, shopkeeper or person to talk to, or to change what an NPC says or where they stand.
---

# Add an NPC

NPCs are pure data. Add an entry to `NPCS` in `src/world/characters/npcData.ts`. You don't need to change any rendering code.

```ts
{
  id: 'baker',                       // unique, kebab-case, stable (used as a React key + lookup)
  name: 'Odile',                     // shown in the "Press E" prompt and the dialogue box
  lines: [                           // 2–4 short lines; E advances, the last line closes
    'Fresh stollen, still warm from the oven.',
    'The secret is patience. And a little too much butter.',
  ],
  outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie' },
  route: { kind: 'idle', x: -10.5, z: 5.5, rotY: Math.PI / 4 },
},
```

## Rules
- **Colours:** use only `P.*` from `src/world/core/palette.ts`. For coats, look at `coatGreen`, `coatBlue`, `coatRed`, `coatMustard`, `purple`, `teal` and `plum`. For skin, use `skin` or `skinTan`. Vary outfits so the NPC isn't a copy of a neighbour.
- **hatStyle:** one of `'beanie' | 'bobble' | 'none' | 'santa'`. The player wears a red bobble hat, so don't give an NPC the same red bobble.
- **route `idle`:** a fixed spot. `rotY` is the facing angle: `Math.PI / 4` faces the camera (screen-down) and `-Math.PI / 4` faces screen-left (yaw = atan2(dx, dz); NPCs also turn to face a nearby player). Idle NPCs register a 0.4 m collider automatically.
- **route `wander`:** `points` are visited in a loop, with a random 1.5–4 s pause at each one. `speed` is about 1.0–1.4 (the player walks faster). Wanderers have no collider, but they still go through `resolveMovement`.
- **Optional `companion`:** a second, silent figure that stands next to an idle NPC (e.g. a couple). Give it its own outfit.

## Placement checks (do all of these)
1. **Stay walkable:** `WORLD` in `src/world/core/store.ts` is x -27..27, z -11..29. The river is at z < -11. The hallway (|x| < 5) has hedge kerbs at x ±5.3 that are solid except at the gaps in `LAYOUT.hallway.gaps`.
2. **Stay clear of colliders:** read `LAYOUT` in `src/world/core/layout.ts`. Each point must be at least the prop's radius + 0.6 away from it. Typical radii: stalls and yatai ~0.85 (three circles), carousel 2.8, big tree 1.8, statue 1.0, lamps 0.25, hedge kerb 0.5 every 1 m, market-hall walls 0.6, pub 2.3 (row), shrine 1.35 (row). Match the zone: west (x < -5) British, east (x > 5) Japanese, hallway neutral. A wander route that passes an aisle lamp needs ≥ 0.65 clearance from it. Also keep 1 m or more from the other NPCs' spots in `npcData.ts`.
3. **Straight wander legs:** a straight line between two consecutive points must not cross a collider, or the NPC will slide along it and look stuck.
4. **Talk distance:** the player can talk within `NEAR_DIST` (see `src/world/characters/Npcs.tsx`). Don't put an idle NPC somewhere the player can't reach.

## Writing the lines
Write warm, cozy small talk that fits the map's setting and the NPC's role. Keep each line under ~90 characters (it is typed out in a small box). Don't use emoji. Each line should stand on its own, because the player may leave mid-conversation.

## Verify
Run the `check` skill. Then use the `screenshot` skill with keys that walk to the NPC and press `KeyE`, and confirm the dialogue box shows the right name and the first line.
