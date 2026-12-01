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

export const NPCS: readonly NpcDef[] = [
  {
    id: 'chestnut',
    name: 'Greta',
    lines: [
      'Hot chestnuts! Two for a smile, one for a warm pocket.',
      "Careful, they're roasting. Mind your mittens.",
      "My oven's older than the bridge, and twice as stubborn.",
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: -9.5, z: 2.5, rotY: Math.PI / 4 },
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
        { x: 6.8, z: 1.5 },
        { x: 6.8, z: 5.5 },
        { x: 8.5, z: 0.2 },
      ],
    },
  },
  {
    id: 'couple',
    name: 'Ruth & Hal',
    lines: [
      'Look at that tree, Hal. Every bauble tells a story.',
      'We come every winter. The lights seem brighter each year.',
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
    id: 'scarves',
    name: 'Mireille',
    lines: [
      'Knitted by hand. Every stitch hummed a carol.',
      "This one's merino. Wrap it twice, it is that cold tonight.",
      'Tell you what, the blue one suits your coat.',
    ],
    outfit: { coat: P.plum, hat: P.pink, scarf: P.teal, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie' },
    route: { kind: 'idle', x: -10.6, z: -3.6, rotY: Math.PI / 4 },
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
    route: { kind: 'idle', x: 6.8, z: -1.6, rotY: Math.PI / 4 },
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
        { x: -5, z: -7.5 },
        { x: -2.5, z: -8.5 },
        { x: -4.2, z: -5.5 },
      ],
    },
  },
  {
    id: 'waiting',
    name: 'Sofie',
    lines: [
      'My friends are late again. Typical.',
      'We said by the wheel at seven. It is seven-ish.',
      'If you see a tall one in a green scarf, tell them I am cross.',
    ],
    outfit: { coat: P.coatBlue, hat: P.goldLight, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble' },
    route: { kind: 'idle', x: 10.2, z: -1.6, rotY: -Math.PI / 4 },
  },
  {
    id: 'elf',
    name: 'Pip',
    lines: [
      'Welcome to the market! The sleigh is for looking, not for sale.',
      'Mind the bells. Ms. Frost says they are not for ringing.',
      'Need directions? Follow the smell of cinnamon.',
    ],
    outfit: { coat: P.pine, hat: P.pineLight, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: 0.6, z: 9.9, rotY: Math.PI / 4 },
  },
  {
    id: 'cocoa',
    name: 'Bram',
    lines: [
      'Hot cocoa, extra thick. The marshmallows are a state secret.',
      'Mind the mug, it has opinions about fingers.',
      'A spoon of cinnamon? On the house, since it is snowing.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cocoa, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 10.61, z: 12.11, rotY: Math.PI / 4 },
  },
  {
    id: 'cocoa-guest',
    name: 'Lotte',
    lines: [
      'I came for one cup. This is my third. Do not tell Bram.',
      'The best spot is by the barrel table, near the steam.',
      'Funny how cocoa tastes better when your nose is cold.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.red, skin: P.skin, hair: P.plum, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 12.3, z: 11.6, rotY: 2.4 },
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
    route: { kind: 'idle', x: -10.3, z: 13.4, rotY: -2.21 },
  },
  {
    id: 'carol',
    name: 'Agnes',
    lines: [
      'La la la... Oh! Forgive me, I was warming up for the carols.',
      'The acoustics by the tree are splendid. Even the pigeons listen.',
      'Join us at the bench later? We always need one more alto.',
    ],
    outfit: { coat: P.purple, hat: P.snow, scarf: P.coatRed, skin: P.skin, hair: P.snow, hatStyle: 'none' },
    route: { kind: 'idle', x: -5.2, z: 4.3, rotY: Math.PI / 4 },
  },
  {
    id: 'skater',
    name: 'Kasper',
    lines: [
      'Three laps and only one fall. That is a personal best.',
      'Ice is glassy tonight. Slow is smooth, fast is a bruise.',
      'Hot cocoa after this. I have earned at least one cocoa.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie' },
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -21.5, z: 18 },
        { x: -14.5, z: 18.5 },
        { x: -16.5, z: 22.5 },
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
    route: { kind: 'idle', x: -19.5, z: 14.2, rotY: Math.PI },
  },
  {
    id: 'star-operator',
    name: 'Rolf',
    lines: [
      'Star Flyer! Four swings up, a long wobble down, and a view of the fair.',
      'Hold the bar with both hands. Shouting is allowed, and expected.',
      'Tummy feeling funny? Walk it off first. Trust me, I have had to.',
    ],
    outfit: { coat: P.coatMustard, hat: P.redDeep, scarf: P.teal, skin: P.skin, hair: P.iron, hatStyle: 'beanie' },
    route: { kind: 'idle', x: 22, z: 8, rotY: Math.PI },
  },
  {
    id: 'chocolate-kiosk',
    name: 'Maren',
    lines: [
      'Dark, milk or hazelnut? Try one. The hazelnut is my secret.',
      'Melted slowly over a low flame. Rushing chocolate only sulks.',
      'Buy two, one for you and one for the bench you will sit on.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.coatMustard, skin: P.skinTan, hair: P.plum, hatStyle: 'bobble' },
    route: { kind: 'idle', x: 16.5, z: 17.6, rotY: 0 },
  },
  {
    id: 'chestnut-pavilion',
    name: 'Hugo',
    lines: [
      'Chestnuts by the pavilion, split and smoking. Try one before they cool.',
      'Careful, the shells are hot. Your fingers will not thank you twice.',
      'Greta up north says I am too generous with the pieces. She is right.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.red, skin: P.skin, hair: P.woodDark, hatStyle: 'santa' },
    route: { kind: 'idle', x: -2.8, z: 27.5, rotY: 2.4 },
  },
  {
    id: 'market-kid',
    name: 'Wim',
    lines: [
      'I counted every lamp on the way here. Forty-one, and one was winking.',
      'That spiral tree in the plaza is my favourite. It is showing off.',
      'Mum says I can have one candy cane. I am negotiating for two.',
    ],
    outfit: { coat: P.coatGreen, hat: P.gold, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble' },
    route: {
      kind: 'wander',
      speed: 1.2,
      points: [
        { x: 12.5, z: 23 },
        { x: 24, z: 23 },
        { x: 8, z: 23 },
        { x: 2.5, z: 22.5 },
      ],
    },
  },
]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}
