import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of Tokyo, its walk-in buildings included. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const TOKYO_NPCS: readonly NpcDef[] = [
  // east: the konbini (interior, centre 33, 31.5, unrotated: world = centre + local)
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
]
