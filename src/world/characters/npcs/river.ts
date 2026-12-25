import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of the Riverside. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const RIVER_NPCS: readonly NpcDef[] = [
  {
    id: 'bridge-fergus',
    name: 'Fergus',
    idle: 'look',
    lines: [
      'Merry Christmas, river. Thirty years, and it has never once said it back.',
      'Here she comes, Nell, round the far pier. The lantern barge, never once on time.',
      'Thirty years I opened the big bridge. Now I just lean on the little one.',
      'Hear the ice tick against the stone? The river is counting the night for us.',
    ],
    outfit: { coat: P.indigo, hat: P.iron, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['flat-cap', 'beard'] },
    route: { kind: 'idle', x: -1.5, z: -14.6, rotY: Math.PI / 4 },
  },
  {
    id: 'bridge-nell',
    name: 'Nell',
    lines: [
      'Merry Christmas, barge! Grandad, I think it heard me.',
      'Grandad, there is an owl on the pier. It looked at me first.',
      'I waved at the barge and its lantern waved back. It did!',
      'Nine ice floes. No, ten. That one was a swan.',
    ],
    outfit: { coat: P.coatMustard, hat: P.red, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    route: { kind: 'idle', x: 1.4, z: -16.4, rotY: Math.PI / 4 },
    hobbies: ['watch', 'wave', 'admire'],
  },
  {
    id: 'promenade-isolde',
    name: 'Isolde',
    idle: 'look',
    lines: [
      'The pagoda in tea green, the tower in tangerine, and the snow I leave as paper.',
      'Every window over there is one dot of yellow. The trick is knowing when to stop.',
      'Bess, sit still a moment. You have wandered into my foreground.',
    ],
    outfit: { coat: P.teal, hat: P.clay, scarf: P.cream, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'satchel'] },
    route: { kind: 'idle', x: 2.9, z: -23.6, rotY: Math.PI / 4 },
  },
  {
    id: 'promenade-bess',
    name: 'Bess',
    lines: [
      'I came out for bread an hour ago. The bread can wait for one more look.',
      'From here the whole market is a string of beads along the water.',
      'Isolde has drawn that tower nine times. It leans a little less each evening.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.clayDeep, hatStyle: 'beanie', build: 'stout', wear: ['glasses', 'skirt'] },
    route: { kind: 'wander', speed: 0.9, points: [{ x: 0.4, z: -24.6 }, { x: 0.2, z: -30.4 }, { x: 0.6, z: -36.0 }, { x: 0.2, z: -31.0 }] },
    hobbies: ['sit', 'admire', 'watch'],
  },
]
