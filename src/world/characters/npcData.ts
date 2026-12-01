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
]

const BY_ID = new Map(NPCS.map((n) => [n.id, n] as const))

export function findNpc(id: string): NpcDef | undefined {
  return BY_ID.get(id)
}
