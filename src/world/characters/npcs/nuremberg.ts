import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of Nuremberg. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const NUREMBERG_NPCS: readonly NpcDef[] = [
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
]
