import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of Prague. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const PRAGUE_NPCS: readonly NpcDef[] = [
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
]
