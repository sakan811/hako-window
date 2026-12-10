import { P } from '../core/palette'
import type { Outfit } from './Character'
import type { ActivityKind } from '../interact/activities'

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
}

// Zones: the hallway runs down the middle (|x| < 5), the London winter market is west (x < -5),
// the Tokyo winter market is east (x > 5). Keep idle spots and waypoints off colliders
// (see core/layout.ts) and at least 1.2 m clear of any prop footprint.
export const NPCS: readonly NpcDef[] = [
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
    outfit: { coat: P.purple, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['bun-hair'] },
    route: { kind: 'idle', x: -2.4, z: 1.5, rotY: Math.PI / 4 },
    companion: {
      x: -2.4,
      z: 2.9,
      outfit: { coat: P.coatGreen, hat: P.roofBlue, scarf: P.red, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['moustache', 'flat-cap'] },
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
        { x: 0.2, z: -9.2 },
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
      'London to the west, Tokyo to the east, and this lane belongs to all of us.',
      'The sleigh in the glass hall is for looking, not for sale.',
      'I tell folk to follow their noses: cinnamon for London, grilled squid for Tokyo.',
    ],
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
    outfit: { coat: P.purple, hat: P.snow, scarf: P.coatRed, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['bun-hair'] },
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
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -10.5, z: 20.6, rotY: Math.PI / 4 },
  },
  {
    id: 'scarves',
    name: 'Mireille',
    lines: [
      'Knitted by hand. Every stitch hummed a carol.',
      'Merino from a little shop in Camden. Wrap it twice, I always say; the wind is sharp.',
      'That gentleman took the blue one. It matched his coat like it was waiting for him.',
    ],
    outfit: { coat: P.plum, hat: P.pink, scarf: P.teal, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'long-hair'] },
    route: { kind: 'idle', x: -32.4, z: 22.0, rotY: Math.PI / 4 },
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
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'beard'] },
    route: { kind: 'idle', x: -23.0, z: 22.8, rotY: Math.PI / 4 },
  },
  {
    id: 'pub-landlord',
    name: 'Reg',
    lines: [
      'The Holly & Hog: warm fire, warmer ale, and a very cold doorstep.',
      'Pie of the day is steak and ale. Pie of tomorrow is also steak and ale.',
      'Pulling pints on this corner since before Big Ben had its chimes.',
    ],
    outfit: { coat: P.roof, hat: P.redDeep, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'stout', wear: ['apron', 'moustache'] },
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
    outfit: { coat: P.redDeep, hat: P.cream, scarf: P.roofBlue, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -13.0, z: -5.1, rotY: 0 },
  },
  {
    id: 'waiting',
    name: 'Sofie',
    lines: [
      'My friends are late again. Typical.',
      'We said by the big wheel at seven. It is seven-ish.',
      'When the tall one in the green scarf turns up, I am going to be very cross.',
    ],
    outfit: { coat: P.coatBlue, hat: P.goldLight, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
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
    outfit: { coat: P.teal, hat: P.gold, scarf: P.pink, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['earmuffs'] },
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
      '♪ Hark the herald... oh, I have lost my place.',
      'Nobody sings the first verse. By the chorus half the lane joins in, clock and all.',
      'Coins go in the hat, but the sing-along has always been free.',
    ],
    outfit: { coat: P.roof, hat: P.redDeep, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['flat-cap', 'beard'] },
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
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: [] },
    hobbies: ['watch', 'sit', 'sip', 'warm', 'play'],
    route: {
      kind: 'wander',
      speed: 1.1,
      // inside the rink, kept 1.2 m in from the boards (rink x -30..-16, z 7..16)
      points: [
        { x: -26.0, z: 9.2 },
        { x: -19.0, z: 9.2 },
        { x: -19.0, z: 13.8 },
        { x: -26.0, z: 13.8 },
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
      // a smaller loop inside Kasper's, so the two glide past each other
      points: [
        { x: -21.0, z: 10.6 },
        { x: -27.0, z: 10.6 },
        { x: -27.0, z: 12.6 },
        { x: -21.0, z: 12.6 },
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
    outfit: { coat: P.coatRed, hat: P.pineLight, scarf: P.goldLight, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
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
    outfit: { coat: P.indigo, hat: P.iron, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['police-helmet'] },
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
    outfit: { coat: P.teal, hat: P.coatBlue, scarf: P.plum, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['beard'] },
    route: { kind: 'idle', x: -21.6, z: -8.6, rotY: Math.PI / 4 },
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
    outfit: { coat: P.coatBlue, hat: P.pink, scarf: P.teal, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['satchel', 'long-hair'] },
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
    outfit: { coat: P.coatGreen, hat: P.iron, scarf: P.red, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // by the hearth, local (2.0, -1.4)
    route: { kind: 'idle', x: -28.4, z: -6.2, rotY: Math.PI / 4 },
    idle: 'look',
  },

  // ---------------- east: the konbini (interior, centre 33, 31.5, unrotated: world = centre + local) ----------------
  {
    id: 'konbini-shopper',
    name: 'Mio',
    lines: [
      'I came in for one onigiri. Now I am holding four things and a hot can of corn soup.',
      'Konbini at midnight in winter is the best place in the city. Warm light, no questions.',
      'Do not tell the clerk, but I read the whole magazine rack.',
    ],
    outfit: { coat: P.coatMustard, hat: P.pink, scarf: P.indigo, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['backpack', 'long-hair'] },
    // beside the magazine rack, local (2.2, 1.4)
    route: { kind: 'idle', x: 35.2, z: 32.9, rotY: Math.PI / 4 },
    idle: 'look',
  },

  // ---------------- east: Tokyo winter market ----------------
  {
    id: 'miko',
    name: 'Sakura',
    lines: [
      'Our little Asakusa shrine. Grandmother says bow once at the gate and winter is kind.',
      'The paper strips on the rope are shide. They keep the snow spirits happy.',
      'I ask everyone for small wishes at the offering box. The box is small too.',
    ],
    outfit: { coat: P.snow, hat: P.vermilion, scarf: P.vermilion, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 33.6, z: -4.6, rotY: 0 },
  },
  {
    id: 'sando-kid',
    name: 'Yuki',
    lines: [
      'I ran all the way up Nakamise. Do not tell the stone lanterns.',
      'Mama says the first person to see the snow on the torii gets good luck.',
      'Shh, Mama. When it is quiet, the pines creak under their ropes.',
    ],
    outfit: { coat: P.vermilion, hat: P.cream, scarf: P.indigo, skin: P.skin, hair: P.iron, hatStyle: 'bobble', build: 'kid', wear: ['backpack'] },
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
    outfit: { coat: P.indigo, hat: P.cream, scarf: P.red, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'stout', wear: ['hachimaki', 'apron'] },
    route: { kind: 'idle', x: 16.0, z: -6.0, rotY: Math.PI / 4 },
  },
  {
    id: 'yakitori',
    name: 'Kenji',
    lines: [
      'Yakitori, brushed with tare. My grandfather kept this sauce going for fifty winters.',
      'Salt for the first skewer, sauce for the rest. That is how Grandfather did it.',
      'The smoke gets in my coat every night. Best perfume there is.',
    ],
    outfit: { coat: P.roof, hat: P.vermilion, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['happi', 'apron'] },
    route: { kind: 'idle', x: 18.5, z: -6.0, rotY: Math.PI / 4 },
  },
  {
    id: 'oden',
    name: 'Haruko',
    lines: [
      'Oden simmered since noon. The daikon drinks the broth like a sponge.',
      'Always three: egg, konnyaku, and whatever the pot is proudest of tonight.',
      'On a cold night like this, a warm bowl is a hug in both hands.',
    ],
    outfit: { coat: P.plum, hat: P.snow, scarf: P.indigo, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: 25.5, z: -6.0, rotY: Math.PI / 4 },
  },
  {
    id: 'cocoa',
    name: 'Bram',
    lines: [
      'Hot amazake or cocoa, extra thick. The marshmallows are a state secret.',
      'Amazake is sweet rice, warm as a blanket. Cocoa is my cousin from the other side.',
      'Vending machine cocoa is fine in a pinch. Mine is better, and the snow agrees.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cocoa, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'stout', wear: ['apron', 'beard'] },
    route: { kind: 'idle', x: 14.5, z: 5.6, rotY: Math.PI / 4 },
  },
  {
    id: 'cocoa-guest',
    name: 'Aoi',
    lines: [
      'I came for one cup of amazake. This is my third. Do not tell Bram.',
      'From this barrel table I can watch the steam drift toward the koi pond.',
      'A stroll down Nakamise lane always feels warmer with a sweet rice cup in hand.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.plum, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 18.8, z: 1.5, rotY: Math.PI / 4 },
  },
  {
    id: 'star-operator',
    name: 'Ren',
    lines: [
      'Star Flyer! Four swings up, a long wobble down, and Tokyo Tower across the river.',
      'I tell every rider: both hands on the bar. Shouting is allowed, and expected.',
      'That last rider went a bit green. Walk it off, I told him. I have had to.',
    ],
    outfit: { coat: P.coatMustard, hat: P.redDeep, scarf: P.teal, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: ['earmuffs'] },
    route: { kind: 'idle', x: 30.0, z: 6.0, rotY: 0.85 },
  },
  {
    id: 'tunnel-couple',
    name: 'Mei & Daichi',
    lines: [
      'We walk the illumination every winter. The arches light up one by one.',
      'Shh, Daichi. The lights hum when the wind is quiet.',
      'Our first date was in Shibuya. Our second was here, and it was better.',
    ],
    outfit: { coat: P.coatGreen, hat: P.cream, scarf: P.plum, skin: P.skin, hair: P.plum, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: { kind: 'idle', x: 21.0, z: 14.2, rotY: Math.PI / 4 },
    companion: {
      x: 22.2,
      z: 14.4,
      outfit: { coat: P.indigo, hat: P.snow, scarf: P.gold, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['satchel'] },
    },
  },
  {
    id: 'konbini-clerk',
    name: 'Sota',
    lines: [
      'Onigiri restocked, hot tea in the warmer, and the fried chicken is fresh.',
      'Night shelves full of mochi and cocoa. The late-shift crowd clears them by two.',
      'Mio always eats hers by the window. The steamed buns are warm either way.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['apron'] },
    // on open floor across from the counter, well clear of the oden spot so there is clear floor all round him
    route: { kind: 'idle', x: 34.2, z: 32.5, rotY: Math.PI / 4 },
  },
  {
    id: 'izakaya-master',
    name: 'Masaru',
    lines: [
      'One seat left at the counter, and the sake is warm. Good night for business.',
      'Tonight: edamame, karaage, and sake warm enough to fog the windows.',
      'The alley is prettiest once the lanterns are lit. My wife says so too.',
    ],
    outfit: { coat: P.woodDark, hat: P.cream, scarf: P.red, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'adult', wear: ['hachimaki', 'happi'] },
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
      'Festival next month, and I get to carry the small mikoshi. Very heavy, very proud.',
      'The paper lanterns sway like they are dancing with the snow.',
    ],
    outfit: { coat: P.carrot, hat: P.cream, scarf: P.indigo, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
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
        { x: 3.0, z: -8.5 },
        { x: -3.0, z: -8.6 },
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
    outfit: { coat: P.carrot, hat: P.snow, scarf: P.teal, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['long-hair'] },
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
    repeat: [['The bells in the hall want ringing twice, for luck. Ken never believes me.']],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.pine, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'bun-hair'] },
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
    repeat: [['The shrine is lovely this time of night. A wish there is cheap, and it might work.']],
    outfit: { coat: P.indigo, hat: P.cream, scarf: P.red, skin: P.skinTan, hair: P.iron, hatStyle: 'none', build: 'adult', wear: ['backpack'] },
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
]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}
