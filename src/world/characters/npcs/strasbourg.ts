import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of Strasbourg. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const STRASBOURG_NPCS: readonly NpcDef[] = [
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
]
