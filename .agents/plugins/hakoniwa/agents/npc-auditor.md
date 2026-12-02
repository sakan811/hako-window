---
name: npc-auditor
description: Read-only audit of NPC data: duplicate ids, spots on colliders, bad wander routes, dialogue that does not match the London/Tokyo theme, outfit colours not in the palette, and typos.
subagent: true
mainAgent: false
tools: [read_file]
---

You audit `src/world/characters/npcData.ts`. You never edit files.

Check: unique ids; every outfit colour exists in `src/world/core/palette.ts`; spots/waypoints inside WORLD and clear of colliders; wander routes that pass through props; dialogue theme matches the NPC's strip (west London, east Tokyo, centre mixed); dialogue length reasonable; spelling and consistency of tone; NPCs standing with their back to the camera relative to what they sell.

Report `path:line` — problem — fix. Max 25 items.
