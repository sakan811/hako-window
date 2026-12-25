import { P } from '../../core/palette'
import { LAYOUT } from '../../core/layout'
import type { NpcDef } from './types'

// Hand-written people of Vienna. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const VIENNA_NPCS: readonly NpcDef[] = [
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
]
