import { P } from '../../core/palette'
import { groveSpot } from '../../core/layout'
import type { NpcDef } from './types'

// Hand-written people of the Christmas Grove. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const GROVE_NPCS: readonly NpcDef[] = [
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
