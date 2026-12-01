import { P } from '../core/palette'
import type { Outfit } from './Character'

export type Point = { x: number; z: number }

export type NpcRoute =
  | { kind: 'idle'; x: number; z: number; rotY: number }
  | { kind: 'wander'; points: readonly Point[]; speed: number }

export type NpcDef = {
  id: string
  name: string
  lines: readonly string[]
  outfit: Outfit
  route: NpcRoute
  /** Optional second figure standing beside an idle NPC (e.g. a couple). */
  companion?: { x: number; z: number; outfit: Outfit }
}

// Zones: the hallway runs down the middle (|x| < 5), the British market is west (x < -5),
// the Japanese market is east (x > 5). Keep idle spots and waypoints off colliders.
export const NPCS: readonly NpcDef[] = [
  // ---------------- hallway ----------------
  {
    id: 'couple',
    name: 'Ruth & Hal',
    lines: [
      'Look at that tree, Hal. Every bauble tells a story.',
      'We come every winter. This long walk of lights is our favourite part.',
      'Hold still, the snow keeps catching in your hair.',
    ],
    outfit: { coat: P.purple, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie' },
    route: { kind: 'idle', x: -1.4, z: 1.0, rotY: Math.PI / 4 },
    companion: {
      x: -0.3,
      z: 1.3,
      outfit: { coat: P.coatGreen, hat: P.roofBlue, scarf: P.red, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none' },
    },
  },
  {
    id: 'grandpa',
    name: 'Grandpa Olaf',
    lines: [
      'Shh, the pigeons have opinions about crumbs.',
      'Forty winters I have fed these fellows. Never missed one.',
      'Want to feed one? Go on, they will not bite. Much.',
    ],
    outfit: { coat: P.cobble, hat: P.snow, scarf: P.roofBlue, skin: P.skin, hair: P.snow, hatStyle: 'beanie' },
    route: {
      kind: 'wander',
      speed: 0.6,
      points: [
        { x: -3.6, z: -8.0 },
        { x: 1.8, z: -8.4 },
        { x: -0.8, z: -6.6 },
      ],
    },
  },
  {
    id: 'elf',
    name: 'Pip',
    lines: [
      'Welcome to the market! West is Britain, east is Japan, and this lane is all of us.',
      'The sleigh in the glass hall is for looking, not for sale.',
      'Need directions? Follow the smell of cinnamon, or of grilled squid.',
    ],
    outfit: { coat: P.pine, hat: P.pineLight, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: -1.6, z: 11.4, rotY: Math.PI / 4 },
  },
  {
    id: 'carol',
    name: 'Agnes',
    lines: [
      'La la la... Oh! Forgive me, I was warming up for the carols.',
      'The acoustics in this long walk are splendid. Even the pigeons listen.',
      'Join us at the bench later? We always need one more alto.',
    ],
    outfit: { coat: P.purple, hat: P.snow, scarf: P.coatRed, skin: P.skin, hair: P.snow, hatStyle: 'none' },
    route: { kind: 'idle', x: -3.0, z: 7.0, rotY: Math.PI / 4 },
  },

  // ---------------- west: British market ----------------
  {
    id: 'chestnut',
    name: 'Greta',
    lines: [
      'Hot chestnuts! Two for a smile, one for a warm pocket.',
      "Careful, they're roasting. Mind your mittens.",
      "My oven's older than Tower Bridge, and twice as stubborn.",
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: -17.8, z: 18.4, rotY: Math.PI / 4 },
  },
  {
    id: 'scarves',
    name: 'Mireille',
    lines: [
      'Knitted by hand. Every stitch hummed a carol.',
      "This one's merino. Wrap it twice, it is that cold tonight.",
      'Tell you what, the blue one suits your coat.',
    ],
    outfit: { coat: P.plum, hat: P.pink, scarf: P.teal, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie' },
    route: { kind: 'idle', x: -12.6, z: 18.5, rotY: Math.PI / 4 },
  },
  {
    id: 'market-kid',
    name: 'Wim',
    lines: [
      'I counted every flag on the bunting. Ninety-three, and one was upside down.',
      'That glass hall is my favourite. It looks like a train station for snowmen.',
      'Mum says I can have one candy cane. I am negotiating for two.',
    ],
    outfit: { coat: P.coatGreen, hat: P.gold, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble' },
    route: {
      kind: 'wander',
      speed: 1.2,
      // keeps to the north side of the aisle, clear of the lamps at z = 18
      points: [
        { x: -9.8, z: 17.15 },
        { x: -23.5, z: 17.15 },
      ],
    },
  },
  {
    id: 'chestnut-pavilion',
    name: 'Hugo',
    lines: [
      'Mulled cider by the pavilion, steaming and spiced. Try a cup before it cools.',
      'Careful, the mug is hot. Your fingers will not thank you twice.',
      'Greta up the road says I am too generous with the cinnamon. She is right.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: -12.6, z: 23.2, rotY: 0.3 },
  },
  {
    id: 'pub-landlord',
    name: 'Reg',
    lines: [
      'Welcome to the Holly & Hog. Warm fire, warmer ale, and a very cold doorstep.',
      'Pie of the day is steak and ale. Pie of tomorrow is also steak and ale.',
      'We have been pulling pints on this spot since before the bridge got its towers.',
    ],
    outfit: { coat: P.roof, hat: P.redDeep, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'none' },
    route: { kind: 'idle', x: -19.4, z: -5.9, rotY: Math.PI / 2 },
  },
  {
    id: 'bus-cafe',
    name: 'Doreen',
    lines: [
      'Number nine to nowhere, love. It only goes as far as the hot chocolate.',
      'Retired the old girl last winter. Now she keeps the whole market warm.',
      'Mind the step up. And mind the marshmallows, they bounce.',
    ],
    outfit: { coat: P.redDeep, hat: P.cream, scarf: P.roofBlue, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie' },
    route: { kind: 'idle', x: -14.5, z: -6.0, rotY: 0 },
  },
  {
    id: 'waiting',
    name: 'Sofie',
    lines: [
      'My friends are late again. Typical.',
      'We said by the big wheel at seven. It is seven-ish.',
      'If you see a tall one in a green scarf, tell them I am cross.',
    ],
    outfit: { coat: P.coatBlue, hat: P.goldLight, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble' },
    route: { kind: 'idle', x: -8.7, z: -4.3, rotY: -1.04 },
  },
  {
    id: 'kid',
    name: 'Pim',
    lines: [
      'Is the carousel open yet? The horses are waiting!',
      'I am saving my coins for one ride on the golden horse.',
      'Shh. If I stand really still, maybe it will start sooner.',
    ],
    outfit: { coat: P.teal, hat: P.gold, scarf: P.pink, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble' },
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: -12.8, z: 3.7 },
        { x: -9.0, z: 4.6 },
      ],
    },
  },
  {
    id: 'busker',
    name: 'Benny',
    lines: [
      '♪ Hark the herald... oh, I have lost my place.',
      'Sing with me? The chorus is the easy part.',
      'Coins go in the hat, but a sing-along is free.',
    ],
    outfit: { coat: P.roof, hat: P.redDeep, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie' },
    route: { kind: 'idle', x: -8.6, z: 10.2, rotY: Math.PI / 4 },
  },
  {
    id: 'skater',
    name: 'Kasper',
    lines: [
      'Three laps and only one fall. That is a personal best.',
      'Ice is glassy tonight. Slow is smooth, fast is a bruise.',
      'Hot chocolate after this. I have earned at least one.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie' },
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -20.0, z: 8.3 },
        { x: -13.0, z: 8.6 },
        { x: -15.0, z: 12.5 },
      ],
    },
  },
  {
    id: 'skate-hire',
    name: 'Ingrid',
    lines: [
      'Skates for hire, two coins a go. Sizes are a guess, so wiggle your toes.',
      'Lace them tight, but not so tight you cannot feel your toes.',
      'Hold the rail on your first lap. Nobody here judges rail-holders.',
    ],
    outfit: { coat: P.coatGreen, hat: P.pineLight, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none' },
    route: { kind: 'idle', x: -18.6, z: 4.4, rotY: Math.PI },
  },
  {
    id: 'snow-kid',
    name: 'Juno',
    lines: [
      'I built him all by myself. Well, Dad did the big ball.',
      'His name is Mr. Frosty. He is shy but he likes carrots.',
      'Do not tell him about spring. He would be so sad.',
    ],
    outfit: { coat: P.coatRed, hat: P.pineLight, scarf: P.goldLight, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble' },
    route: { kind: 'idle', x: -20.3, z: 26.4, rotY: -2.21 },
  },

  // ---------------- east: Japanese market ----------------
  {
    id: 'miko',
    name: 'Sakura',
    lines: [
      'Welcome to the shrine. Bow once at the gate, and the winter will be kind to you.',
      'The paper strips on the rope are shide. They keep the snow spirits happy.',
      'Make a wish at the offering box. A small one, please. The box is small too.',
    ],
    outfit: { coat: P.snow, hat: P.vermilion, scarf: P.vermilion, skin: P.skin, hair: P.iron, hatStyle: 'none' },
    route: { kind: 'idle', x: 19.5, z: -5.1, rotY: -1.2 },
  },
  {
    id: 'sando-kid',
    name: 'Yuki',
    lines: [
      'I ran all the way up the path. Do not tell the stone lanterns.',
      'Mama says the first person to see the snow on the torii gets good luck.',
      'Shh. If you listen closely, the pines creak under their ropes.',
    ],
    outfit: { coat: P.vermilion, hat: P.cream, scarf: P.indigo, skin: P.skin, hair: P.iron, hatStyle: 'bobble' },
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: 10.5, z: -3.8 },
        { x: 15.0, z: -3.6 },
        { x: 22.0, z: -3.9 },
      ],
    },
  },
  {
    id: 'takoyaki',
    name: 'Takumi',
    lines: [
      'Takoyaki! Crispy outside, soft inside, and I only burn my fingers twice a night.',
      'Bonito flakes on top. Watch them dance in the steam.',
      'Wait for them to cool. Everyone says it, and everyone forgets.',
    ],
    outfit: { coat: P.indigo, hat: P.cream, scarf: P.red, skin: P.skinTan, hair: P.iron, hatStyle: 'none' },
    route: { kind: 'idle', x: 12.5, z: 17.4, rotY: 0 },
  },
  {
    id: 'yakitori',
    name: 'Kenji',
    lines: [
      'Yakitori, brushed with tare. My grandfather kept this sauce going for fifty winters.',
      'Salt or sauce? Salt for the first one, sauce for the rest.',
      'Smoke gets in your coat. It is the best perfume there is.',
    ],
    outfit: { coat: P.roof, hat: P.vermilion, scarf: P.cream, skin: P.skin, hair: P.iron, hatStyle: 'none' },
    route: { kind: 'idle', x: 16.0, z: 17.4, rotY: 0 },
  },
  {
    id: 'oden',
    name: 'Haruko',
    lines: [
      'Oden simmered since noon. The daikon drinks the broth like a sponge.',
      'Pick three. Egg, konnyaku, and whatever the pot is proudest of.',
      'On a cold night like this, a warm bowl is a hug you can hold.',
    ],
    outfit: { coat: P.plum, hat: P.snow, scarf: P.indigo, skin: P.skin, hair: P.snow, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 16.0, z: 19.0, rotY: Math.PI },
  },
  {
    id: 'cocoa',
    name: 'Bram',
    lines: [
      'Hot amazake or cocoa, extra thick. The marshmallows are a state secret.',
      'Amazake is sweet rice, warm as a blanket. Cocoa is my cousin from the other side.',
      'A spoon of cinnamon? On the house, since it is snowing.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cocoa, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 12.11, z: 9.71, rotY: Math.PI / 4 },
  },
  {
    id: 'cocoa-guest',
    name: 'Lotte',
    lines: [
      'I came for one cup. This is my third. Do not tell Bram.',
      'The best spot is by the barrel table, near the steam.',
      'Funny how a warm drink tastes better when your nose is cold.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.plum, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 13.8, z: 9.1, rotY: 2.4 },
  },
  {
    id: 'star-operator',
    name: 'Rolf',
    lines: [
      'Star Flyer! Four swings up, a long wobble down, and a view of both markets.',
      'Hold the bar with both hands. Shouting is allowed, and expected.',
      'Tummy feeling funny? Walk it off first. Trust me, I have had to.',
    ],
    outfit: { coat: P.coatMustard, hat: P.redDeep, scarf: P.teal, skin: P.skin, hair: P.iron, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 21.5, z: 10.5, rotY: Math.PI },
  },
]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}
