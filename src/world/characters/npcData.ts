import { P } from '../core/palette'
import { groveSpot, LAYOUT } from '../core/layout'
import type { Outfit } from './Character'
import type { ActivityKind } from '../interact/activities'
import { STAFF } from './staffData'

export type Point = { x: number; z: number }

export type NpcRoute =
  | { kind: 'idle'; x: number; z: number; rotY: number }
  | { kind: 'wander'; points: readonly Point[]; speed: number }

export type NpcDef = {
  id: string
  name: string
  lines: readonly string[]
  /** Optional further conversations; the HUD caption cycles through `lines`, then these, while the camera follows the NPC. */
  repeat?: readonly (readonly string[])[]
  /** Optional time-of-evening overheard lines (0 = early dusk, 1 = mid-evening, 2 = late evening). */
  phaseLines?: Partial<Record<0 | 1 | 2, string[]>>
  outfit: Outfit
  route: NpcRoute
  /** Optional time-of-day routes (see core/phase.ts); the plain `route` applies to any phase not listed. */
  schedule?: readonly { phase: number; route: NpcRoute }[]
  /** Small ambient motion while standing still: glance around or sway. */
  idle?: 'look' | 'sway'
  /** Wanderers only: what they like doing in the market. Every so often they walk to a free spot of one of these kinds, do it for a while, then carry on. */
  hobbies?: readonly ActivityKind[]
  /** Optional second figure standing beside an idle NPC (e.g. a couple). */
  companion?: { x: number; z: number; outfit: Outfit }
  /** Staff who stand behind a counter or cart: how far in front of them customers queue (default 1.25 m). */
  serveDist?: number
  /** Visitors come in through a map gate, stay `stay` seconds (default [240, 480]) and leave again; gone in between. */
  visitor?: { stay?: [number, number] }
}

