import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of the hallway and the glass market hall. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const HALL_NPCS: readonly NpcDef[] = [
  {
    id: 'couple',
    name: 'Ruth & Hal',
    repeat: [
      ['Hal, you have been staring at that tree for ten minutes.', 'Go on, make a wish on a bauble. I made mine already.'],
    ],
    lines: [
      'Look at that tree, Hal. Every bauble tells a story.',
      'We come every winter. This long walk of lights is our favourite part.',
      'Hold still, the snow keeps catching in your hair.',
    ],
    phaseLines: {
      0: [
        'Look, Hal, the lamps along the walk are flickering on one by one.',
        'Still early enough to get first pick of the hot cider.',
      ],
      1: [
        'Hal, look up through the snow. The sky lanterns are drifting right over the tree.',
        'Come a little closer under my umbrella, the snow is really coming down now.',
      ],
      2: [
        'Oh, the fireworks over the river. Worth staying out late every single year.',
        'One last stroll down to the glass hall before we head home, Hal.',
      ],
    },
    outfit: { coat: P.dustyGreen, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['bun-hair'] },
    route: { kind: 'idle', x: -2.4, z: 1.5, rotY: Math.PI / 4 },
    companion: {
      x: -2.4,
      z: 2.9,
      outfit: { coat: P.coatGreen, hat: P.roofBlue, scarf: P.scarf, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['moustache', 'flat-cap'] },
    },
  },
  {
    id: 'grandpa',
    name: 'Grandpa Olaf',
    idle: 'look',
    repeat: [
      ['Ha! That one is called Brenda. She takes the crumbs and tells the others nothing.', 'Sit still long enough and they warm to anyone. Took me ten winters.'],
    ],
    lines: [
      'Shh, the pigeons have opinions about crumbs.',
      'Forty winters I have fed these fellows. Never missed one.',
      'Easy, Brenda, gentle beaks. Leave a crumb for the little grey one.',
    ],
    phaseLines: {
      0: [
        'First lamps are on, Brenda. Time for the evening crumb patrol.',
        'Crisp air at dusk keeps an old man walking briskly.',
      ],
      1: [
        'Heavy snow tonight. Even the pigeons are tucking in under the eaves.',
        'Look at those lanterns rising. Bright as little moons through the flakes.',
      ],
      2: [
        'Fireworks over the water always scatter the birds, then they come right back.',
        'Getting late for these knees. A warm sit inside the glass hall sounds right.',
      ],
    },
    // after the first stretch of the evening he rests on the spot he likes best and feeds the birds (scenery/Birds.tsx
    // lands them at his feet), then walks again. South-east of the big tree so the default view sees him, beside the east bench.
    schedule: [{ phase: 1, route: { kind: 'idle', x: 2.2, z: -0.4, rotY: Math.PI / 4 } }],
    outfit: { coat: P.cobble, hat: P.snow, scarf: P.roofBlue, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'beard'] },
    hobbies: ['sit', 'admire', 'watch'],
    route: {
      kind: 'wander',
      speed: 0.6,
      points: [
        { x: -2.2, z: -7.2 },
        { x: 2.0, z: -7.6 },
        { x: 0.2, z: -7.4 },
      ],
    },
  },
  {
    id: 'elf',
    name: 'Pip',
    idle: 'sway',
    repeat: [
      ['Nobody is ever really lost in a market. Just pleasantly delayed.', 'Bram at the cocoa hut gives an extra marshmallow if folk say Pip sent them.'],
    ],
    lines: [
      'Merry Christmas! London to the west, Tokyo to the east, mince pies either way.',
      'London to the west, Tokyo to the east, and this lane belongs to all of us.',
      'The sleigh in the glass hall is for looking, not for sale.',
      'I tell folk to follow their noses: cinnamon for London, grilled squid for Tokyo.',
    ],
    phaseLines: {
      0: [
        'Dusk just settled in and the whole lane is waking up.',
        'First mugs of cocoa are already steaming down by the huts.',
      ],
      1: [
        'Snow is thickening nicely now. Makes the rising lanterns glow twice as bright.',
        'Half the folk are ducking under the awnings, smiling all the same.',
      ],
      2: [
        'Fireworks reflecting off the river, right on cue for the late crowd.',
        'Closing bells before long. Everyone drifts down to the market hall at the end.',
      ],
    },
    outfit: { coat: P.pine, hat: P.pineLight, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'adult', wear: ['earmuffs'] },
    route: { kind: 'idle', x: -2.3, z: 14.6, rotY: Math.PI / 4 },
  },
  {
    id: 'carol',
    name: 'Agnes',
    repeat: [
      ['One more verse, then a cocoa. That is what I tell the choir every single year.'],
    ],
    lines: [
      'La la la... Oh! Forgive me, I was warming up for the carols.',
      'The acoustics in this long walk are splendid. Even the pigeons listen.',
      'The choir meets at the bench later. We always need one more alto.',
    ],
    phaseLines: {
      0: [
        'The festoons are glowing at last. Always puts me in mind of the opening verse.',
        'A fresh cup of tea before the choir gathers keeps the voice warm.',
      ],
      1: [
        'Snowflakes on the sheet music again. Still, those floating lanterns are a sight.',
        'We might tuck under the hall roof if this flurry grows any bolder.',
      ],
      2: [
        'Listen to the crackle of the river fireworks between verses.',
        'One sleepy final chorus, then straight into the market hall out of the frost.',
      ],
    },
    outfit: { coat: P.sage, hat: P.snow, scarf: P.scarf, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['bun-hair'] },
    route: { kind: 'idle', x: 2.2, z: 15.8, rotY: Math.PI / 4 },
  },
  {
    id: 'market-kid',
    name: 'Wim',
    lines: [
      'I counted every flag on the bunting. Ninety-three, and one was upside down.',
      'That glass hall is my favourite. It looks like a train station for snowmen.',
      'Mum says I can have one candy cane. I am negotiating for two.',
    ],
    outfit: { coat: P.coatGreen, hat: P.gold, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['backpack'] },
    hobbies: ['sip', 'pet', 'wave', 'watch', 'warm'],
    route: {
      kind: 'wander',
      speed: 1.2,
      // open lane between two stall gaps, clear of the lamps at x -14.25 and -21.25
      points: [
        { x: -3.0, z: 22.2 },
        { x: -10.8, z: 22.0 },
        { x: -15.3, z: 21.5 },
        { x: -20.2, z: 21.5 },
        { x: -12.0, z: 22.0 },
      ],
    },
  },
  {
    id: 'porter',
    name: 'Tam',
    lines: [
      'Last crates before Christmas. Somebody\'s presents are in the bottom one.',
      'Crates for the chalets, crates for the yatai. Nobody ever asks who carries the crates.',
      'Left foot, right foot, mind the kerb. The cart does the rest.',
      'Every cart has a squeak. Mine plays a little tune on the cobbles.',
    ],
    outfit: { coat: P.woodDark, hat: P.cobble, scarf: P.gold, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'apron'] },
    route: {
      kind: 'wander',
      speed: 0.8,
      // the sim drives the round; this is the fallback loop on the open riverside end of the hallway
      points: [
        { x: 3.0, z: -7.4 },
        { x: -3.0, z: -7.4 },
      ],
    },
  },
  {
    id: 'hall-kid',
    name: 'Poppy',
    lines: [
      'Race you to the lamp. No, the next lamp. No, the one with the bird on it.',
      'I have a snowball in my pocket. It is melting, but it is a very loyal snowball.',
      'Wim says there are ninety-three flags. I counted ninety-four.',
    ],
    outfit: { coat: P.carrot, hat: P.snow, scarf: P.sage, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['long-hair'] },
    hobbies: ['wave', 'watch', 'ring', 'pet', 'sip'],
    route: {
      kind: 'wander',
      speed: 1.2,
      // open hallway floor south of the light tree, clear of the benches, lamps and flowerbeds
      points: [
        { x: 0.8, z: 22.8 },
        { x: 2.8, z: 22.8 },
      ],
    },
  },
  {
    id: 'stroller-nan',
    name: 'Nan',
    idle: 'look',
    lines: [
      'I do a lap of the whole market every night. Bench, bells, cocoa, repeat.',
      'The trick is to never hurry. The lights are not going anywhere.',
    ],
    phaseLines: {
      0: [
        'Just arrived and already the lamps are blinking awake down the promenade.',
        'I always start the evening with a fresh cup before my first lap.',
      ],
      1: [
        'My word, the snow has picked up, and the sky lanterns float right through it.',
        'Good time to linger under a warm awning and watch the flakes drift.',
      ],
      2: [
        'Those fireworks over the river never get old, not even after twenty winters.',
        'Feet are getting sleepy. One last wander toward the glass market hall.',
      ],
    },
    repeat: [['The bells in the hall want ringing twice, for luck. Ken never believes me.']],
    outfit: { coat: P.clayDeep, hat: P.cream, scarf: P.pine, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'bun-hair'] },
    hobbies: ['sit', 'ring', 'sip', 'admire', 'warm', 'watch'],
    route: {
      kind: 'wander',
      speed: 0.75,
      points: [
        { x: 2.6, z: 4.4 },
        { x: 2.6, z: 8.6 },
      ],
    },
  },
  {
    id: 'stroller-ken',
    name: 'Ken',
    lines: [
      'Work was awful, so I came here. Canned coffee and a lantern to stare at. Perfect.',
      'A good night is one where I forget my phone for a whole hour.',
    ],
    phaseLines: {
      0: [
        'Made it just as dusk hit. First hot coffee of the night tastes the best.',
        'Watching the street lamps click on beats staring at a desk any day.',
      ],
      1: [
        'The snow is piling up fast now. Those rising lanterns look unreal in it.',
        'Might duck into the pub or the konbini for five minutes of shelter.',
      ],
      2: [
        'Fireworks above the river. Glad I stayed out for the late stretch.',
        'Stalls are starting to wind down. I will drift toward the market hall before heading back.',
      ],
    },
    repeat: [['The shrine is lovely this time of night. A wish there is cheap, and it might work.']],
    outfit: { coat: P.sage, hat: P.cream, scarf: P.scarf, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['backpack'] },
    hobbies: ['sip', 'wish', 'watch', 'sit', 'post', 'admire'],
    route: {
      kind: 'wander',
      speed: 0.8,
      points: [
        { x: -2.8, z: 5.6 },
        { x: -2.8, z: 8.8 },
      ],
    },
  },
  {
    id: 'stroller-mia',
    name: 'Mia',
    idle: 'sway',
    lines: [
      'Collecting every sound in the market. So far: bells, a reindeer sniff, Ken sighing.',
      'I played the bandstand drums. Nobody stops me. Nobody stops anyone, it is wonderful.',
    ],
    repeat: [['I recorded a pigeon. It was rude about it.']],
    outfit: { coat: P.pine, hat: P.gold, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['headphones'] },
    hobbies: ['play', 'pet', 'ring', 'wave', 'watch', 'sip'],
    route: {
      kind: 'wander',
      speed: 0.9,
      points: [
        { x: 2.6, z: 13.4 },
        { x: 2.6, z: 14.6 },
      ],
    },
  },
  {
    id: 'hall-sweeper',
    name: 'Cosmo',
    lines: [
      'Sweep, sweep, and the snow comes back. We have a very polite argument about it.',
      'Bertie keeps the hall, I keep the walk. Between us the glass never sees a flake.',
      'There is a lost glove on every lamp by closing time. I keep a drawer of them.',
    ],
    outfit: { coat: P.coatGreen, hat: P.iron, scarf: P.gold, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['flat-cap'] },
    hobbies: ['sit', 'sip', 'admire', 'ring', 'watch'],
    route: {
      kind: 'wander',
      speed: 0.8,
      // the plaza in front of the hall, between the path lanterns at x +-3.9
      points: [
        { x: -1.8, z: 30.8 },
        { x: 1.8, z: 30.6 },
      ],
    },
  },
  {
    id: 'hall-keeper',
    name: 'Bertie',
    lines: [
      'Mind the step, Cosmo. The glass hall is warm and the floor is slippery with kindness.',
      'The sleigh has a bell that rings by itself at midnight. Do not tell the bell-ringers.',
      'Forty lamps in here and I know each one by name. That one is Gwendolyn.',
    ],
    outfit: { coat: P.roof, hat: P.cream, scarf: P.scarf, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['glasses', 'moustache'] },
    // on the open floor of the glass hall, clear of the sleigh (-4, 36.2) and the bells' posts
    route: { kind: 'idle', x: 0.8, z: 35.0, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'promenade-kofi',
    name: 'Kofi',
    lines: [
      'Over the bridge, up to the pines and back. Then one bag of chestnuts, earned.',
      'Good evening, Fergus! No, I am not racing the barge. I am beating it.',
      'Breathe in for four lamps, out for four lamps. The cold does the rest.',
    ],
    outfit: { coat: P.coatGreen, hat: P.tangerine, scarf: P.iron, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: ['headphones'] },
    route: { kind: 'wander', speed: 1.4, points: [{ x: 0.2, z: -11.0 }, { x: 0.2, z: -22.6 }, { x: 0.2, z: -40.6 }, { x: -0.6, z: -22.6 }] },
    hobbies: ['sip', 'warm', 'watch'],
  },
]