// Zones: the hallway runs down the middle (|x| < 5), the London winter market is west (x < -5),
// the Tokyo winter market is east (x > 5). Keep idle spots and waypoints off colliders
// (see core/layout.ts) and at least 1.2 m clear of any prop footprint.
const HAND_NPCS: readonly NpcDef[] = [
  // ---------------- hallway ----------------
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

  // ---------------- west: London winter market ----------------
  {
    id: 'chestnut',
    name: 'Greta',
    repeat: [
      ['That lady came back for a third bag. Chestnuts do that to people.', 'There. Cheeks warm, heart warmer.'],
    ],
    lines: [
      'Hot chestnuts! Two for a smile, one for a warm pocket.',
      'Roasting hot tonight. A lad singed his mittens grabbing one straight off the tray.',
      'My oven is older than Tower Bridge, and twice as stubborn.',
    ],
    phaseLines: {
      0: [
        'First tray of chestnuts is cracking open right as the chalet lamps come on.',
        'Early folk always arrive with cold noses and empty pockets.',
      ],
      1: [
        'Snow is swirling right past the brazier now. Keeps everyone huddled close to the coals.',
        'Even I stopped turning the tray to watch those lanterns float up.',
      ],
      2: [
        'Sparks from my oven and fireworks over the river, a grand finale.',
        'Last handful of chestnuts, then I am banking the fire and heading for the hall.',
      ],
    },
    outfit: { coat: P.clay, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -10.0, z: -10.5, rotY: 0 },
    serveDist: 1.3,
  },
  {
    id: 'scarves',
    name: 'Mireille',
    lines: [
      'Knitted by hand. Every stitch hummed a carol.',
      'Merino from a little shop in Camden. Wrap it twice, I always say; the wind is sharp.',
      'That gentleman took the blue one. It matched his coat like it was waiting for him.',
    ],
    outfit: { coat: P.plum, hat: P.pink, scarf: P.sage, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'long-hair'] },
    route: { kind: 'idle', x: -26.5, z: 24.75, rotY: Math.PI },
    serveDist: 1.55,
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
    id: 'mulled-cider',
    name: 'Hugo',
    lines: [
      'Mulled cider from the chalet across the lane. Steaming, spiced, and worth the queue.',
      'The mugs are scalding tonight. I have burnt my fingers twice already.',
      'Greta up the road says I am too generous with the cinnamon. She is right.',
    ],
    phaseLines: {
      0: [
        'First kettle of cider is just up to a simmer as the dusk settles in.',
        'Nothing beats pouring the very first steaming mug of the evening.',
      ],
      1: [
        'Heavy snow is good for business. Everyone wants a warm shelter and a spiced cup.',
        'Look at those paper lanterns climbing past the wheel.',
      ],
      2: [
        'Fireworks popping down by Tower Bridge. Half the queue craned their necks at once.',
        'Bottom of the cauldron now. Closing time soon, then a quiet walk to the glass hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'beard'] },
    route: { kind: 'idle', x: -23.0, z: 24.75, rotY: Math.PI },
    serveDist: 1.55,
  },
  {
    id: 'pub-landlord',
    name: 'Reg',
    lines: [
      'Merry Christmas, all. The fire is up and the crackers are by the till.',
      'The Holly & Hog: warm fire, warmer ale, and a very cold doorstep.',
      'Pie of the day is steak and ale. Pie of tomorrow is also steak and ale.',
      'Pulling pints on this corner since before Big Ben had its chimes.',
    ],
    phaseLines: {
      0: [
        'Lamps are lit on the porch and the first regulars are stomping snow off their boots.',
        'Fresh barrel tapped for the early dusk crowd.',
      ],
      1: [
        'Proper snowstorm brewing out there. Good thing the hearth inside is roaring.',
        'Folks are pressing noses to the window to watch the lanterns rise.',
      ],
      2: [
        'Heard the river fireworks right through the oak door.',
        'Last orders before long. Half the crowd will amble down to the market hall for a nightcap.',
      ],
    },
    outfit: { coat: P.roof, hat: P.clayDeep, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'stout', wear: ['apron', 'moustache'] },
    // leaning on the bar, local (-2.2, 0.7)
    route: { kind: 'idle', x: -26.3, z: -2.0, rotY: Math.PI / 4 },
  },
  {
    id: 'bus-cafe',
    name: 'Doreen',
    lines: [
      'Number nine to nowhere. She only goes as far as the hot chocolate now.',
      'Retired the old girl last winter. Now she keeps the whole market warm.',
      'That step up catches everyone. So do the marshmallows; they bounce.',
    ],
    outfit: { coat: P.clayDeep, hat: P.cream, scarf: P.roofBlue, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -13.0, z: -5.1, rotY: 0 },
  },
  {
    id: 'bus-kid',
    name: 'Dot',
    lines: [
      'Doreen, the marshmallows are bouncing again. I did not do it. Well, only once.',
      'The upstairs front seat is the warmest. I am keeping it for the next cocoa.',
      'Hot chocolate tastes better on a bus that is not going anywhere.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    // inside the double-decker (centre -15, -7.2; footprint 9 x 2.5), beside the serving hatch
    route: { kind: 'idle', x: -15.5, z: -7.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'waiting',
    name: 'Sofie',
    lines: [
      'My friends are late again. Typical.',
      'We said by the big wheel at seven. It is seven-ish.',
      'When the tall one in the green scarf turns up, I am going to be very cross.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.goldLight, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: -16.5, z: 2.0, rotY: -2.19 },
  },
  {
    id: 'kid',
    name: 'Pim',
    lines: [
      'The carousel has to open soon. The horses are waiting!',
      'I am saving my coins for one ride on the golden horse.',
      'Shh. If I stand really still, maybe it will start sooner.',
    ],
    outfit: { coat: P.sage, hat: P.gold, scarf: P.pink, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['earmuffs'] },
    hobbies: ['pet', 'wave', 'ring', 'watch', 'sip'],
    route: {
      kind: 'wander',
      speed: 1.2,
      // out on the open grass between the carousel (r 2.8) and the wheel, clear of the rink
      points: [
        { x: -26.5, z: 2.2 },
        { x: -26.5, z: 4.5 },
        { x: -21.5, z: 5.2 },
        { x: -12.5, z: 4.5 },
        { x: -21.5, z: 5.2 },
      ],
    },
  },
  {
    id: 'busker',
    name: 'Benny',
    lines: [
      'Hark the herald... oh, I have lost my place.',
      'Nobody sings the first verse. By the chorus half the lane joins in, clock and all.',
      'Coins go in the hat, but the sing-along has always been free.',
    ],
    phaseLines: {
      0: [
        'Strings are still crisp in the early dusk. Best hour to play before the frost bites.',
        'Lamps just flickered on down the lane, right on my first chord.',
      ],
      1: [
        'Snow is landing right on the frets, so I am playing a little faster to stay warm.',
        'Hard to keep eyes on the guitar with all those sky lanterns drifting up.',
      ],
      2: [
        'Fireworks over the Thames gave me a grand drumbeat for the last tune.',
        'Packing up the case soon. A warm bench in the market hall is calling my name.',
      ],
    },
    outfit: { coat: P.roof, hat: P.clayDeep, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['flat-cap', 'beard'] },
    route: { kind: 'idle', x: -9.0, z: 8.6, rotY: Math.PI / 4 },
  },
  {
    id: 'skater',
    name: 'Kasper',
    lines: [
      'Three laps and only one fall. That is a personal best.',
      'Ice is glassy tonight. Slow is smooth, fast is a bruise.',
      'Mince pie after this. I have earned at least one.',
    ],
    phaseLines: {
      0: [
        'Fresh ice at early dusk, hardly a scratch on it yet.',
        'The rink lamps just blinked on and the frost feels crisp.',
      ],
      1: [
        'Skating through a real snow swell feels like being inside a snow globe.',
        'Almost tripped staring up at those floating sky lanterns.',
      ],
      2: [
        'Caught the river fireworks mid-lap. Best view in the whole market.',
        'Legs are turning to jelly. Time to unlace and wander over to the market hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: [] },
    hobbies: ['watch', 'sit', 'sip', 'warm', 'play'],
    route: {
      kind: 'wander',
      speed: 1.1,
      // inside the rink, kept 1.2 m in from the boards (rink x -30..-16, z 7..16)
      points: [
        { x: -23.0, z: 9.0 },
        { x: -18.5, z: 11.5 },
        { x: -23.0, z: 14.0 },
        { x: -27.5, z: 11.5 },
      ],
    },
  },
  {
    id: 'skater-elsie',
    name: 'Elsie',
    lines: [
      'Hold my hand on the corners, Kasper. Only the corners.',
      'Look, I can do the little hop now. Well, half a hop.',
      'Ingrid gave me the blue skates again. I have decided they are lucky.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['pigtails'] },
    route: {
      kind: 'wander',
      speed: 0.9,
      // a smaller diamond inside Kasper's, starting on the opposite side of the ice
      points: [
        { x: -20.5, z: 11.5 },
        { x: -23.0, z: 13.0 },
        { x: -25.5, z: 11.5 },
        { x: -23.0, z: 10.0 },
      ],
    },
  },
  {
    id: 'skate-hire',
    name: 'Ingrid',
    lines: [
      'Skates for hire, two coins a go. Sizes are a guess; folk just wiggle their toes.',
      'Kasper laces his so tight he cannot feel his feet. Then he wonders why he falls.',
      'Half the town holds the rail on the first lap. Nobody here judges rail-holders.',
    ],
    outfit: { coat: P.coatGreen, hat: P.pineLight, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['apron', 'long-hair'] },
    // beside the skate-hire booth's counter (LAYOUT.skateHire), clear of its colliders
    route: { kind: 'idle', x: -13.2, z: 10.1, rotY: Math.PI / 4 },
  },
  {
    id: 'snow-kid',
    name: 'Juno',
    lines: [
      'I built him all by myself. Well, Dad did the big ball.',
      'His name is Mr Frosty. He is shy but he likes carrots.',
      'Dad, do not tell him about spring. He would be so sad.',
    ],
    outfit: { coat: P.clayLight, hat: P.pineLight, scarf: P.goldLight, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    route: { kind: 'idle', x: -24.6, z: 33.8, rotY: -0.12 },
  },
  {
    id: 'cab-driver',
    name: 'Dennis',
    lines: [
      'Quiet night for fares. The heater only works if I whack the dashboard.',
      'I have The Knowledge, every street in London, and I still get lost in Croydon.',
      'Mince pies in the glovebox. One for me, one for Alf, none for the traffic warden.',
    ],
    outfit: { coat: P.iron, hat: P.clay, scarf: P.gold, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'stout', wear: ['flat-cap'] },
    route: { kind: 'idle', x: -8.2, z: 0.6, rotY: Math.PI / 4 },
  },
  {
    id: 'bobby',
    name: 'Alf',
    lines: [
      'Keep the tower in sight, I tell them, and nobody gets lost in this market.',
      'That clock on the tower is two minutes fast. I have been told not to mention it.',
      'The Tube steps are slippy with frost tonight. Third tumble I have seen since six.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.iron, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['police-helmet'] },
    route: { kind: 'idle', x: -31.5, z: -4.2, rotY: Math.PI / 2 },
  },
  {
    id: 'thames-busker',
    name: 'Otis',
    lines: [
      'Old tune, cold river. The Thames never minds if I drift off-key.',
      'Tower Bridge is lit up tonight. Even the gulls stopped for that one.',
      'Every carol I know has snow in it. London mostly gives us drizzle, so I improvise.',
    ],
    phaseLines: {
      0: [
        'Dusk on the embankment is my favourite hour. The bridge lamps wake up first.',
        'Fresh thermos of tea beside my boots and the evening is young.',
      ],
      1: [
        'Snow is drifting sideways off the water now. Good thing my collar turns up high.',
        'Sky lanterns rising over the river look like embers floating up to the stars.',
      ],
      2: [
        'Front-row seat for the river fireworks right here on the embankment.',
        'Even the river looks sleepy now. One last tune, then up toward the market hall.',
      ],
    },
    outfit: { coat: P.dustyGreen, hat: P.dustyGreen, scarf: P.plum, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['beard'] },
    route: { kind: 'idle', x: -31.4, z: -6.5, rotY: Math.PI / 4 },
  },

  // ---------------- far south-west: Christmas cottage (interior, centre -32.9, 32.6) ----------------
  {
    id: 'cottage-baker',
    name: 'Edith',
    lines: [
      'Gingerbread for the whole lane, Tove, and the dough is still warm.',
      'That cat in the basket has eaten three gingerbread men. Do not tell her I counted.',
      'Sit by the fire a while, Tove. Nobody leaves my kitchen without a warm cup.',
    ],
    outfit: { coat: P.cocoa, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['apron', 'bun-hair', 'glasses'] },
    // local (2.5, -1.0) by the fireplace; world = centre + local
    route: { kind: 'idle', x: -30.4, z: 31.6, rotY: Math.PI / 4 },
  },
  {
    id: 'cottage-traveller',
    name: 'Tove',
    lines: [
      'Almost done wrapping. Ribbon never lines up on the first try.',
      'These are for the children at the market. Shh, do not tell them what is inside.',
      'Came in on the night train with a suitcase full of parcels. Worth every bump.',
    ],
    outfit: { coat: P.sage, hat: P.pink, scarf: P.sage, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['satchel', 'long-hair'] },
    // local (-2.5, 1.0) near the dining table; world = centre + local
    route: { kind: 'idle', x: -35.4, z: 33.6, rotY: Math.PI / 4 },
  },

  // ---------------- west: the pub (interior, centre -27, -4.2, rotated: world = (x + lz, z - lx)) ----------------
  {
    id: 'pub-regular',
    name: 'Stan',
    lines: [
      'That is my stool, mate. Fine, borrow it. Everyone gets one carol and a half.',
      'The best seat is by the hearth, but Marge says I talk too much and moves me.',
      'Snow outside, fire inside, a pint in hand. That is England, that is.',
    ],
    outfit: { coat: P.coatGreen, hat: P.iron, scarf: P.scarf, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // by the hearth, local (2.0, -1.4)
    route: { kind: 'idle', x: -28.4, z: -6.2, rotY: Math.PI / 4 },
    idle: 'look',
  },

  // ---------------- east: the konbini (interior, centre 33, 31.5, unrotated: world = centre + local) ----------------
  {
    id: 'konbini-shopper',
    name: 'Mio',
    lines: [
      'Fried chicken and a strawberry cake. Christmas, sorted in one trip.',
      'I came in for one onigiri. Now I am holding four things and a hot can of corn soup.',
      'Konbini at midnight in winter is the best place in the city. Warm light, no questions.',
      'Do not tell the clerk, but I read the whole magazine rack.',
    ],
    outfit: { coat: P.coatMustard, hat: P.pink, scarf: P.sage, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['backpack', 'long-hair'] },
    // beside the magazine rack, local (2.7, 0.95)
    route: { kind: 'idle', x: 35.7, z: 32.45, rotY: Math.PI / 4 },
    idle: 'look',
  },

  // ---------------- east: Tokyo winter market ----------------
  {
    id: 'miko',
    name: 'Sakura',
    lines: [
      'A Christmas wish at a shrine is allowed. The kami are very broad-minded.',
      'Our little Asakusa shrine. Grandmother says bow once at the gate and winter is kind.',
      'The paper strips on the rope are shide. They keep the snow spirits happy.',
      'I ask everyone for small wishes at the offering box. The box is small too.',
    ],
    phaseLines: {
      0: [
        'The stone lanterns have just been lit for early dusk. The courtyard feels calm and fresh.',
        'First visitors of the evening always arrive with bright cheeks and warm drinks.',
      ],
      1: [
        'Snow is thickening round the torii, and sky lanterns drift above the pines.',
        'The shrine eaves offer quiet shelter while the flurry passes.',
      ],
      2: [
        'Bright fireworks blooming over the river, even visible above the pagoda roof.',
        'The evening grows sleepy and quiet. Soon everyone gathers down by the glass hall.',
      ],
    },
    outfit: { coat: P.snow, hat: P.clayLight, scarf: P.scarf, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['long-hair'] },
    // on the shrine platform, in front of the sanctuary (shrine centre 36.2, -7.2; platform 5.4 x 4.4), clear of the sanctuary colliders
    route: { kind: 'idle', x: 35.2, z: -5.7, rotY: 0.4 },
  },
  {
    id: 'shrine-priest',
    name: 'Tadashi',
    lines: [
      'Sakura, the shide on the rope need changing before the snow turns them grey.',
      'Sweep the steps twice, once for the snow and once for the spirits.',
      'The bell only has a voice on cold nights. Tonight it sounds nearly like a laugh.',
    ],
    outfit: { coat: P.cream, hat: P.iron, scarf: P.indigo, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['moustache'] },
    // on the shrine platform beside the offering box, east of Sakura
    route: { kind: 'idle', x: 37.2, z: -5.7, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'sando-kid',
    name: 'Yuki',
    lines: [
      'We have no chimney. Mama says Santa is very good with windows.',
      'I ran all the way up Nakamise. Do not tell the stone lanterns.',
      'Mama says the first person to see the snow on the torii gets good luck.',
      'Shh, Mama. When it is quiet, the pines creak under their ropes.',
    ],
    outfit: { coat: P.clay, hat: P.cream, scarf: P.sage, skin: P.skin, hair: P.iron, hatStyle: 'bobble', build: 'kid', wear: ['backpack'] },
    hobbies: ['wish', 'sip', 'watch', 'wave'],
    route: {
      kind: 'wander',
      speed: 1.1,
      // runs along the Nakamise lane under the first lantern run (poles at x 15, 22 and 29.5)
      points: [
        { x: 14.2, z: -4.5 },
        { x: 19.8, z: -4.5 },
        { x: 24.0, z: -4.5 },
        { x: 19.8, z: -4.5 },
      ],
    },
  },
  {
    id: 'takoyaki',
    name: 'Takumi',
    lines: [
      'Takoyaki! Crispy outside, soft inside, and I only burn my fingers twice a night.',
      'Bonito flakes on top. They dance in the steam like little ghosts.',
      'I tell every customer to let them cool. Everyone nods, and everyone forgets.',
    ],
    phaseLines: {
      0: [
        'Griddle is hot and the paper lanterns along Nakamise just lit up.',
        'First batch of the evening always goes to the early strollers.',
      ],
      1: [
        'Snowflakes hiss the moment they touch the hood. Cosy under this awning.',
        'Customers keep pointing up at the sky lanterns while their takoyaki cools.',
      ],
      2: [
        'River fireworks booming right over the yatai roofs. Whole lane cheered.',
        'Wiping down the iron plate soon. Late crowd is drifting off toward the market hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.scarf, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'stout', wear: ['hachimaki', 'apron'] },
    route: { kind: 'idle', x: 15.0, z: -7.85, rotY: 0 },
    serveDist: 1.55,
  },
  {
    id: 'yakitori',
    name: 'Kenji',
    lines: [
      'Everyone wants chicken for Christmas. Grandfather never saw such a queue.',
      'Yakitori, brushed with tare. My grandfather kept this sauce going for fifty winters.',
      'Salt for the first skewer, sauce for the rest. That is how Grandfather did it.',
      'The smoke gets in my coat every night. Best perfume there is.',
    ],
    outfit: { coat: P.roof, hat: P.clayLight, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['happi', 'apron'] },
    route: { kind: 'idle', x: 18.5, z: -7.85, rotY: 0 },
    serveDist: 1.55,
  },
  {
    id: 'oden',
    name: 'Haruko',
    lines: [
      'Oden simmered since noon. The daikon drinks the broth like a sponge.',
      'Always three: egg, konnyaku, and whatever the pot is proudest of tonight.',
      'On a cold night like this, a warm bowl is a hug in both hands.',
    ],
    phaseLines: {
      0: [
        'The broth is fragrant and the dusk lanterns are just flickering awake.',
        'Early evening calls for a first warm cup before the real chill sets in.',
      ],
      1: [
        'What a snow swell. Everyone crowds under the noren for shelter and steam.',
        'Those drifting sky lanterns look like warm embers against the snow.',
      ],
      2: [
        'Even from my pot I can see the river fireworks lighting up the alley.',
        'Almost time to cover the simmer pot. Sleepy smiles all round as folk head for the hall.',
      ],
    },
    outfit: { coat: P.plum, hat: P.snow, scarf: P.sage, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: 25.5, z: -7.85, rotY: 0 },
    serveDist: 1.55,
  },
  {
    id: 'cocoa',
    name: 'Bram',
    lines: [
      'Merry Christmas. Today the marshmallows are shaped like little snowmen.',
      'Hot amazake or cocoa, extra thick. The marshmallows are a state secret.',
      'Amazake is sweet rice, warm as a blanket. Cocoa is my cousin from the other side.',
      'Vending machine cocoa is fine in a pinch. Mine is better, and the snow agrees.',
    ],
    phaseLines: {
      0: [
        'First kettle of amazake and cocoa is steaming right as the dusk lamps come alive.',
        'Fresh evening, clean mugs, and the whole market ahead of us.',
      ],
      1: [
        'Snow is tumbling thick now. My little awning is the cosiest shelter going.',
        'Watching the sky lanterns rise through the steam from the pot is pure magic.',
      ],
      2: [
        'Fireworks over the river turned the whole koi pond gold for a second.',
        'Last ladle of cocoa before closing. Then I am strolling to the market hall myself.',
      ],
    },
    outfit: { coat: P.coatMustard, hat: P.cocoa, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'stout', wear: ['apron', 'beard'] },
    // open east side of the hut, clear of the stove corner, local (1.3, 0.6)
    route: { kind: 'idle', x: 15.3, z: 3.6, rotY: Math.PI },
  },
  {
    id: 'cocoa-guest',
    name: 'Aoi',
    lines: [
      'I came for one cup of amazake. This is my third. Do not tell Bram.',
      'From this barrel table I can watch the steam drift toward the koi pond.',
      'A stroll down Nakamise lane always feels warmer with a sweet rice cup in hand.',
    ],
    outfit: { coat: P.sage, hat: P.cream, scarf: P.scarf, skin: P.skin, hair: P.plum, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    // inside the cocoa cabin (centre 14, 3; footprint +-2 x +-1.9), open floor beside the bench and the door, local (-0.9, 1.1)
    route: { kind: 'idle', x: 13.1, z: 4.1, rotY: Math.PI / 4 },
  },
  {
    id: 'star-operator',
    name: 'Ren',
    lines: [
      'Star Flyer! Four swings up, a long wobble down, and Tokyo Tower across the river.',
      'I tell every rider: both hands on the bar. Shouting is allowed, and expected.',
      'That last rider went a bit green. Walk it off, I told him. I have had to.',
    ],
    outfit: { coat: P.coatMustard, hat: P.clayDeep, scarf: P.sage, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: ['earmuffs'] },
    route: { kind: 'idle', x: 30.0, z: 6.0, rotY: 0.85 },
  },
  {
    id: 'tunnel-couple',
    name: 'Mei & Daichi',
    lines: [
      'Christmas Eve is for two, Daichi says. He booked nothing, so we walk.',
      'We walk the illumination every winter. The arches light up one by one.',
      'Shh, Daichi. The lights hum when the wind is quiet.',
      'Our first date was in Shibuya. Our second was here, and it was better.',
    ],
    phaseLines: {
      0: [
        'Just in time, Daichi. The tunnel arches are blinking on for the first time tonight.',
        'Fresh amazake in hand and the whole evening ahead of us.',
      ],
      1: [
        'The snow looks like glitter under these arches, and look at the sky lanterns beyond them.',
        'Staying right under the light tunnel is the cosiest shelter in Tokyo.',
      ],
      2: [
        'Look through the end of the tunnel, Daichi, the river fireworks are starting.',
        'Getting sleepy now. One slow walk back through the glass market hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.plum, skin: P.skin, hair: P.plum, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 21.0, z: 14.2, rotY: Math.PI / 4 },
    companion: {
      x: 22.2,
      z: 14.4,
      outfit: { coat: P.dustyGreen, hat: P.snow, scarf: P.gold, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['satchel'] },
    },
  },
  {
    id: 'konbini-clerk',
    name: 'Sota',
    lines: [
      'Merii Kurisumasu! Strawberry cake is in the chiller, two slices left.',
      'Onigiri restocked, hot tea in the warmer, and the fried chicken is fresh.',
      'Night shelves full of mochi and cocoa. The late-shift crowd clears them by two.',
      'Mio always eats hers by the window. The steamed buns are warm either way.',
    ],
    phaseLines: {
      0: [
        'Dusk shift just started. Hot drinks are lined up and the street lamps outside are glowing.',
        'Early strollers always grab a warm can on their way down the alley.',
      ],
      1: [
        'Snow is really piling up outside the glass. Good night to duck in here for shelter.',
        'Saw a whole stream of sky lanterns floating past the window a moment ago.',
      ],
      2: [
        'Could hear the river fireworks right over the door chime.',
        'Quiet late chatter now. Most folks are heading for the market hall before bed.',
      ],
    },
    outfit: { coat: P.dustyGreen, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['apron'] },
    // behind the checkout counter, local (-3.0, 1.1), facing the shop
    route: { kind: 'idle', x: 30.0, z: 32.6, rotY: Math.PI / 2 },
    // customers stand on the shop side of the counter (colliders at x 30.8, r 0.38)
    serveDist: 1.65,
  },
  {
    id: 'izakaya-master',
    name: 'Masaru',
    lines: [
      'Merry Christmas. The first cup is warm sake, the second comes with cake.',
      'One seat left at the counter, and the sake is warm. Good night for business.',
      'Tonight: edamame, karaage, and sake warm enough to fog the windows.',
      'The alley is prettiest once the lanterns are lit. My wife says so too.',
    ],
    outfit: { coat: P.woodDark, hat: P.cream, scarf: P.scarf, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'adult', wear: ['hachimaki', 'happi'] },
    // inside the flagship izakaya (centre 20.3, 17.8), local (1.9, 0.45) on open floor
    route: { kind: 'idle', x: 22.2, z: 18.25, rotY: 0 },
  },
  {
    id: 'salaryman',
    name: 'Shinji',
    lines: [
      'The last train is long gone, so I am having a cocoa and waiting for the first.',
      'The bag is full of reports I promised to finish. Not tonight, though.',
      'Vending machine cocoa, every night. Reliable, like everything else here.',
    ],
    outfit: { coat: P.roof, hat: P.iron, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['glasses', 'satchel'] },
    route: { kind: 'idle', x: 9.5, z: 32.0, rotY: Math.PI / 4 },
  },
  {
    id: 'alley-kid',
    name: 'Hana',
    lines: [
      'Taiko practice! Ba-dum, ba-dum, please do not tell the shopkeepers.',
      'Santa had better know I moved. I wrote the new address very big.',
      'The paper lanterns sway like they are dancing with the snow.',
    ],
    outfit: { coat: P.carrot, hat: P.cream, scarf: P.sage, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['sip', 'wish', 'watch', 'ring'],
    route: {
      kind: 'wander',
      speed: 1.1,
      // the open alley aisle (z 22), kept clear of the torii pillars and the shopfronts
      points: [
        { x: 12.8, z: 22.4 },
        { x: 29.8, z: 22.4 },
      ],
    },
  },
  // ---------------- hallway: the riverside round and a second hallway child ----------------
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
  // ---------------- strollers: wander the whole market and use what they find ----------------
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
  // ---------------- more residents: London west, hallway south ----------------
  {
    id: 'organ-grinder',
    name: 'Barnaby',
    lines: [
      'Seven turns of the crank, Maud, and the whole square starts humming.',
      'This organ was my uncle\'s. It only knows four carols, but it knows them very well.',
      'The monkey is retired. He lives in a cupboard and sends his regards.',
    ],
    outfit: { coat: P.plum, hat: P.gold, scarf: P.scarf, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // beside the barrel organ cart (-13.4, 2.9), off its crank spot at z 4.3
    route: { kind: 'idle', x: -10.4, z: 3.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'fir-seller',
    name: 'Maud',
    lines: [
      'That little fir by the rail has been sold three times and is still here. Stubborn tree.',
      'Barnaby, your organ has made the needles drop. Tell it to play quieter.',
      'Every fir gets a sprig of holly. Call it a tip for the tree.',
    ],
    outfit: { coat: P.pine, hat: P.cream, scarf: P.carrot, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'earmuffs'] },
    // east of the fir lot (-36.6, 16.2), clear of the igloo and the first chalet row
    route: { kind: 'idle', x: -33.6, z: 17.4, rotY: Math.PI / 4 },
  },
  {
    id: 'carol-walker',
    name: 'Winnie',
    lines: [
      'Priya, the tea from your tent tastes of cloves and a little bit of rain.',
      'I do this lane twice every evening. It is the only place the fire pit smells of toast.',
      'Gentle with the snowman, he is not as sturdy as he looks.',
    ],
    outfit: { coat: P.coatMustard, hat: P.plum, scarf: P.cream, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'bun-hair'] },
    hobbies: ['warm', 'sit', 'wave', 'sip', 'watch'],
    route: {
      kind: 'wander',
      speed: 0.7,
      // the carol lane (z 30.5), east of the fire pit and west of the snowman
      points: [
        { x: -14.5, z: 30.5 },
        { x: -20.5, z: 30.5 },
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
    id: 'pavilion-tea',
    name: 'Priya',
    lines: [
      'Chai with a pinch of clove, Winnie, and a biscuit for the wait.',
      'The canopy keeps the snow off the pot. Everything else is up to the pot.',
      'Bertie sends his lamp boy for tea twice a night. I charge him in stories.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['apron', 'long-hair'] },
    // east of the west cream pavilion (-14.5, 35), beside the hall trees
    route: { kind: 'idle', x: -10.4, z: 35.4, rotY: Math.PI / 4 },
  },

  // ---------------- visitors: they come in through a gate, wander across the strips and leave again ----------------
  {
    id: 'visitor-hollis',
    name: 'Hollis',
    lines: [
      'Aiko, stand by the lamp. No, the other lamp. The one with the snow on its head.',
      'Just popped in before the last bus. Twelve photos and I have not even had a cocoa.',
      'The big tree is bigger in person. They always say that, and it is always true.',
    ],
    repeat: [['I will send these to my sister. She thinks London is only rain.']],
    outfit: { coat: P.dustyGreen, hat: P.goldLight, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['backpack'] },
    visitor: { stay: [330, 520] },
    hobbies: ['admire', 'watch', 'wave', 'post', 'sip'],
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -21.5, z: 5.2 },
        { x: -12.5, z: 4.6 },
        { x: -3.2, z: 4.6 },
        { x: -1.8, z: 5.6 },
        { x: -1.8, z: 9.0 },
        { x: 0, z: 11.8 },
        { x: 0, z: 13.5 },
        { x: -1.8, z: 16.0 },
        { x: -1.8, z: 20.6 },
        { x: -2.6, z: 22.0 },
        { x: -10.8, z: 22.0 },
        { x: -20.2, z: 21.5 },
        { x: -10.8, z: 22.0 },
        { x: -2.6, z: 22.0 },
        { x: -1.8, z: 20.6 },
        { x: -1.8, z: 16.0 },
        { x: 0, z: 13.5 },
        { x: 0, z: 11.8 },
        { x: -1.8, z: 9.0 },
        { x: -1.8, z: 5.6 },
        { x: -3.2, z: 4.6 },
        { x: -12.5, z: 4.6 },
      ],
    },
  },
  {
    id: 'visitor-aiko',
    name: 'Aiko',
    lines: [
      'Hollis, the map says the shrine is up the lane, but the map has been wrong twice.',
      'Look at the lanterns in the snow. I want to remember this and not just photograph it.',
      'We will leave when the clock says so. Not a minute earlier, I promise.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.sage, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    visitor: { stay: [300, 480] },
    hobbies: ['wish', 'sip', 'watch', 'admire', 'wave'],
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: 29.8, z: 22.4 },
        { x: 12.8, z: 22.4 },
        { x: -1.8, z: 20.6 },
        { x: -1.8, z: 16.0 },
        { x: 0, z: 13.5 },
        { x: 0, z: 11.8 },
        { x: -1.8, z: 9.0 },
        { x: -1.8, z: 5.6 },
        { x: 2.0, z: 4.4 },
        { x: 2.6, z: -4.5 },
        { x: 6.8, z: -4.5 },
        { x: 14.2, z: -4.5 },
        { x: 24.0, z: -4.5 },
        { x: 14.2, z: -4.5 },
        { x: 6.8, z: -4.5 },
        { x: 2.6, z: -4.5 },
        { x: 2.0, z: 4.4 },
        { x: -1.8, z: 5.6 },
        { x: -1.8, z: 9.0 },
        { x: 0, z: 11.8 },
        { x: 0, z: 13.5 },
        { x: -1.8, z: 16.0 },
        { x: -1.8, z: 20.6 },
        { x: 12.8, z: 22.4 },
      ],
    },
  },
  {
    id: 'visitor-dev',
    name: 'Dev',
    lines: [
      'Finished at nine. Bag full of paperwork, head full of chestnuts. Wrong order, but fine.',
      'The night bus runs every twenty minutes. I am treating that as a suggestion.',
      'Last bus is at ten past eleven, so one cup and then I run.',
    ],
    outfit: { coat: P.iron, hat: P.snow, scarf: P.carrot, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'tall', wear: ['satchel', 'glasses'] },
    visitor: { stay: [240, 360] },
    hobbies: ['sip', 'sit', 'warm', 'watch'],
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: -1.8, z: 30.6 },
        { x: 0.6, z: 30.6 },
        { x: 0.4, z: 21.0 },
        { x: 12.8, z: 22.4 },
        { x: 29.8, z: 22.4 },
        { x: 12.8, z: 22.4 },
        { x: 0.4, z: 21.0 },
        { x: 0.6, z: 30.6 },
      ],
    },
  },
  {
    id: 'visitor-odette',
    name: 'Odette',
    lines: [
      'Ben, hold my sleeve near the rink. It is full of people who think they can skate.',
      'We came on the afternoon train. The carousel is next, I promise, and then bed.',
      'Hot chocolate first, then the wheel. Sensible order, I say.',
    ],
    outfit: { coat: P.tangerine, hat: P.cream, scarf: P.pine, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'adult', wear: ['bun-hair'] },
    visitor: { stay: [420, 600] },
    hobbies: ['watch', 'sip', 'sit', 'warm', 'wave'],
    route: {
      kind: 'wander',
      speed: 0.9,
      points: [
        { x: -3.2, z: 4.6 },
        { x: -12.5, z: 4.6 },
        { x: -21.5, z: 5.2 },
        { x: -12.5, z: 4.6 },
      ],
    },
  },
  {
    id: 'visitor-ben',
    name: 'Ben',
    lines: [
      'Mum, the wheel is the biggest thing I have ever seen, and I have seen a bus.',
      'Can I hold the cocoa? I will be very careful. I promise on the bobble.',
      'Was that a reindeer? It looked at me like it knew a secret.',
    ],
    outfit: { coat: P.carrot, hat: P.snow, scarf: P.pine, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['earmuffs'] },
    visitor: { stay: [420, 600] },
    hobbies: ['pet', 'wave', 'ring', 'watch', 'sip'],
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: -26.5, z: 4.5 },
        { x: -21.5, z: 5.2 },
        { x: -12.5, z: 4.6 },
        { x: -3.2, z: 4.6 },
        { x: 2.0, z: 4.4 },
        { x: -3.2, z: 4.6 },
      ],
    },
  },
  {
    id: 'visitor-fitz',
    name: 'Fitz',
    lines: [
      'That hedge has not been trimmed since Michaelmas. I could weep. I shall wait till spring.',
      'Forty years of roses and I still say hello to every bare branch.',
      'Odette, mind the cold. It gets in the knees first and the heart afterwards.',
    ],
    outfit: { coat: P.woodDark, hat: P.cobble, scarf: P.goldLight, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['cane', 'flat-cap', 'beard'] },
    visitor: { stay: [360, 540] },
    hobbies: ['admire', 'sit', 'watch', 'wave', 'warm'],
    route: {
      kind: 'wander',
      speed: 0.6,
      points: [
        { x: -2.6, z: 17.8 },
        { x: -2.6, z: 22.0 },
        { x: -10.8, z: 22.0 },
        { x: -2.6, z: 22.0 },
        { x: 1.2, z: 21.0 },
        { x: -2.6, z: 22.0 },
      ],
    },
  },
  {
    id: 'visitor-saki',
    name: 'Saki',
    lines: [
      'My exam is in January and I am looking at lanterns. This is a fine plan.',
      'Dev, the scarf is not mine, it is my mother\'s. She would be happy it is outdoors.',
      'The tunnel hums when no one speaks. I tested it. For research.',
    ],
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['long-hair', 'backpack'] },
    visitor: { stay: [260, 420] },
    hobbies: ['wish', 'sip', 'watch', 'admire', 'sit'],
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: 26.0, z: 10.5 },
        { x: 11.0, z: 10.5 },
        { x: 6.8, z: 7.5 },
        { x: 2.6, z: 7.5 },
        { x: 2.0, z: 4.4 },
        { x: 2.6, z: -4.5 },
        { x: 6.8, z: -4.5 },
        { x: 14.2, z: -4.5 },
        { x: 24.0, z: -4.5 },
        { x: 14.2, z: -4.5 },
        { x: 6.8, z: -4.5 },
        { x: 2.6, z: -4.5 },
        { x: 2.0, z: 4.4 },
        { x: 2.6, z: 7.5 },
        { x: 6.8, z: 7.5 },
        { x: 11.0, z: 10.5 },
      ],
    },
  },
  {
    id: 'visitor-jun',
    name: 'Jun',
    lines: [
      'Last parcel of Christmas. After this I am only carrying chestnuts.',
      'Parcel for the chalet street, parcel for the alley. The bike is parked and I am on foot.',
      'Fastest route in the market is the hallway. Slowest is any lane with a vendor in it.',
      'Hollis owes me a tip for the directions. Paid in chestnuts, preferably.',
    ],
    outfit: { coat: P.clay, hat: P.iron, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['backpack', 'headphones'] },
    visitor: { stay: [200, 320] },
    hobbies: ['post', 'sip', 'wave', 'ring'],
    route: {
      kind: 'wander',
      speed: 1.5,
      points: [
        { x: 0.6, z: 30.6 },
        { x: 0.4, z: 21.0 },
        { x: -2.6, z: 22.0 },
        { x: -10.8, z: 22.0 },
        { x: -20.2, z: 21.5 },
        { x: -10.8, z: 22.0 },
        { x: -2.6, z: 22.0 },
        { x: 0.4, z: 21.0 },
        { x: 12.8, z: 22.4 },
        { x: 29.8, z: 22.4 },
        { x: 12.8, z: 22.4 },
      ],
    },
  },
  {
    id: 'choir-lead',
    name: 'Winifred',
    lines: [
      'Chins up, everyone, and hats straight. The chalet crowd always sits in the front.',
      'Start on the low note, Basil. London likes a carol that begins in a fog.',
    ],
    outfit: { coat: P.clay, hat: P.clayDeep, scarf: P.snow, skin: P.skin, hair: P.snow, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -12.6, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -18.6, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-alto',
    name: 'Posy',
    lines: [
      'My scarf has a hole and a story. Both are staying in the choir photo.',
      'Steady on the second verse, Winifred. The chimney sweep is listening.',
    ],
    outfit: { coat: P.tangerine, hat: P.clay, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -11.2, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -20.0, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-tenor',
    name: 'Basil',
    lines: [
      'Warmed up on a mince pie. Highly recommended vocal training.',
      'If I crack on the high note, blame the cold. And the pie.',
    ],
    outfit: { coat: P.sage, hat: P.clayDeep, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -9.8, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -17.2, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-bass',
    name: 'Gideon',
    lines: [
      'Somebody has to hold the bottom of the carol up. I enjoy the job.',
      'Last year a pigeon hit the high note for us. Humbling.',
    ],
    outfit: { coat: P.clayDeep, hat: P.clay, scarf: P.sageMist, skin: P.skinTan, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -12.6, z: 28.6, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -23.0, z: 32.7, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-soprano',
    name: 'Tilly',
    lines: [
      'Ready when you are, Winifred. I have been practising all week in the bath.',
      'Mind the icy patch by the bandstand, Posy. Singing is easier upright.',
    ],
    outfit: { coat: P.sageMist, hat: P.clay, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -11.2, z: 28.6, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -15.8, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'santa',
    name: 'Nicholas',
    lines: [
      'Ho ho ho, merry Christmas! Mind your elbows, I have a sack.',
      'Ho ho, mind the bells, Winifred. They tell the whole aisle I am coming.',
      'The sleigh is parked by the hall, so the reindeer get a rest.', 'Do not tell them about the stairs.',
      'Every chalet gets a wave and a jingle. That is the whole secret of Christmas.',
    ],
    outfit: { coat: P.clay, hat: P.clay, scarf: P.snow, skin: P.skin, hair: P.snow, hatStyle: 'santa', build: 'elder', wear: ['bun-hair'] },
    // waits by the sleigh; now and then he walks the chalet aisle ringing his bell (sim/scenes.ts santaWalk)
    route: { kind: 'idle', x: -6.6, z: 31.4, rotY: Math.PI / 4 },
  },

  // ---------------- inside the walk-in buildings: regulars who keep them busy ----------------
  // pub (centre -27, -4.2, rotated: world = (x + lz, z - lx))
  {
    id: 'pub-marge',
    name: 'Marge',
    lines: [
      'Stan is wearing the paper crown from the cracker. He thinks it suits him.',
      'Stan has told the one about the horse three times. I counted, and I kept the change.',
      'Hot pie, cold feet, warm company, Stan. The order has never mattered.',
      'I come for the fire and stay for the gossip. The fire is the lesser draw.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['glasses', 'bun-hair'] },
    // between the bar and the front table, local (-0.8, 1.7)
    route: { kind: 'idle', x: -25.3, z: -3.4, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'pub-cyril',
    name: 'Cyril',
    lines: [
      'Twelve years on the same stool and Reg still asks what I am having.',
      'A quiz night is only fun if someone cheats.', 'Tonight it is Marge, and I am watching her hands.',
      'Last orders is a rumour. Reg has not said it once.',
    ],
    outfit: { coat: P.indigo, hat: P.iron, scarf: P.red, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['flat-cap'] },
    // local (0.9, 0.7), open floor on the hearth side
    route: { kind: 'idle', x: -26.3, z: -5.1, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },

  // konbini (centre 33, 31.5, unrotated)
  {
    id: 'konbini-haruka',
    name: 'Haruka',
    lines: [
      'Night shift, last train missed, hot coffee in a can. A very merry one, all the same.',
      'I only came in for tissues. I am leaving with oden, a magazine and a small plush frog.',
      'The warm shelf is the best invention of the century. I would marry the warm shelf.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['headphones', 'long-hair'] },
    // near the checkout, clear of the oden spot, local (-0.2, 1.5)
    route: { kind: 'idle', x: 32.8, z: 33.0, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['admire', 'sip', 'sit'],
  },
  {
    id: 'konbini-itsuki',
    name: 'Itsuki',
    lines: [
      'Every night I tell myself one onigiri. Every night the freezer has other plans.',
      'Ice cream in winter is a very honest pleasure. Nobody judges anyone under these lights.',
      'Study break, they said. I have been standing at this shelf for forty minutes.',
    ],
    outfit: { coat: P.roof, hat: P.snow, scarf: P.sage, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'glasses'] },
    // back right of the shop, local (2.8, 2.2)
    route: { kind: 'idle', x: 35.8, z: 33.7, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['admire', 'sip', 'sit'],
  },

  // flagship izakaya (centre 20.3, 17.8, unrotated)
  {
    id: 'izakaya-daisuke',
    name: 'Daisuke',
    lines: [
      'Second round, and the grilled chicken skin is still the best part of the week.',
      'Masaru remembers everyone\'s order.', 'He does not remember my name. We both prefer it that way.',
      'Kampai first, complain about work second. That is the rule here.',
    ],
    outfit: { coat: P.coatMustard, hat: P.iron, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'stout', wear: ['happi'] },
    // open floor west of the counter stools, local (-2.7, 1.1)
    route: { kind: 'idle', x: 17.6, z: 18.9, rotY: 0 },
    idle: 'sway',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'izakaya-toru',
    name: 'Toru',
    lines: [
      'Just one cup, I said, three cups ago. Masaru pours as if the bottle has a mind of its own.',
      'A good counter always has room for one more. That is how I tell.',
      'Salted edamame is the only honest snack. Everything else is an excuse for more sake.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.cream, scarf: P.redDeep, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['glasses', 'moustache'] },
    // open floor east of the counter, local (2.2, 1.2)
    route: { kind: 'idle', x: 22.5, z: 19.0, rotY: 0 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'izakaya-emi',
    name: 'Emi',
    lines: [
      'The grill smoke gets in my hair and I do not mind one bit.',
      'Whoever said winter is quiet never sat at this counter on a Friday.',
      'I come for the stories. The sake is just the ticket.',
    ],
    outfit: { coat: P.plum, hat: P.snow, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    // by the sake-barrel end, local (2.9, 0.6)
    route: { kind: 'idle', x: 23.2, z: 18.4, rotY: 0 },
    idle: 'sway',
    hobbies: ['sit', 'sip', 'warm'],
  },

  // tea pavilion (centre 27.1, 38, rotated: world = (x + lz, z - lx))
  {
    id: 'tea-sachiko',
    name: 'Sachiko',
    lines: [
      'Whisk, rest, offer the bowl. Nothing else matters in the next five minutes.',
      'The coals want patience. So do guests. So do I.',
      'A tea room this small hears everything. That is why I keep the conversation light.',
    ],
    outfit: { coat: P.cocoa, hat: P.cream, scarf: P.sage, skin: P.skin, hair: P.woodDark, hatStyle: 'none', build: 'elder', wear: ['bun-hair', 'apron'] },
    // host's corner on the camera side, clear of the doorway route, local (-1.7, -0.2)
    route: { kind: 'idle', x: 26.9, z: 39.7, rotY: Math.PI / 2 },
  },
  {
    id: 'tea-oliver',
    name: 'Oliver',
    lines: [
      'Nobody told me you turn the bowl twice. I turned it three times. I think it still counts.',
      'The tea tastes like a very green garden after rain. I am not ready to leave.',
      'Sitting on the floor is an art. My knees have filed a complaint.',
    ],
    outfit: { coat: P.coatGreen, hat: P.pink, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'bobble', build: 'adult', wear: ['satchel'] },
    // on the floor of the pavilion (footprint 27.1 +-2.5, 38 +-2.5), local (+0.7, +1.2): clear of the chabudai, cushions, hearth and doorway route
    route: { kind: 'idle', x: 27.8, z: 39.2, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },

  // warming lodge (centre -12, 13.6, unrotated)
  {
    id: 'hut-gus',
    name: 'Gus',
    lines: [
      'Stove is stoked, cocoa is hot, and the boots by the door are not mine.',
      'Twenty winters keeping this lodge. The kettle still beats me to the whistle.',
      'Astrid, stamp your boots and sit by the stove. The rules are short here.',
    ],
    outfit: { coat: P.coatGreen, hat: P.clay, scarf: P.cream, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'stout', wear: ['beard', 'apron'] },
    // by the stove end, local (1.6, 0.6)
    route: { kind: 'idle', x: -10.4, z: 14.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'hut-astrid',
    name: 'Astrid',
    lines: [
      'Fingers back, finally. I could kiss this stove. I will not, but I could.',
      'Skated four laps and sat down for twenty minutes. Perfect ratio.',
      'There is a very serious dog outside who judges everyone who comes in for cocoa.',
    ],
    outfit: { coat: P.red, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'adult', wear: ['earmuffs', 'long-hair'] },
    // open floor east of the bench exit, local (0.8, 0.9)
    route: { kind: 'idle', x: -11.2, z: 14.5, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'hut-stoker',
    name: 'Ole',
    lines: [
      'Gus, the stove is hungry again. Two more logs and it will purr.',
      'Oak burns slow and the ash lies soft. Birch is for show-offs.',
      'Every skater thinks the stove is the warmest thing here. The woodpile knows better.',
    ],
    outfit: { coat: P.coatBlue, hat: P.iron, scarf: P.tangerine, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'tall', wear: ['flat-cap', 'apron'] },
    // by the woodpile west of the stove, local (-0.6, -0.9), over 1 m from the 'warming-hut' spot he steps to now and then
    route: { kind: 'idle', x: -12.6, z: 12.7, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['warm'],
  },

  // christmas cottage (centre -32.9, 32.6, unrotated)
  {
    id: 'cottage-nils',
    name: 'Nils',
    lines: [
      'A mince pie for Santa and a carrot for the reindeer. I checked the list.',
      'I am not peeking. I am inspecting. For the family.',
      'The big one with the green bow is mine. I can tell by how it rattles.',
      'Grandpa says Santa only comes if the biscuits are the good ones.', 'Edith, are these the good ones?',
    ],
    outfit: { coat: P.coatMustard, hat: P.red, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid' },
    // by the rug, local (-1.2, 0.3)
    route: { kind: 'idle', x: -34.1, z: 32.9, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['admire', 'sip', 'warm', 'sit'],
  },
  {
    id: 'cottage-bjorn',
    name: 'Bjorn',
    lines: [
      'A grandfather\'s duty: pretend not to see the biscuit crumbs on a very guilty chin.',
      'Edith, a second cup, if the kettle is willing.', 'Then the story of the winter the river froze.',
      'There is nothing wrong with dozing in an armchair on a snowy night. Nothing at all.',
    ],
    outfit: { coat: P.cocoa, hat: P.beige, scarf: P.red, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['cane', 'glasses', 'moustache'] },
    // near the kitchen end, local (2.6, 1.6)
    route: { kind: 'idle', x: -30.3, z: 34.2, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['sit', 'warm', 'sip'],
  },
  // ---------------- group vignettes ----------------
  // Rink skaters: a trio that never leaves the ice (no hobbies), looping the boards in both directions and the middle
  {
    id: 'skater-ravi',
    name: 'Ravi',
    lines: [
      'Outside edge, inside edge, outside edge. Say it fast and you almost skate.',
      'Noor says I look like a heron on a frozen puddle. She is not wrong.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: [] },
    route: {
      kind: 'wander',
      speed: 1.35,
      // outer lap, clockwise from the north-west corner (rink x -30..-16, z 7..16, kept ~1.4 m in from the boards)
      points: [
        { x: -28.6, z: 8.4 },
        { x: -17.6, z: 8.4 },
        { x: -17.6, z: 14.6 },
        { x: -28.6, z: 14.6 },
      ],
    },
  },
  {
    id: 'skater-noor',
    name: 'Noor',
    lines: [
      'Race you to the far boards, Ravi. Loser carries the skates home.',
      'Arms out, chin up, and pretend the whole rink is yours.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    route: {
      kind: 'wander',
      speed: 1.25,
      // outer lap the other way round
      points: [
        { x: -17.6, z: 14.6 },
        { x: -17.6, z: 8.4 },
        { x: -28.6, z: 8.4 },
        { x: -28.6, z: 14.6 },
      ],
    },
  },
  {
    id: 'skater-pip',
    name: 'Tansy',
    lines: [
      'I can go backwards now! Only for three seconds, but it counts.',
      'Noor lets me hold her scarf on the corners. It is not cheating, it is teamwork.',
    ],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.indigo, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    route: {
      kind: 'wander',
      speed: 0.95,
      // wobbly figure round the middle of the ice
      points: [
        { x: -23.4, z: 13.6 },
        { x: -25.4, z: 11.2 },
        { x: -22.0, z: 10.8 },
        { x: -20.6, z: 13.2 },
      ],
    },
  },
  // Two more rink skaters: a pair weaving the inner ice and the diagonals, away from the trio's boards loop
  {
    id: 'skater-mei',
    name: 'Maya',
    lines: [
      'Inner ring is mine today. Ravi keeps the boards, I keep the middle.',
      'The ice sounds different at night. Softer, like a held breath.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: {
      kind: 'wander',
      speed: 1.15,
      points: [
        { x: -26.6, z: 12.8 },
        { x: -26.6, z: 10.4 },
        { x: -20.2, z: 10.4 },
        { x: -20.2, z: 12.8 },
      ],
    },
  },
  {
    id: 'skater-oskar',
    name: 'Oskar',
    lines: [
      'Diagonals only. It confuses the other skaters and delights me.',
      'Maya says I carve like a man signing a cheque. I say it is elegant.',
    ],
    outfit: { coat: P.coatMustard, hat: P.snow, scarf: P.indigo, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'tall', wear: [] },
    route: {
      kind: 'wander',
      speed: 1.3,
      points: [
        { x: -19.0, z: 9.2 },
        { x: -27.2, z: 13.4 },
        { x: -19.0, z: 13.4 },
        { x: -27.2, z: 9.2 },
      ],
    },
  },
  // Two more background walkers on the London chalet street (aisle z 22, lamps at x -14.25, -21.25 and -28.25)
  {
    id: 'chalet-dora',
    name: 'Dora',
    lines: [
      'Every chalet smells of something different. This one is clove and that one is toast.',
      'I came for a scarf and I am leaving with a bag of fudge. Sensible enough.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    hobbies: ['sip', 'watch', 'warm'],
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -17.5, z: 22.0 },
        { x: -24.5, z: 22.2 },
        { x: -27.4, z: 22.0 },
        { x: -20.4, z: 21.8 },
      ],
    },
  },
  {
    id: 'chalet-leo',
    name: 'Leo',
    lines: [
      'One present left, and it is for Dora. Dora, stop looking.',
      'Dora walks the aisle slowly. I walk it twice as slowly and look at everything.',
      'Someone hung bunting over the gingerbread chalet. Very patriotic, very sticky.',
    ],
    outfit: { coat: P.plum, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble', build: 'tall', wear: ['earmuffs'] },
    hobbies: ['sip', 'watch'],
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -26.2, z: 22.1 },
        { x: -19.0, z: 22.0 },
        { x: -16.4, z: 22.3 },
        { x: -23.0, z: 21.9 },
      ],
    },
  },
  // Two browsers at the Nakamise yatai rows (lane centre z -4.5, lantern poles at x 15 / 29.5 z -6.2 and (22, -2.8))
  {
    id: 'browse-kenji',
    name: 'Kenta',
    lines: [
      'Takoyaki or yakitori. I have been deciding for ten minutes. The lane is patient.',
      'The lanterns make everything look like it has already been cooked just right.',
    ],
    outfit: { coat: P.coatBlue, hat: P.cream, scarf: P.vermilion, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: [] },
    route: { kind: 'idle', x: 17.2, z: -4.3, rotY: Math.PI },
  },
  {
    id: 'browse-yui',
    name: 'Yui',
    lines: [
      'That oden stall has a daikon the size of my fist. I am being brave about it.',
      'One stall facing each side, and my feet keep wanting to turn both ways.',
    ],
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.pink, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 27.4, z: -4.1, rotY: 0 },
  },
  // Nakamise queue at the taiyaki yatai (LAYOUT.yatai[4], stand spot (22.2, -5.5)): three friends queued along the lane waiting their turn
  {
    id: 'queue-aiko',
    name: 'Akane',
    lines: [
      'Three people ahead of me and I can already smell the red bean.',
      'The queue is part of the taiyaki, Shota. Nobody warns anyone about that.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 23.1, z: -5.6, rotY: -1.46 },
  },
  {
    id: 'queue-sota',
    name: 'Shota',
    lines: [
      'Akane always picks the stall with the longest line. She says it means it is good.',
      'My hands are so cold I could hold the taiyaki like a hot water bottle.',
    ],
    outfit: { coat: P.teal, hat: P.snow, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'tall', wear: ['earmuffs'] },
    route: { kind: 'idle', x: 24.0, z: -5.1, rotY: -2.07 },
  },
  {
    id: 'queue-mina',
    name: 'Mina',
    lines: [
      'Custard for me, red bean for them. We split and nobody argues.',
      'I counted. There are seven taiyaki on the plate and four people in front of us.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.snow, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    route: { kind: 'idle', x: 24.9, z: -4.6, rotY: -2.07 },
  },
  {
    id: 'roaster-percy',
    name: 'Percy',
    lines: [
      'Chestnuts want patience. Shake the drum, count to ten, shake it again.',
      'The drum on the lane is the warmest spot on this side of the river.',
      'One burnt chestnut per batch. That one is my payment.',
    ],
    outfit: { coat: P.coatMustard, hat: P.clay, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // beside the chestnut roaster (-26.2, 27.9), west of its stand spot (-26.2, 29.2)
    route: { kind: 'idle', x: -27.3, z: 27.0, rotY: 0.9 },
    idle: 'sway',
    hobbies: ['warm', 'sip', 'sit', 'watch', 'admire'],
  },
  {
    id: 'lawn-ivy',
    name: 'Ivy',
    lines: [
      'The picnic rug out on the lawn is the best splash of red in the whole market.',
      'I sketch the sledges first. They never move and they never complain.',
    ],
    outfit: { coat: P.teal, hat: P.tangerine, scarf: P.snow, skin: P.skinTan, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    // on the open strip inside the west fence, looking out over the lawn scenes; viewing spots at z 30.0 and 35.0
    route: { kind: 'idle', x: -39.3, z: 32.6, rotY: -Math.PI / 2 },
    hobbies: ['admire', 'watch', 'sit', 'warm', 'sip'],
  },
  {
    id: 'tea-bench-ume',
    name: 'Ume',
    lines: [
      'This bench catches the last of the lantern light. I save it for my tea.',
      'Hot tea in both hands and the ashiyu steaming next door. That is a whole evening.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'earmuffs'] },
    // beside the hot-tea bench (35.6, 22.3), off its seat exit at z 23.3
    route: { kind: 'idle', x: 34.1, z: 23.6, rotY: 2.3 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm', 'admire', 'watch'],
  },
  {
    id: 'jizo-haru',
    name: 'Haru',
    lines: [
      'Three little jizo out there in their red bibs. Somebody knits them new ones every winter.',
      'I bow to them on the way past. It costs nothing and the evening feels lighter.',
    ],
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'tall', wear: ['earmuffs'] },
    // on the open strip inside the east fence, facing the jizo and bamboo path beyond it; viewing spots at z 31.9 and 34.3
    route: { kind: 'idle', x: 39.3, z: 33.1, rotY: Math.PI / 2 },
    hobbies: ['wish', 'admire', 'watch', 'sit', 'sip'],
  },
  {
    id: 'sledge-wren',
    name: 'Wren',
    lines: [
      'The clay sledge in the middle is mine. The runners squeak and I love it.',
      'I pull my scarf up and stand here till the lamp gets its glow back.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    // west strip inside the fence, north of Ivy; looking out over the sledges (viewing spot -39.3, 30.0)
    route: { kind: 'idle', x: -39.3, z: 28.0, rotY: -Math.PI / 2 },
    hobbies: ['admire', 'watch', 'sit', 'warm'],
  },
  {
    id: 'bamboo-kaito',
    name: 'Kaito',
    lines: [
      'The bamboo fence on the lawn leans a little more every winter. I like it that way.',
      'Stepping stones in the snow, one, two, three. I count them every time.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['glasses'] },
    // east strip inside the fence, south of Haru; viewing spots at z 31.9 and 34.3
    route: { kind: 'idle', x: 38.0, z: 36.0, rotY: Math.PI / 2 },
    hobbies: ['admire', 'wish', 'sit', 'sip'],
  },
  {
    id: 'lantern-nori',
    name: 'Nori',
    lines: [
      'Two stone lanterns and a torii the size of a doorframe. That is my kind of shrine.',
      'I leave a coin on the offering box every time I pass. It has never complained.',
    ],
    outfit: { coat: P.plum, hat: P.tangerine, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    // east strip inside the fence, north of Haru, looking out at the bamboo path and the jizo row
    route: { kind: 'idle', x: 39.3, z: 29.3, rotY: Math.PI / 2 },
    hobbies: ['wish', 'admire', 'watch', 'sip'],
  },
  // ---------------- north-west: Strasbourg ----------------
  {
    id: 'stork-child',
    name: 'Lotte',
    lines: [
      'There she is, Mamie, a stork who stayed for Christmas. She has snow on her back.',
      'Grandpa says storks bring luck to the house. This house has been lucky since forever.',
      'If I stand very still she might clap her beak at me. That is how storks say hello.',
    ],
    repeat: [['The nest is bigger than my whole bed.', 'Imagine being that tall and still afraid of the wind.']],
    outfit: { coat: P.tangerine, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['watch', 'wave', 'admire', 'sip'],
    // along the quay on the canal's east bank, from the south lane up to the cathedral forecourt (clear of the quay lamps at x -31.1)
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -33.2, z: -49.5 },
        { x: -33.2, z: -58.5 },
        { x: -33.2, z: -67.5 },
        { x: -33.2, z: -58.5 },
      ],
    },
  },
  {
    id: 'mamie-odile',
    name: 'Mamie Odile',
    idle: 'sway',
    lines: [
      'The buche is in the larder, Lotte, and I have counted the meringue mushrooms.',
      'Fifty winters on this quay, and the storks have never missed one. Not one.',
      'The houses lean towards each other like gossips. That is how Petite France keeps warm.',
    ],
    repeat: [['Lotte, hold the bag with both hands.', 'There is a bretzel in it, and it is still a little warm.']],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['bun-hair', 'cane'] },
    // on the quay, facing the canal and the stork house (x -38, z -56.1)
    route: { kind: 'idle', x: -33.0, z: -54.3, rotY: -Math.PI / 2 },
    hobbies: ['watch', 'admire', 'sip', 'wave'],
  },
  {
    id: 'tourist-ines',
    name: 'Ines',
    lines: [
      'The tree is taller than the house I grew up in. How do they even get the star up there?',
      'A tarte flambee, a hot wine and a cathedral. I would say the evening is already a success.',
      'Every chalet has a different smell. I could follow my nose around this square all night.',
    ],
    repeat: [['Paul, look at the little glass bauble. It has the whole square in it, upside down.']],
    outfit: { coat: P.coatBlue, hat: P.clayLight, scarf: P.cream, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['satchel', 'long-hair'] },
    hobbies: ['admire', 'sip', 'watch', 'wish', 'sit'],
    // round the giant tree, out through the east gate of the square and into the main street
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -20, z: -54.2 },
        { x: -13.5, z: -59.8 },
        { x: -7.0, z: -59.8 },
        { x: -2.5, z: -59.8 },
        { x: -7.0, z: -59.8 },
        { x: -13.5, z: -59.8 },
      ],
    },
  },
  {
    id: 'tourist-paul',
    name: 'Paul',
    idle: 'look',
    lines: [
      'A hundred and forty-two metres of pink sandstone, Ines.', 'They shrank it for the night, but still.',
      'One spire, because the other tower never got finished. I rather like it lopsided.',
    ],
    repeat: [['Ines, hold the camera still.', 'The rose window is the whole point, and the lamps are making it glow.']],
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['glasses', 'backpack'] },
    // on the cathedral forecourt, looking up at the facade (centre -27.5, -77)
    route: { kind: 'idle', x: -25.2, z: -74.8, rotY: -2.33 },
    hobbies: ['admire', 'watch', 'sip', 'wish'],
  },
  // Strasbourg fill: people at the tree, the chalets, the quay, lane A and the forecourt. Chalet customers stand on the tree side
  // of their stall (ring radius 10 round (-20, -60); the stall colliders reach 1.18 m in front of the stall centre, so r 7.8 is 1.0 m clear of them).
  {
    id: 'sb-etienne',
    name: 'Etienne',
    lines: [
      'Odon, they hang four hundred baubles on that tree and I have counted the first nine.',
      'The star on top is lit from inside. The stork on her nest glows without any help.',
      'A full lap of the square before the vin chaud. That is the rule on this side of the Rhine.',
    ],
    repeat: [['Odon, the tree has a fir smell I would bottle if the bottle were big enough.']],
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['satchel'] },
    hobbies: ['admire', 'sip', 'watch', 'wish'],
    // there and back along the south side of the square, inside the lamps (tree collider r 2.3, lamps r 0.25)
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -25.0, z: -62.0 },
        { x: -22.5, z: -65.4 },
        { x: -17.5, z: -65.4 },
        { x: -14.5, z: -62.0 },
        { x: -17.5, z: -65.4 },
        { x: -22.5, z: -65.4 },
      ],
    },
  },
  {
    id: 'sb-odon',
    name: 'Odon',
    idle: 'look',
    lines: [
      'Etienne, the tree is a Vosges fir. In my grandfather\'s day it burned real candles.',
      'Now it is lit by a hundred little bulbs and one nervous electrician.',
      'The star was made in Meisenthal. Every ball on this tree was blown there by hand.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.clay, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'glasses'] },
    hobbies: ['admire', 'wish', 'watch'],
    // west of the tree, 4.3 m from its middle (collider edge 2.0 m away), looking up at it
    route: { kind: 'idle', x: -24.3, z: -59.0, rotY: 1.8 },
  },
  {
    id: 'sb-margaux',
    name: 'Margaux',
    lines: [
      'Joyeux Noel, Jules. Even the stork gets one.',
      'Jules, one vin chaud and one hot apple, please. Cinnamon on both, and a clove for luck.',
      'The mugs are the point. I collect one every year, and my shelf is a map by now.',
      'Under the tree is where the evening starts, so I will take mine there.',
    ],
    outfit: { coat: P.plum, hat: P.goldLight, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    hobbies: ['sip', 'admire', 'wave'],
    // customer at the vin chaud chalet (ring slot 2, tree side); late evening she joins the group under the tree
    route: { kind: 'idle', x: -14.48, z: -54.48, rotY: Math.PI / 4 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: -19.0, z: -63.8, rotY: -0.26 } }],
  },
  {
    id: 'sb-jules',
    name: 'Jules',
    idle: 'sway',
    lines: [
      'Margaux, a bag of bredele and then I am done. That is what I told Minou, anyway.',
      'Anise stars, cinnamon stars, butter ones. Grandmother baked eleven kinds, hid the twelfth.',
      'The trick is to eat the broken ones first. They taste exactly the same.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.red, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'stout', wear: ['moustache'] },
    hobbies: ['sip', 'admire', 'watch'],
    // customer at the bredele chalet (ring slot 1, tree side); late evening he stands under the tree beside Margaux
    route: { kind: 'idle', x: -12.79, z: -57.02, rotY: 1.18 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: -21.0, z: -63.8, rotY: 0.26 } }],
  },
  {
    id: 'sb-viviane',
    name: 'Viviane',
    idle: 'look',
    lines: [
      'Bruno, the dry Riesling from the cellar behind the chalet. The sweet one is for after.',
      'They pour it in a glass with a green stem, the Alsace way. It looks like a little bell.',
      'My mother says a glass of wine at dusk and the cathedral clock sounds kinder.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.plum, skin: P.skin, hair: P.cocoa, hatStyle: 'none', build: 'adult', wear: ['long-hair', 'satchel'] },
    hobbies: ['sip', 'admire', 'watch'],
    // customer at the wine chalet (ring slot 7, tree side)
    route: { kind: 'idle', x: -25.5, z: -65.5, rotY: -2.36 },
  },
  {
    id: 'sb-bruno',
    name: 'Bruno',
    lines: [
      'Viviane, I am going to the tarte flambee cart and I am coming back with two.',
      'The cathedral clock strikes the quarter and the whole forecourt looks up. Every time.',
      'Pain d\'epices for the road, then the quay to see if the stork is home.',
    ],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack'] },
    hobbies: ['sip', 'admire', 'watch', 'wave'],
    // along lane C, from the cart pocket toward the crib; east of the cathedral colliders (front edge z -76.5)
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -9.0, z: -73.5 },
        { x: -16.0, z: -73.5 },
        { x: -29.0, z: -73.5 },
        { x: -16.0, z: -73.5 },
      ],
    },
  },
  {
    id: 'sb-hansel',
    name: 'Hansel',
    idle: 'look',
    lines: [
      'Odile, she has not moved for an hour. A stork who holds still is a stork who is thinking.',
      'My father fed the storks on the Strasbourg roofs. They always came back the next year.',
      'The ice on the canal is thick enough for the pigeons and not one gram more.',
    ],
    outfit: { coat: P.woodDark, hat: P.sage, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['beard', 'cane'] },
    hobbies: ['watch', 'admire', 'wave'],
    // on the quay at the canal edge, facing the ice; quay lamp (-31.1, -62.0) is 1.8 m away, Mamie Odile 6.7 m north
    route: { kind: 'idle', x: -32.6, z: -61.0, rotY: -Math.PI / 2 },
  },
  {
    id: 'sb-dario',
    name: 'Dario',
    idle: 'look',
    lines: [
      'Wen, this is the canal. The whole canal. It is the width of my hallway and frozen solid.',
      'Look at the houses, every floor leans a little further out than the one below.',
      'Three storks on the postcards and one on the chimney. I think the postcards are right.',
    ],
    outfit: { coat: P.indigo, hat: P.tangerine, scarf: P.snow, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'glasses'] },
    hobbies: ['admire', 'watch', 'wish'],
    // corner of lane A and the quay, looking west over the canal (quay lamp (-31.1, -48.5) is 2.0 m away)
    route: { kind: 'idle', x: -31.6, z: -46.6, rotY: -Math.PI / 2 },
  },
  {
    id: 'sb-wen',
    name: 'Wen',
    lines: [
      'Dario, I want the one photo where the half-timbering looks like a gingerbread house.',
      'We walked the whole of lane A and someone is selling nougat at the end of it. Fate.',
      'Wait for the lamp to blink and then the canal looks like glass. Hold still.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.teal, skin: P.skin, hair: P.iron, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'satchel'] },
    hobbies: ['admire', 'sip', 'wish', 'watch'],
    // up and down lane A (z -47, 3 m wide), clear of the quay lamps and of the chalets north of it
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -27.0, z: -46.6 },
        { x: -19.0, z: -46.6 },
        { x: -11.0, z: -46.6 },
        { x: -19.0, z: -46.6 },
      ],
    },
  },
  {
    id: 'sb-minou',
    name: 'Minou',
    lines: [
      'Papi Jules says the bredele are for after supper, but the after is very far away.',
      'The wooden stork at the toy chalet has a bell on its leg. I rang it once. Quietly.',
      'If I wish at the crib the star might blink twice. I am going to try.',
    ],
    repeat: [['Papi, I counted the lamps along the forecourt. There are two, and one is shy.']],
    outfit: { coat: P.coatBlue, hat: P.clayLight, scarf: P.tangerine, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['wish', 'watch', 'wave', 'admire'],
    // lane C near the crib (spot at (-37, -73.9)), between the quay lamp-lit corner and the forecourt lamp (-33, -71.8)
    route: {
      kind: 'wander',
      speed: 1.15,
      points: [
        { x: -36.0, z: -74.4 },
        { x: -31.0, z: -74.4 },
        { x: -31.0, z: -73.0 },
        { x: -36.0, z: -73.0 },
      ],
    },
  },
  // ---------------- north-east: Nuremberg ----------------
  {
    id: 'christkind',
    name: 'Christkind',
    idle: 'sway',
    lines: [
      'Crown straight, wings straight. Frohe Weihnachten, to the very back of the square.',
      'Nuremberg has had a Christkind every year since the war.', 'And each one worries about the stairs.',
      'The gold hair is wool, the voice is my own. Both have to carry to the back of the square.',
    ],
    repeat: [['Kunigunde, is there a lebkuchen going spare?', 'Angels sing better with a little ginger in them.']],
    outfit: { coat: P.cream, hat: P.goldLight, scarf: P.gold, skin: P.skin, hair: P.goldLight, hatStyle: 'none', build: 'adult', wear: ['long-hair', 'skirt'] },
    // on the forecourt in front of the Frauenkirche porch, facing the Hauptmarkt
    route: { kind: 'idle', x: 21.0, z: -74.6, rotY: Math.PI / 4 },
  },
  {
    id: 'kunigunde',
    name: 'Kunigunde',
    lines: [
      'Fresh trays from the oven, and every lebkuchen has to be carried flat.', 'Flat, like a promise.',
      'The honey comes from the forest beyond the city.', 'The spices come from further, and cost more.',
      'My mother baked for the old market, and I bake for the new one. The recipe never noticed.',
    ],
    repeat: [['Fritzi, one heart, not three. The stall is counting, and so am I.']],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['apron', 'bun-hair'] },
    hobbies: ['sip', 'admire', 'watch', 'sit'],
    // up and down the stall aisle between the two rows of striped stalls (aisle z -46.8)
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: 10.5, z: -46.8 },
        { x: 18.0, z: -46.8 },
        { x: 27.0, z: -46.8 },
        { x: 18.0, z: -46.8 },
      ],
    },
  },
  {
    id: 'fritzi',
    name: 'Fritzi',
    lines: [
      'Turn the golden ring three times, Mama said. A Christmas wish works fastest.',
      'I can see the Christkind from here. She waved, and nobody else saw. Only me.',
      'Prune men have no hands and no feet, but they are still the best toy in the square.',
    ],
    repeat: [['Kunigunde gave me a broken heart, the good kind. The icing is still wet.']],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.snow, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['wish', 'admire', 'watch', 'sip'],
    // round the Schoener Brunnen on the open cobbles of the Hauptmarkt
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: 25.5, z: -60 },
        { x: 21, z: -55.5 },
        { x: 16.5, z: -60 },
        { x: 21, z: -64.5 },
      ],
    },
  },
  {
    id: 'tourist-theo',
    name: 'Theo',
    idle: 'look',
    lines: [
      'The Frauenkirche clock has seven electors walking round an emperor.', 'I am told it is punctual.',
      'Gothic gable, brick roof, an angel on the balcony.', 'Whoever drew this knew exactly what they were doing.',
    ],
    repeat: [['Mei, the castle is up on its rock behind us. We can walk there after the sausages.']],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.clay, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'glasses'] },
    // on the forecourt, looking up at the facade (centre 21, -82.2)
    route: { kind: 'idle', x: 16.2, z: -75.0, rotY: Math.PI },
    hobbies: ['admire', 'watch', 'sip', 'wish'],
  },
  {
    id: 'tourist-mei',
    name: 'Mei',
    lines: [
      'Three sausages in one roll. In my country that would be a scandal, and here it is dinner.',
      'Every stall has the same red and white stripes.', 'It is like walking through a very tidy flag.',
      'The castle on the rock, the golden fountain, a gingerbread heart.', 'This is my kind of postcard.',
    ],
    repeat: [['Theo, I bought a prune man. He has a walnut face, and I think he is judging you.']],
    outfit: { coat: P.coatGreen, hat: P.tangerine, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['satchel', 'long-hair'] },
    hobbies: ['admire', 'sip', 'wish', 'watch', 'sit'],
    // down the quay lane in front of the east houses, then back
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: 34.4, z: -48.5 },
        { x: 34.4, z: -59.5 },
        { x: 34.4, z: -70.0 },
        { x: 34.4, z: -59.5 },
      ],
    },
  },
  // Nuremberg fill: the fountain, the stalls, the Frauenkirche forecourt and the castle path. Stall customers stand 2.0 m in front of the
  // stall centre (front colliders reach 1.18 m); fountain spots are >= 4.2 m from its middle (fence collider r 2.25); the church colliders end at z -77.85
  // (porch -76.75), the castle's at z -79.2 and the east houses' at x 35.8.
  {
    id: 'nb-gustl',
    name: 'Gerhard',
    idle: 'look',
    lines: [
      'Irmgard, forty figures on the Schoener Brunnen and I have only ever found thirty-nine.',
      'They say the golden ring has to be turned with the right hand and a quiet mind.',
      'My father built the scaffolding when they restored it. He never let us touch the gold.',
    ],
    repeat: [['Irmgard, the spire is lit from inside tonight. It looks like a candle in a glass.']],
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'moustache'] },
    hobbies: ['admire', 'wish', 'watch'],
    // south-west of the fountain, looking up at the spire (lamp (15.6, -54.6) is 3.4 m away)
    route: { kind: 'idle', x: 17.6, z: -57.4, rotY: 2.22 },
  },
  {
    id: 'nb-irmgard',
    name: 'Irmgard',
    lines: [
      'Potato salad and sausages at Christmas. Gerhard would riot at anything else.',
      'Gerhard, you say thirty-nine every year, and the fortieth is always behind you.',
      'Hot Gluehwein first, then the ring. A wish goes down better with something warm inside.',
      'The cobbles here are older than the fountain. I like to think they remember the market.',
    ],
    outfit: { coat: P.plum, hat: P.goldLight, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'satchel'] },
    hobbies: ['sip', 'wish', 'admire', 'wave'],
    // east side of the Hauptmarkt (4.5 m from the fountain's middle, lamp (26.4, -65.4) is 3.7 m away); in the late evening she joins Gerhard
    route: { kind: 'idle', x: 25.0, z: -62.0, rotY: -1.11 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: 15.4, z: -58.8, rotY: 1.2 } }],
  },
  {
    id: 'nb-hedwig',
    name: 'Hedwig',
    lines: [
      'Frohe Weihnachten, Wolfram. There, I said it before you did.',
      'Leni, one more lap of the Hauptmarkt before the Rostbratwurst. It is a Franconian rule.',
      'Three sausages in a bun, mustard on the side, and a paper napkin the size of a stamp.',
      'The lamps are lit, the roofs have snow, and nobody here is in a hurry. Lovely.',
    ],
    repeat: [['Wolfram, the Christkind waved with the left hand tonight. The left is the good one.']],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.teal, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'long-hair'] },
    hobbies: ['sip', 'admire', 'watch', 'wish'],
    // a slow loop round the fountain inside the four corner lamps (fence collider r 2.25, loop legs 3.8 m from its middle)
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: 17.2, z: -64.4 },
        { x: 24.8, z: -64.4 },
        { x: 24.8, z: -55.6 },
        { x: 17.2, z: -55.6 },
      ],
    },
  },
  {
    id: 'nb-wolfram',
    name: 'Wolfram',
    lines: [
      'Dorothea, from the forecourt to the castle is nine hundred paces, most of them uphill.',
      'The imperial castle has watched this market since before there was a market to watch.',
      'A Zwetschgenmaennle in my pocket, a bun in my hand, and the whole lane to myself.',
    ],
    outfit: { coat: P.coatBlue, hat: P.tangerine, scarf: P.snow, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'stout', wear: ['beard', 'satchel'] },
    hobbies: ['admire', 'sip', 'watch', 'wish'],
    // lane C' between the forecourt and the castle path (z -73.5, lamp (26.8, -71.8) is 1.7 m away, grill 2.3 m south)
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: 24.0, z: -73.5 },
        { x: 30.0, z: -73.5 },
        { x: 34.0, z: -73.5 },
        { x: 30.0, z: -73.5 },
      ],
    },
  },
  {
    id: 'nb-anselm',
    name: 'Anselm',
    idle: 'sway',
    lines: [
      'Leni, one Zwetschgenmaennle for the shelf, and I will name him after my accountant.',
      'Prunes, a wire frame and a walnut head. Nobody has ever improved on it.',
      'The stallholder says there are three hundred and sixty of him in this lane alone.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['glasses'] },
    hobbies: ['admire', 'sip', 'watch'],
    // customer at the Zwetschgenmaennle stall on the north row (stall (15.7, -49.6), front +z)
    route: { kind: 'idle', x: 15.7, z: -47.6, rotY: Math.PI },
  },
  {
    id: 'nb-leni',
    name: 'Leni',
    idle: 'look',
    lines: [
      'Anselm, a Rostbratwurst roll and one Lebkuchenherz. It says Fuer Dich in white icing.',
      'The sausages are no longer than my finger, and that is exactly the point.',
      'I will eat the heart last. Hearts are for the walk home.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    hobbies: ['sip', 'admire', 'watch', 'wave'],
    // customer at the bratwurst stall on the south row (stall (22.5, -44), front -z); at dusk she moves up to the fountain
    route: { kind: 'idle', x: 22.5, z: -46.0, rotY: 0 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: 24.6, z: -56.2, rotY: -0.76 } }],
  },
  {
    id: 'nb-magnus',
    name: 'Magnus',
    idle: 'sway',
    lines: [
      'Anselm, the Feuerzangenbowle is lit by the stall next door. Watch the sugar loaf drip.',
      'Rum, orange and cloves. The sugar burns blue, and the whole lane smells of Christmas.',
      'Two mugs. One for my hands and one for the rest of me.',
    ],
    repeat: [['Wolfram, the Kaiserburg walls are lit again. Some nights the castle looks painted.']],
    outfit: { coat: P.woodDark, hat: P.sage, scarf: P.gold, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'stout', wear: ['moustache'] },
    hobbies: ['sip', 'admire', 'watch'],
    // customer at the east bratwurst stall (30, -62.5, front +x), 0.8 m from its colliders; late evening he wanders onto the forecourt
    route: { kind: 'idle', x: 32.0, z: -62.5, rotY: -Math.PI / 2 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: 25.0, z: -76.0, rotY: 0.3 } }],
  },
  {
    id: 'nb-burkhard',
    name: 'Burkhard',
    idle: 'look',
    lines: [
      'Mathilde, the Frauenkirche was an emperor\'s gift to the town. Charles IV, 1358.',
      'The Maenleinlaufen clock goes at noon. Seven electors walk round the emperor.',
      'Eight centuries of Nuremberg in one square. And the Christkindlesmarkt since 1628.',
    ],
    outfit: { coat: P.indigo, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['glasses', 'backpack'] },
    hobbies: ['admire', 'watch', 'sip'],
    // tourist guide on the west side of the forecourt, facing the group (church colliders 2.9 m off, Theo 2.9 m east)
    route: { kind: 'idle', x: 12.6, z: -75.4, rotY: 2.49 },
  },
  {
    id: 'nb-mathilde',
    name: 'Mathilde',
    lines: [
      'Burkhard, I have taken eleven photos of the gable and the angel keeps blinking.',
      'The balcony is where the Christkind speaks. I am told she is very tall in person.',
      'Wait, did that clock just move? No. Only the pigeon.',
    ],
    outfit: { coat: P.coatGreen, hat: P.goldLight, scarf: P.plum, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['satchel', 'long-hair'] },
    hobbies: ['admire', 'watch', 'wish', 'sip'],
    // second tourist on the forecourt, looking up at the facade (church corner collider 2.9 m away)
    route: { kind: 'idle', x: 13.9, z: -77.1, rotY: 2.2 },
  },
  {
    id: 'nb-dorothea',
    name: 'Dorothea',
    idle: 'look',
    lines: [
      'Burkhard, the castle sits on its rock like a hen on an egg. Look at the two towers.',
      'The round one is the Sinwell tower. Climb it and the whole city is one red roof.',
      'In the evening the walls turn the colour of gingerbread. I come for exactly that.',
    ],
    outfit: { coat: P.clay, hat: P.cream, scarf: P.teal, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['cane', 'bun-hair'] },
    hobbies: ['admire', 'watch', 'wish'],
    // castle path east of lane C', looking up at the Kaiserburg (castle colliders 5.2 m away, east houses 5.8 m)
    route: { kind: 'idle', x: 37.5, z: -75.5, rotY: -2.8 },
  },
  {
    id: 'nb-pepi',
    name: 'Pepi',
    lines: [
      'Leni says the Lebkuchen heart is for later, but later is a very long way away.',
      'I counted the stripes on the stall. Red, white, red, white, and one cheeky red twice.',
      'If I turn the golden ring three times, the Christkind might see. I will ask her.',
    ],
    repeat: [['Fritzi, I found a prune man with no walnut. He is shy. I gave him a hat.']],
    outfit: { coat: P.coatMustard, hat: P.red, scarf: P.cream, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['wish', 'watch', 'wave', 'admire'],
    // lane B' west of the Hauptmarkt (3.6 m wide, east of the kerb at x 5.3)
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: 7.8, z: -59.3 },
        { x: 12.2, z: -58.6 },
        { x: 12.2, z: -61.4 },
        { x: 7.8, z: -60.7 },
      ],
    },
  },
  // ---------------- south-west: Prague ----------------
  {
    id: 'zdenka',
    name: 'Zdenka',
    lines: [
      'Vesele Vanoce, Honza. Now eat something before the clock does anything.',
      'The dough has to rest before it is wound.', 'Resting is the hardest part of the recipe for everyone.',
      'Sugar, walnuts and a little cinnamon.', 'My mother added the cream at the end, and I add the stories.',
      'A trdelnik is a chimney you can eat. It is warmer than the one on the Old Town Hall.',
    ],
    repeat: [['Honza, the clock is not going to strike any faster for staring at it.', 'Come and have a cake.']],
    outfit: { coat: P.cream, hat: P.tangerine, scarf: P.clay, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['apron', 'bun-hair'] },
    hobbies: ['sip', 'admire', 'watch', 'sit'],
    // up and down the open aisle between the two stall rows, north of the monument
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -31.0, z: 62.6 },
        { x: -21.5, z: 62.6 },
        { x: -12.5, z: 62.6 },
        { x: -21.5, z: 62.6 },
      ],
    },
  },
  {
    id: 'honza',
    name: 'Honza',
    idle: 'look',
    lines: [
      'Two minutes to the hour. The skeleton rings his bell.', 'The apostles file past, and a cockerel crows. I read it all in a book.',
      'The blue circle is the sky, the gold ring is the sun, and the little moon turns inside.', 'A clockmaker made it six hundred years ago.',
      'The tower keeps the time, and I am keeping the tower. The two of us are very punctual.',
    ],
    repeat: [['Eliska, they say the clockmaker was blinded so he could never build another.', 'I hope it is only a story.']],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.gold, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'glasses'] },
    // in the lane mouth, looking up at the Astronomical Clock on the tower (-16, 55.8)
    route: { kind: 'idle', x: -22.6, z: 60.4, rotY: 2.18 },
    hobbies: ['admire', 'watch', 'sip', 'wish'],
  },
  {
    id: 'bara',
    name: 'Bara',
    lines: [
      'The sheep let me pat their noses, and the goat only pretends to bite. Mostly pretends.',
      'I counted the apostles at the clock. There are twelve, and they do not wave back.',
      'Dedecek says the marionette can dance if you do not look at the strings. I always look.',
    ],
    repeat: [['Pan Milos, the little lamb ate the straw hat of a visitor. I did not tell on her.']],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['pet', 'wish', 'admire', 'sip', 'watch'],
    // round the crib and the pen, out to the tree and back
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -30.4, z: 62.6 },
        { x: -30.4, z: 72.4 },
        { x: -24.6, z: 72.4 },
        { x: -24.6, z: 62.6 },
      ],
    },
  },
  {
    id: 'milos',
    name: 'Milos',
    idle: 'sway',
    lines: [
      'Three sheep, one lamb and one goat who thinks she is a sheep.', 'They get fresh straw at five and an apple at six.',
      'The goat knows the gate latch better than I do.', 'I have stopped locking it, and she has stopped using it.',
      'A manger with live animals is the oldest kind of Christmas market.', 'We just brought a fence.',
    ],
    repeat: [['Bara, mind her horns when you pat the goat. They look soft, and they are not.']],
    outfit: { coat: P.coatGreen, hat: P.clayLight, scarf: P.cream, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['beard', 'cane'] },
    // outside the pen gate, facing the animals
    route: { kind: 'idle', x: -30.5, z: 72.0, rotY: -2.25 },
    hobbies: ['pet', 'watch', 'admire', 'sit'],
  },
  {
    id: 'eliska',
    name: 'Eliska',
    lines: [
      'Two towers like pointed pencils, and the church between them.', 'Prague is drawn in a very sharp hand.',
      'Klobasa first, mead second, and then I am allowed to look at the monument.', 'That is the order.',
      'The glass ornaments ring when you flick them.', 'I have flicked nine, and I have bought none of them.',
    ],
    repeat: [['Honza, do not tell me about the clock again.', 'I have heard the story three times and the hour has not changed.']],
    outfit: { coat: P.plum, hat: P.goldLight, scarf: P.snow, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'adult', wear: ['satchel', 'long-hair'] },
    hobbies: ['admire', 'sip', 'wish', 'watch', 'sit'],
    // from the lane through the square, down the east side and back along the south lane
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -21.0, z: 50.0 },
        { x: -21.0, z: 61.0 },
        { x: -9.0, z: 63.0 },
        { x: -7.6, z: 66.0 },
        { x: -7.6, z: 81.0 },
        { x: -12.0, z: 81.0 },
        { x: -23.6, z: 81.0 },
        // back up between the south stalls and the west side of the monument, into the lane
        { x: -24.2, z: 69.0 },
        { x: -24.0, z: 64.5 },
        { x: -21.6, z: 61.0 },
      ],
    },
  },
  // Prague fill: the monument, the clock, the stall rows, the crib and the burgher houses. Stall customers stand between two stalls,
  // off the browse spot in front of each counter; `rotY` points at what they are looking at.
  {
    id: 'pg-radek',
    name: 'Radek',
    idle: 'look',
    lines: [
      'Tereza, the monument was unveiled in 1915, five hundred years after Jan Hus died.',
      'The Tyn towers are called Adam and Eve. Adam is the wider one. Count the windows.',
      'A guide needs three things: a loud voice, warm boots and somebody who is still listening.',
    ],
    outfit: { coat: P.indigo, hat: P.clayLight, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['glasses', 'satchel'] },
    hobbies: ['admire', 'watch', 'sip'],
    // tourist guide south-east of the Jan Hus monument, looking up at it (the browse spot is 2.5 m west)
    route: { kind: 'idle', x: -19.0, z: 70.6, rotY: -2.45 },
  },
  {
    id: 'pg-tereza',
    name: 'Tereza',
    lines: [
      'Radek, slower please. I am still drawing the third figure from the left.',
      'Green bronze, white snow and one very proud pigeon on top. That is my whole sketch.',
      'I came to Prague for a weekend. That was two weekends ago.',
    ],
    repeat: [['Radek, the snow on the bronze coat looks like a second, warmer coat.']],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'backpack'] },
    hobbies: ['admire', 'sip', 'watch', 'wish'],
    // beside the guide, facing the monument
    route: { kind: 'idle', x: -17.6, z: 71.6, rotY: -2.37 },
  },
  {
    id: 'pg-dusan',
    name: 'Dusan',
    idle: 'look',
    lines: [
      'Vlasta, the Orloj has been ticking since 1410, and I have been late since 1961.',
      'I set my watch by the skeleton. He has never once taken a holiday.',
      'My grandfather oiled the apostles. He said the third one always squeaked.',
    ],
    repeat: [['Honza, stand here instead. The cockerel looks better from this side.']],
    outfit: { coat: P.coatGreen, hat: P.beige, scarf: P.clay, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'moustache'] },
    hobbies: ['admire', 'watch', 'sit', 'sip'],
    // mouth of the north aisle, looking over the stall roofs at the Astronomical Clock
    route: { kind: 'idle', x: -19.4, z: 61.4, rotY: 2.6 },
  },
  {
    id: 'pg-marta',
    name: 'Marta',
    idle: 'sway',
    lines: [
      'Jana, this bauble was blown in Bohemia. Hold it to the lamp and the snow turns gold.',
      'One glass star for each grandchild. I am going to need a bigger satchel.',
      'Wrap it twice, my mother said, and then carry it as if it were asleep.',
    ],
    outfit: { coat: P.plum, hat: P.goldLight, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['bun-hair', 'satchel'] },
    hobbies: ['admire', 'wish', 'sip'],
    // glass customer on the north row, between the glass stall and its east neighbour
    route: { kind: 'idle', x: -11.9, z: 61.1, rotY: -2.41 },
  },
  {
    id: 'pg-lukas',
    name: 'Lukas',
    idle: 'sway',
    lines: [
      'Filip, hold my trdelnik. No, hold it. That was not an invitation to bite.',
      'The sugar crackles when it is hot. I give it a minute, and then I give up waiting.',
      'Cinnamon on the scarf again. This Christmas I am mostly pastry.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.dustyGreen, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'stout', wear: ['beard'] },
    hobbies: ['sip', 'admire', 'watch', 'warm'],
    // trdelnik customer on the south row, between the trdelnik and the glass stall
    route: { kind: 'idle', x: -27.9, z: 73.9, rotY: -0.68 },
  },
  {
    id: 'pg-vlasta',
    name: 'Vlasta',
    lines: [
      'No supper until the first star, Dusan, or you will not see the golden pig.',
      'Dusan, medovina is only honey that went out for the evening and came home cheerful.',
      'One cup for the cold, and one because the cup is so pretty.',
      'I danced on this square when I was twenty. The cobbles have not forgiven my shoes.',
    ],
    outfit: { coat: P.clay, hat: P.snow, scarf: P.sage, skin: P.skin, hair: P.snow, hatStyle: 'bobble', build: 'elder', wear: ['glasses', 'bun-hair'] },
    hobbies: ['sip', 'sit', 'admire', 'watch'],
    // mead customer on the south row; in the late evening she stands on the east side of the tree
    route: { kind: 'idle', x: -15.4, z: 73.9, rotY: -0.65 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: -9.0, z: 68.8, rotY: -1.83 } }],
  },
  {
    id: 'pg-matej',
    name: 'Matej',
    lines: [
      'Lukas, every house here is a different colour, so nobody goes home to the wrong one.',
      'Pink, cream, sage. It is like walking past a tray of iced biscuits.',
      'The lane behind the stalls is the quiet one. I can hear the snow land here.',
    ],
    outfit: { coat: P.coatBlue, hat: P.tangerine, scarf: P.cream, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'adult', wear: ['satchel'] },
    hobbies: ['sip', 'admire', 'watch', 'warm'],
    // a slow loop in the south lane, between the backs of the stalls and the burgher houses
    route: {
      kind: 'wander',
      speed: 1.05,
      points: [
        { x: -31.0, z: 79.4 },
        { x: -20.0, z: 79.4 },
        { x: -20.0, z: 82.6 },
        { x: -31.0, z: 82.6 },
      ],
    },
  },
  {
    id: 'pg-jana',
    name: 'Jana',
    idle: 'look',
    lines: [
      'The carp is still in the bathtub, Marta. The children have named him.',
      'Marta, both spires in one picture, and only half of my thumb.',
      'The church looks as if it was sharpened tonight, ready to write on the sky.',
      'If I crouch, the lamps line up with the towers. If I crouch longer, I stay there.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.goldLight, scarf: P.plum, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'backpack'] },
    hobbies: ['admire', 'watch', 'sip', 'wish'],
    // north-west of the monument, photographing the twin spires of the Tyn church
    route: { kind: 'idle', x: -23.4, z: 64.2, rotY: -2.7 },
  },
  {
    id: 'pg-vojta',
    name: 'Vojta',
    lines: [
      'Bara said the goat ate a hat. I am keeping mine on with both hands.',
      'Round the tree ten times and the lights go blurry. That is how the magic starts.',
      'I am not cold. My nose is only pretending to be a carrot.',
    ],
    repeat: [['Bara, race to the pen and back. The lamb is the judge.']],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.teal, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: [] },
    hobbies: ['wish', 'pet', 'watch', 'wave', 'play'],
    // laps round the Old Town Square tree (collider r 1.9)
    route: {
      kind: 'wander',
      speed: 1.25,
      points: [
        { x: -17.0, z: 64.4 },
        { x: -10.2, z: 64.4 },
        { x: -10.2, z: 71.0 },
        { x: -16.4, z: 70.8 },
      ],
    },
  },
  {
    id: 'pg-alzbeta',
    name: 'Alzbeta',
    idle: 'sway',
    lines: [
      'Milos, the shepherd in the crib has had the same chipped nose for forty years.',
      'My father carved a donkey for a crib like this. It looked more like a dog. We kept it.',
      'I whisper good evening to the figures. It would be rude to walk past.',
    ],
    outfit: { coat: P.beige, hat: P.plum, scarf: P.clay, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'elder', wear: ['bun-hair', 'cane'] },
    hobbies: ['wish', 'pet', 'admire', 'sit'],
    // beside the nativity crib, between it and the animal pen
    route: { kind: 'idle', x: -31.2, z: 65.6, rotY: -2.43 },
  },
  {
    id: 'pg-filip',
    name: 'Filip',
    idle: 'look',
    lines: [
      'Lukas, the trick with a snowy roof is to paint everything except the roof.',
      'My water jar froze, so tonight the sky is mostly ice. I think it is an improvement.',
      'Six houses, six lit windows, and one cat who will not hold a pose.',
    ],
    outfit: { coat: P.sage, hat: P.clayDeep, scarf: P.goldLight, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['glasses', 'moustache', 'satchel'] },
    hobbies: ['admire', 'sip', 'warm', 'watch'],
    // painter in the south lane, facing the burgher houses (lamp (-10.5, 84.4) is 4.7 m away)
    route: { kind: 'idle', x: -14.9, z: 82.8, rotY: 0.0 },
  },
  // ---------------- south-east: Vienna ----------------
  {
    id: 'vn-anton',
    name: 'Maestro Anton',
    lines: [
      'Five boys, one breath.', 'If one of them yawns, all five yawn, and then we are a very sleepy choir.',
      'The little one in front sings a half-note flat when he is happy.', 'So I try to make him miserable for a bar or two.',
      'Sailor suits were the emperor\'s idea, I am told. The hats were mine, to hide the cowlicks.',
    ],
    repeat: [['Liesl, you may skate past the stage as often as you like. Just do not wave at the tenors.']],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['glasses', 'moustache'] },
    // in front of the choir stage, facing it (-x), clear of the platform colliders
    route: { kind: 'idle', x: 13.7, z: 67.2, rotY: -Math.PI / 2 },
  },
  {
    id: 'vn-liesl',
    name: 'Liesl',
    lines: [
      'Three laps of the trail and I still find a new corner.', 'The ice winds round the tree like a ribbon round a parcel.',
      'The trick is to lean into the bend and let the bend do the work.', 'Also, to ignore the people who clap.',
      'They flood it every evening at six.', 'By seven it is mine, and the choir is just my soundtrack.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    // a long lap of the Rathauspark ice trail (every fourth point of its centre line)
    route: { kind: 'wander', speed: 1.3, points: LAYOUT.vienna.trail.points.filter((_, i) => i % 4 === 0) },
  },
  {
    id: 'vn-resi',
    name: 'Frau Resi',
    lines: [
      'Frohe Weihnachten, Hiro. Stand up straight, it is Christmas.',
      'Punch first, then the chestnuts.', 'Then a sit-down by the trail so I can disapprove of the skaters properly.',
      'In my day the Rathaus was lit by candles.', 'Now it is lit by everything, and I like it better.',
      'My late husband proposed under that tower.', 'He dropped the ring. We still found it by spring.',
    ],
    repeat: [['Hiro, young man, if you are lost, the big wheel is always south-east.', 'It is the only thing in Vienna that never moves house.']],
    outfit: { coat: P.plum, hat: P.beige, scarf: P.goldLight, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'glasses', 'bun-hair'] },
    hobbies: ['sip', 'admire', 'sit', 'watch'],
    // up and down the north aisle in front of the huts
    route: {
      kind: 'wander',
      speed: 0.95,
      points: [
        { x: 9.6, z: 61.8 },
        { x: 21.5, z: 61.8 },
        { x: 33.4, z: 61.8 },
        { x: 21.5, z: 61.8 },
      ],
    },
  },
  {
    id: 'vn-hiro',
    name: 'Hiro',
    idle: 'look',
    lines: [
      'I came for the wheel and stayed for the sausage with cheese inside.', 'Whoever thought of that deserves a statue.',
      'The Rathaus looks like a cathedral wearing a town-hall hat.', 'I took eleven photos and they are all the same.',
      'Every bauble here has a little silver inside.', 'Mine is a star, and it is the only souvenir I need.',
    ],
    outfit: { coat: P.coatMustard, hat: P.snow, scarf: P.red, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'satchel'] },
    hobbies: ['admire', 'watch', 'wish', 'sip'],
    // along the south aisle behind the trail, out toward the Riesenrad and back
    route: {
      kind: 'wander',
      speed: 1.05,
      points: [
        { x: 14.0, z: 80.3 },
        { x: 24.0, z: 80.3 },
        { x: 33.4, z: 80.3 },
        { x: 24.0, z: 80.3 },
      ],
    },
  },
  {
    id: 'vn-poldi',
    name: 'Poldi',
    lines: [
      'The horse with the red saddle goes the fastest.', 'Do not tell the others, they believe in the green one.',
      'I want to skate on the big loop.', 'But Mama says I have to go round the tree on my feet first.',
      'When the choir holds the last note the whole Rathaus holds its breath.', 'I counted. Nine seconds.',
    ],
    repeat: [['Frau Resi, may I have one chestnut? Just the one with the little cross.']],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['watch', 'admire', 'play', 'sip', 'wish'],
    // round the carousel and out to the edge of the trail
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: 13.4, z: 71.6 },
        { x: 18.8, z: 71.6 },
        { x: 18.8, z: 79.4 },
        { x: 13.4, z: 80.4 },
        { x: 9.6, z: 77.2 },
        { x: 9.6, z: 74.0 },
      ],
    },
  },
  // Vienna fill: the Rathaus view, the hut row, the choir, the Krippe and the wheel. Customers stand between two huts, off the browse
  // spot in front of each counter, and everyone keeps off the ice trail (its outer edge reaches x 16.5..34.5, z 63..79).
  {
    id: 'vn-ludwig',
    name: 'Ludwig',
    idle: 'look',
    lines: [
      'Marlene, the Rathausmann up there is taller than two of us, and he has never come down.',
      'The tower stops at ninety-eight metres, so the church could keep the record. Very polite.',
      'Neo-Gothic means it was built in 1883 and dressed for 1383.',
    ],
    outfit: { coat: P.coatBlue, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['glasses', 'satchel', 'moustache'] },
    hobbies: ['admire', 'watch', 'sip'],
    // tourist guide at the mouth of the Vienna lane, looking up at the Rathaus tower
    route: { kind: 'idle', x: 23.8, z: 61.1, rotY: 2.38 },
  },
  {
    id: 'vn-marlene',
    name: 'Marlene',
    lines: [
      'Ludwig, I lost count of the windows at sixty. Then somebody lit three more.',
      'My neck is stiff and I regret nothing. Look at that tower.',
      'It is a town hall, and it is prettier than my wedding cake was.',
    ],
    repeat: [['Ludwig, one more fact and then one Punsch. That was the agreement.']],
    outfit: { coat: P.tangerine, hat: P.cream, scarf: P.plum, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'backpack'] },
    hobbies: ['admire', 'sip', 'watch', 'wish'],
    // beside the guide in the lane mouth, facing the Rathaus
    route: { kind: 'idle', x: 22.0, z: 60.4, rotY: 2.24 },
  },
  {
    id: 'vn-franzi',
    name: 'Franzi',
    idle: 'sway',
    lines: [
      'Ernst, orange Punsch tonight. The berry one stained my glove for a year.',
      'The mug has the Rathaus painted on it. I own eleven of these. I need this one too.',
      'First it warms the fingers, then the nose, and then the conversation.',
    ],
    outfit: { coat: P.coatRed, hat: P.beige, scarf: P.goldLight, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['bun-hair', 'satchel'] },
    hobbies: ['sip', 'warm', 'admire', 'wave'],
    // Punsch customer on the north row, between the Punsch and the sausage hut
    route: { kind: 'idle', x: 11.9, z: 60.9, rotY: -2.36 },
  },
  {
    id: 'vn-ernst',
    name: 'Ernst',
    idle: 'sway',
    lines: [
      'Franzi, a paper cone of Maroni is the best pocket heater ever invented.',
      'The trick is to peel them while they still bite back.',
      'Seven in a cone. I always count, and it is always six by the time I sit down.',
    ],
    outfit: { coat: P.woodDark, hat: P.clayLight, scarf: P.dustyGreen, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'stout', wear: ['beard'] },
    hobbies: ['warm', 'sip', 'sit', 'watch'],
    // Maroni customer on the north row, between the sausage and the Maroni hut
    route: { kind: 'idle', x: 15.3, z: 60.9, rotY: 2.36 },
  },
  {
    id: 'vn-valerie',
    name: 'Valerie',
    lines: [
      'Gregor, listen. Good glass rings like a very small church.',
      'A glass bird for the top branch. The cat has already been told.',
      'I came for one ornament. The other four came for me.',
    ],
    outfit: { coat: P.sage, hat: P.snow, scarf: P.clay, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'glasses'] },
    hobbies: ['admire', 'wish', 'sip', 'watch'],
    // glass customer on the north row; in the late evening she joins the choir audience
    route: { kind: 'idle', x: 27.9, z: 60.9, rotY: 2.36 },
    schedule: [{ phase: 2, route: { kind: 'idle', x: 15.6, z: 63.6, rotY: -0.93 } }],
  },
  {
    id: 'vn-gregor',
    name: 'Gregor',
    idle: 'look',
    lines: [
      'Valerie, fifteen cabins, and every one of them has a better view than my flat.',
      'The Riesenrad has been turning since 1897. It is in no hurry, and neither am I.',
      'I proposed at the top, once. She said to ask again at the bottom, just to be sure.',
    ],
    repeat: [['Hiro, wait for the red cabin. It always stops a moment longer.']],
    outfit: { coat: P.coatGreen, hat: P.tangerine, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['moustache', 'backpack'] },
    hobbies: ['admire', 'watch', 'sip', 'warm'],
    // south-east walk between the trail lamp (33.6, 75.2) and the Riesenrad, watching it turn
    route: { kind: 'idle', x: 33.6, z: 78.4, rotY: 0.61 },
  },
  {
    id: 'vn-cilli',
    name: 'Cilli',
    lines: [
      'Xaver, that is my nephew, second from the left. The one looking at the sausages.',
      'They have practised since September. The whole staircase knows the descant.',
      'I promised not to wave. I am only stretching one hand, quite high up.',
    ],
    repeat: [['Maestro Anton has a new baton. The old one flew into the Punsch.']],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'bobble', build: 'adult', wear: ['satchel'] },
    hobbies: ['watch', 'wave', 'admire', 'sip'],
    // choir audience, north of the two watch spots
    route: { kind: 'idle', x: 15.4, z: 65.0, rotY: -1.12 },
  },
  {
    id: 'vn-xaver',
    name: 'Xaver',
    idle: 'sway',
    lines: [
      'Cilli, hush now, this is the verse where the little one goes flat.',
      'I sang on a stage like that in short trousers. The knees remember the cold.',
      'A waltz has three beats and a carol has one long breath. I like both.',
    ],
    outfit: { coat: P.indigo, hat: P.beige, scarf: P.sageMist, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['cane', 'glasses'] },
    hobbies: ['watch', 'sit', 'sip', 'admire'],
    // choir audience, south of the two watch spots
    route: { kind: 'idle', x: 15.3, z: 69.8, rotY: -2.09 },
  },
  {
    id: 'vn-theres',
    name: 'Theres',
    idle: 'look',
    lines: [
      'We lit our candle from the Peace Light. It came all the way from Bethlehem.',
      'Mimi, the smallest shepherd moved over one step. Somebody has been playing.',
      'Each year I add one figure to my own Krippe. This year it is a very round sheep.',
      'The straw is real, the star is tin, and the quiet round it is the best part.',
    ],
    outfit: { coat: P.clay, hat: P.snow, scarf: P.teal, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['bun-hair', 'glasses'] },
    hobbies: ['wish', 'admire', 'sit', 'sip'],
    // south of the Krippe, looking at it (clear of the south row huts, front edge z 81.3)
    route: { kind: 'idle', x: 8.8, z: 78.9, rotY: -2.85 },
  },
  {
    id: 'vn-mimi',
    name: 'Mimi',
    lines: [
      'The Christkind rings a little bell, and only then may we see the tree.',
      'Poldi says the red saddle is fastest. I think the horse decides, not the saddle.',
      'I can hum the whole choir song, except the middle and the end.',
      'Grandma Theres has a gingerbread heart in her bag. I can smell it from here.',
    ],
    repeat: [['Poldi, let us count the cabins on the big wheel. Take the ones going up.']],
    outfit: { coat: P.pink, hat: P.cream, scarf: P.coatBlue, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['play', 'watch', 'wave', 'wish', 'admire'],
    // the open cobbles between the choir stage and the Krippe
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: 8.2, z: 71.3 },
        { x: 12.0, z: 71.0 },
        { x: 12.0, z: 72.4 },
        { x: 8.2, z: 72.7 },
      ],
    },
  },
  {
    id: 'vn-ferdinand',
    name: 'Ferdinand',
    lines: [
      'Franzi, once along the boulevard and back, and then the Kaesekrainer is medicine.',
      'The lane is the best way in. The tower grows a little with every step.',
      'My dog chose this route. The dog is at home, and I am still obeying.',
    ],
    outfit: { coat: P.iron, hat: P.clay, scarf: P.snow, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'stout', wear: ['moustache', 'satchel'] },
    hobbies: ['sip', 'warm', 'watch', 'admire'],
    // an evening walk along the boulevard and down the Vienna lane (hedge open at x 19..24)
    route: {
      kind: 'wander',
      speed: 1.05,
      points: [
        { x: 10.0, z: 45.2 },
        { x: 21.5, z: 45.2 },
        { x: 21.5, z: 57.0 },
        { x: 21.5, z: 45.2 },
        { x: 30.0, z: 45.2 },
      ],
    },
  },
  // ---------------- inside the four landmarks: a keeper near the front and a visitor, both stay in their room ----------------
  // Strasbourg Cathedral (centre -27.5, -81.5, footprint 11.6 x 9; nave local x +-4.2, z +-3.6)
  {
    id: 'sb-verger',
    name: 'Fabrice',
    lines: [
      'Clemence, the candle rack needs trimming before the evening service.',
      'Every wick I trim, another pilgrim lights a new one. We are even.',
      'The rose window looks best at this hour, when the lamps behind it wake up.',
    ],
    outfit: { coat: P.coatBlue, hat: P.cream, scarf: P.cream, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['glasses'] },
    // in the central aisle in front of the dais, local (-0.55, -0.8)
    route: { kind: 'idle', x: -28.05, z: -82.3, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'sb-pilgrim',
    name: 'Clemence',
    lines: [
      'Fabrice, I came in out of the snow and forgot to leave. It is that kind of nave.',
      'A candle for my mother and one for the stork. She would approve of the stork.',
      'The stone is the colour of the inside of a seashell. I keep checking.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'satchel'] },
    // west aisle between the columns, local (-2.2, -1.1)
    route: { kind: 'idle', x: -29.7, z: -82.6, rotY: Math.PI / 4 },
  },
  // Nuremberg Frauenkirche (centre 21, -82.2, footprint 10.2 x 7.6; nave local x +-4.4, z +-3.4)
  {
    id: 'nb-sacristan',
    name: 'Albrecht',
    lines: [
      'Ottilie, the clock in the sacristy runs a minute slow. I like it that way.',
      'Seven electors, one emperor and a pendulum that never takes a holiday.',
      'The cold gets into the brass first. I rub the candlesticks with my sleeve.',
    ],
    outfit: { coat: P.woodDark, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['glasses', 'moustache'] },
    // central aisle below the chancel step, local (-0.5, -0.55)
    route: { kind: 'idle', x: 20.5, z: -82.75, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'nb-pilgrim',
    name: 'Ottilie',
    lines: [
      'Albrecht, I waited all Advent for this, and I am still not ready.',
      'Gothic arches always make me stand straighter. I did not decide that, my back did.',
      'I come in to get warm and stay to look at the windows. It works every time.',
    ],
    outfit: { coat: P.sage, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['bun-hair', 'glasses'] },
    // east aisle beyond the pews, local (3.75, -0.1)
    route: { kind: 'idle', x: 24.75, z: -82.3, rotY: Math.PI / 4 },
  },
  // Prague Old Town Hall (centre -13.5, 52.5, footprint 9 x 6; council hall local x +-4.5, z +-3.0)
  {
    id: 'pg-clerk',
    name: 'Prokop',
    lines: [
      'Blazena, the charter is behind glass tonight. Count the seals, but do not breathe on it.',
      'The Orloj is in the next room, and so is the oil can. I keep the keys to both.',
      'The council has met here for six hundred years. The chairs have never agreed.',
    ],
    outfit: { coat: P.iron, hat: P.cream, scarf: P.redDeep, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['glasses', 'moustache'] },
    // on the carpet beside the lectern, local (0.95, -0.85)
    route: { kind: 'idle', x: -12.55, z: 51.65, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'pg-visitor',
    name: 'Blazena',
    lines: [
      'Prokop, the lancet windows look as if they were drawn in one long breath.',
      'The clock ticks through the wall like a very patient cat.',
      'Someone left a cup of tea on the council bench. I will pretend I did not see.',
    ],
    outfit: { coat: P.coatMustard, hat: P.snow, scarf: P.plum, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'backpack'] },
    // on the carpet, east of the lectern, local (2.0, 0.2)
    route: { kind: 'idle', x: -11.5, z: 52.7, rotY: Math.PI / 4 },
  },
  // Vienna Rathaus (centre 32, 52.5, footprint 15 x 6; Festsaal local x -5.4..4.6, z +-3.1)
  {
    id: 'vn-clerk',
    name: 'Leopold',
    lines: [
      'Amalia, the Festsaal floor was polished at four and already it has footprints.',
      'The dais is for speeches. The bench beside it is for the people who write them.',
      'Every window here is arched, and every arch is somebody\'s idea of a good evening.',
    ],
    outfit: { coat: P.indigo, hat: P.cream, scarf: P.goldLight, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'adult', wear: ['glasses', 'moustache'] },
    // on the dais step beside the velvet bench, local (-3.7, -1.1)
    route: { kind: 'idle', x: 28.3, z: 51.4, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'vn-guest',
    name: 'Amalia',
    lines: [
      'Leopold, the candles along the carpet make the hall look like a birthday cake.',
      'I came for the Kaffeehaus and took a wrong turn into the Festsaal. A lovely wrong turn.',
      'A Melange and a slice of Sachertorte, then I will admire the ceiling properly.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.cream, skin: P.skinTan, hair: P.plum, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    // on the carpet east of the middle, local (2.2, -0.5)
    route: { kind: 'idle', x: 34.2, z: 52.0, rotY: Math.PI / 4 },
  },
  // ---- Riverside: the footbridge under Tower Bridge and the north promenade ----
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
  // ---------------- far south: the Christmas Grove (LAYOUT.grove; groveSpot = a place on a circle round the great tree, facing it) ----------------
  {
    id: 'gv-noelle',
    name: 'Noelle',
    lines: [
      'Merry Christmas, tree. I drew you a card, but you are too tall to read it.',
      'The engine has gone past eleven times. I wave every time, in case it is shy.',
      'Kasper, if you run the other way round we meet twice as often!',
      'I counted the candles as far as forty. Then one of them twinkled and I lost my place.',
    ],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.teal, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails', 'skirt'] },
    hobbies: ['watch', 'play', 'wave', 'post'],
    // laps of the strolling ring, chasing the toy train
    route: { kind: 'wander', speed: 1.3, points: [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => groveSpot(d, 8.8)) },
  },
  {
    id: 'gv-kasper',
    name: 'Kasper',
    lines: [
      'The guard\'s van has real windows. Somebody very small is having supper in there.',
      'Noelle, one of those presents rattles. I only looked at it, and it rattled.',
      'I can fit the whole tree in my eyes if I lean back far enough. Nearly there.',
    ],
    outfit: { coat: P.coatBlue, hat: P.tangerine, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'kid', wear: ['earmuffs'] },
    hobbies: ['watch', 'play', 'post', 'sip'],
    // the other way round the ring
    route: { kind: 'wander', speed: 1.2, points: [345, 315, 285, 255, 225, 195, 165, 135, 105, 75, 45, 15].map((d) => groveSpot(d, 8.5)) },
  },
  {
    id: 'gv-margit',
    name: 'Margit',
    idle: 'sway',
    lines: [
      'Merry Christmas, Aksel. Same spot, same tree, same you.',
      'Aksel, we stood just here when it was no taller than you are.',
      'The straw stars are the old ones. My mother tied the thread on every one of them.',
      'I do not need to do anything tonight. Looking is plenty.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.goldLight, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['bun-hair', 'glasses'] },
    hobbies: ['sit', 'admire', 'warm'],
    // in front of the tree with her husband
    route: { kind: 'idle', ...groveSpot(78, 10.1) },
  },
  {
    id: 'gv-aksel',
    name: 'Aksel',
    idle: 'look',
    lines: [
      'Margit, you say that every year. I was always taller than that tree.',
      'Twenty-four rows of branches. I counted from the bench, and my tea went cold.',
      'When the bulbs breathe like that, all the snow on the boughs turns gold.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.woodDark, scarf: P.clay, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'beard'] },
    hobbies: ['sit', 'admire', 'warm', 'sip'],
    route: { kind: 'idle', ...groveSpot(86, 10.1) },
  },
  {
    id: 'gv-amara',
    name: 'Amara & Lior',
    lines: [
      'Lior, look at the very top. It has more points than I can count.',
      'We said ten minutes. That was before we found the gingerbread.',
      'Stand still, there is a snowflake on your nose and it is a good one.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    companion: { x: groveSpot(12, 9.9).x, z: groveSpot(12, 9.9).z, outfit: { coat: P.teal, hat: P.clay, scarf: P.beige, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'tall', wear: ['beard'] } },
    // a couple on the east side, gazing up
    route: { kind: 'idle', ...groveSpot(20, 9.9) },
  },
  {
    id: 'gv-jun',
    name: 'Jun',
    idle: 'look',
    lines: [
      'The train is always a blur. I have eleven pictures of a very festive smudge.',
      'If I wait for the snow to thin, the star comes out sharp. If I wait longer, so do my toes.',
      'One picture for home, and one just for looking at on the bus.',
    ],
    outfit: { coat: P.indigo, hat: P.goldLight, scarf: P.cream, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['backpack', 'glasses'] },
    hobbies: ['admire', 'watch', 'sip', 'warm'],
    // photographer to the south-east, the classic view
    route: { kind: 'idle', ...groveSpot(48, 10.4) },
  },
  {
    id: 'gv-signe',
    name: 'Signe',
    idle: 'sway',
    lines: [
      'I draw the lights first and the tree second. The tree does not mind.',
      'Green, darker green, and then a red bauble to make all the green jealous.',
      'My pencil is down to a stub. That is how I know it was a good evening.',
    ],
    outfit: { coat: P.sage, hat: P.clayDeep, scarf: P.tangerine, skin: P.skin, hair: P.gold, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'satchel'] },
    hobbies: ['admire', 'warm', 'watch'],
    // sketching from the south-west
    route: { kind: 'idle', ...groveSpot(135, 10.4) },
  },
  {
    id: 'gv-bastian',
    name: 'Bastian',
    lines: [
      'Up you look, Mila. That one, by the bell, is the bauble your gran painted.',
      'I carried the tinsel box all the way from the arch. My arms still sparkle.',
      'No, we may not shake the presents. Yes, I also want to.',
    ],
    outfit: { coat: P.iron, hat: P.red, scarf: P.cream, skin: P.skin, hair: P.cocoa, hatStyle: 'beanie', build: 'stout', wear: ['moustache'] },
    hobbies: ['sip', 'warm', 'admire'],
    // a father with his daughter beside him
    route: { kind: 'idle', ...groveSpot(108, 10.0) },
  },
  {
    id: 'gv-mila',
    name: 'Mila',
    idle: 'sway',
    lines: [
      'Papa, the star has little stars on it. Can the little stars have stars?',
      'I told the tree a secret. It dropped some snow, so I think it is a yes.',
      'When I grow up I will drive that train.',
    ],
    outfit: { coat: P.pink, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    hobbies: ['watch', 'post', 'play'],
    route: { kind: 'idle', ...groveSpot(101, 9.9) },
  },
  {
    id: 'gv-cantor',
    name: 'Cosima',
    lines: [
      '♪ O Christmas tree, O Christmas tree, how lovely are thy branches ♪',
      'One carol for the tree, one for the train, and one for whoever has cold feet.',
      'Breathe with the bulbs. In as they brighten, out as they fade.',
      'Lovely. Again from the second verse, and Ivo, that was my note.',
    ],
    outfit: { coat: P.redDeep, hat: P.goldLight, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['bun-hair', 'long-coat'] },
    // carol singers in front of the podium, facing the tree
    route: { kind: 'idle', x: -15.2, z: 107, rotY: Math.PI / 2 },
  },
  {
    id: 'gv-tenor',
    name: 'Ivo & Petra',
    idle: 'sway',
    lines: [
      'Cosima, it was a very good note. I only borrowed it.',
      'We practised in the pine wood. The owl has notes of its own.',
      'Petra takes the high part, I take the part that sounds like a kettle.',
    ],
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: ['beard'] },
    companion: { x: -15.4, z: 105.3, outfit: { coat: P.coatRed, hat: P.snow, scarf: P.dustyGreen, skin: P.skin, hair: P.gold, hatStyle: 'bobble', build: 'adult', wear: ['long-hair', 'skirt'] } },
    route: { kind: 'idle', x: -15.4, z: 108.7, rotY: Math.PI / 2 },
  },
  {
    id: 'gv-keeper',
    name: 'Torvald',
    idle: 'look',
    lines: [
      'Six hundred bulbs, and I know the three that sulk in the damp.',
      'I sweep the ring, the snow falls, I sweep the ring. We understand each other.',
      'It came down from the hill on a sledge, and the whole street pushed.',
    ],
    outfit: { coat: P.woodDark, hat: P.pine, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'stout', wear: ['beard', 'apron'] },
    // looks after the tree; stands beside the way in from the arch
    route: { kind: 'idle', ...groveSpot(298, 9.9) },
  },
  {
    id: 'gv-yara',
    name: 'Yara',
    lines: [
      'Down from the arch, once round, a cup of something hot, once round again.',
      'The wood goes quiet behind the huts. Then a bough lets go of its snow. Flump.',
      'Every side of it is the front. I have checked twice.',
    ],
    outfit: { coat: P.clayLight, hat: P.teal, scarf: P.snow, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair', 'satchel'] },
    hobbies: ['sip', 'sit', 'admire', 'warm', 'watch'],
    // a slow stroll from the arch, outside the benches and back
    route: { kind: 'wander', speed: 1.0, points: [{ x: 0, z: 94.4 }, ...[290, 310, 330, 350, 10, 30, 50, 70, 90, 110, 130, 150, 170, 190, 210, 230, 250].map((d) => groveSpot(d, 12.95))] },
  },
  {
    id: 'gv-emil',
    name: 'Emil',
    lines: [
      'I wrote to him about the socks. I like to say thank you before I ask.',
      'Good evening, tree. Good evening, train. Good evening, small wet dog.',
      'My knees say the bench. My nose says gingerbread. The nose usually wins.',
    ],
    outfit: { coat: P.beige, hat: P.clay, scarf: P.sage, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['flat-cap', 'moustache', 'cane'] },
    hobbies: ['sit', 'post', 'sip', 'warm', 'watch'],
    // potters about the east side between the letterbox, the benches and the fire
    route: { kind: 'wander', speed: 0.75, points: [340, 0, 20, 40, 60, 80, 60, 40, 20, 0].map((d) => groveSpot(d, 12.95)) },
  },
  {
    id: 'gv-punch',
    name: 'Runa',
    lines: [
      'Hot punch, orange peel, one clove. Two cloves is showing off.',
      'From this counter you see the star over everybody\'s hats. Best hut in the wood.',
      'Hold the mug with both hands. That is half of what it is for.',
    ],
    outfit: { coat: P.clay, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.gold, hatStyle: 'none', build: 'adult', wear: ['apron', 'bun-hair'] },
    serveDist: 1.55,
    // inside the punch hut
    route: { kind: 'idle', x: -13, z: 94.65, rotY: 0 },
  },
  {
    id: 'gv-ginger',
    name: 'Matteus',
    lines: [
      'Hearts, stars and one that was meant to be a reindeer. He is half price.',
      'The hearts on the tree are mine. Those are varnished, before anybody climbs up.',
      'Mind, they are straight from the tin. Wait one verse of the carol.',
    ],
    outfit: { coat: P.kraft, hat: P.snow, scarf: P.red, skin: P.skinTan, hair: P.cocoa, hatStyle: 'none', build: 'stout', wear: ['apron', 'moustache'] },
    serveDist: 1.55,
    // inside the gingerbread hut
    route: { kind: 'idle', x: 13, z: 94.65, rotY: 0 },
  },
  {
    id: 'tn-piret',
    name: 'Piret',
    lines: [
      'Marzipan was medicine once. One slice for a heavy heart, two for a cold walk home.',
      'I paint the hedgehogs last. They are nearly all brush.',
      'The jars inside are only for show now. The peppermint one is not. Peppermint is serious.',
    ],
    outfit: { coat: P.cream, hat: P.clay, scarf: P.dustyGreen, skin: P.skin, hair: P.gold, hatStyle: 'none', build: 'adult', wear: ['apron', 'bun-hair', 'glasses'] },
    serveDist: 1.65,
    // behind the pharmacy's marzipan table
    route: { kind: 'idle', x: -18.0, z: 115.1, rotY: Math.PI / 2 },
  },
  {
    id: 'tn-jaak',
    name: 'Jaak',
    idle: 'look',
    lines: [
      'It is a small tree, but it stands up very straight. We like that at home.',
      'Piret, my grandmother bought her cough drops from a door just like yours.',
      'The little gold man on the roof always knows where the wind is. He never says.',
    ],
    outfit: { coat: P.coatBlue, hat: P.woodDark, scarf: P.cream, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['flat-cap', 'beard', 'long-coat'] },
    hobbies: ['admire', 'watch', 'sip', 'warm'],
    // between the little tree and the fire bowl
    route: { kind: 'idle', x: -15.4, z: 113.2, rotY: -2.2 },
  },
]

/** Everyone: the hand-written people above, then a shopkeeper for every stall (staffData.ts). */
export const NPCS: readonly NpcDef[] = [...HAND_NPCS, ...STAFF]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}

/** Phase-aware overheard lines for an NPC: prepends any lines for the current evening phase before their timeless lines. */
export function linesForPhase(npc: NpcDef, phase: 0 | 1 | 2): string[] {
  const extra = npc.phaseLines?.[phase]
  return extra && extra.length > 0 ? [...extra, ...npc.lines] : [...npc.lines]
}
