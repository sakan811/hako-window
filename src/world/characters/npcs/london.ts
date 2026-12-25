import { P } from '../../core/palette'
import type { NpcDef } from './types'

// Hand-written people of London, its walk-in buildings included. Each also needs a PEOPLE row (sim/people.ts). Rules: the add-npc skill.
export const LONDON_NPCS: readonly NpcDef[] = [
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
    phaseLines: {
      0: [
        'First tray of chestnuts is cracking open right as the chalet lamps come on.',
        'Early folk always arrive with cold noses and empty pockets.',
      ],
      1: [
        'Snow is swirling right past the brazier now. Keeps everyone huddled close to the coals.',
        'Even I stopped turning the tray to watch those lanterns float up.',
      ],
      2: [
        'Sparks from my oven and fireworks over the river, a grand finale.',
        'Last handful of chestnuts, then I am banking the fire and heading for the hall.',
      ],
    },
    outfit: { coat: P.clay, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -10.0, z: -10.5, rotY: 0 },
    serveDist: 1.3,
  },
  {
    id: 'scarves',
    name: 'Mireille',
    lines: [
      'Knitted by hand. Every stitch hummed a carol.',
      'Merino from a little shop in Camden. Wrap it twice, I always say; the wind is sharp.',
      'That gentleman took the blue one. It matched his coat like it was waiting for him.',
    ],
    outfit: { coat: P.plum, hat: P.pink, scarf: P.sage, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'long-hair'] },
    route: { kind: 'idle', x: -26.5, z: 24.75, rotY: Math.PI },
    serveDist: 1.55,
  },
  {
    id: 'mulled-cider',
    name: 'Hugo',
    lines: [
      'Mulled cider from the chalet across the lane. Steaming, spiced, and worth the queue.',
      'The mugs are scalding tonight. I have burnt my fingers twice already.',
      'Greta up the road says I am too generous with the cinnamon. She is right.',
    ],
    phaseLines: {
      0: [
        'First kettle of cider is just up to a simmer as the dusk settles in.',
        'Nothing beats pouring the very first steaming mug of the evening.',
      ],
      1: [
        'Heavy snow is good for business. Everyone wants a warm shelter and a spiced cup.',
        'Look at those paper lanterns climbing past the wheel.',
      ],
      2: [
        'Fireworks popping down by Tower Bridge. Half the queue craned their necks at once.',
        'Bottom of the cauldron now. Closing time soon, then a quiet walk to the glass hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'stout', wear: ['apron', 'beard'] },
    route: { kind: 'idle', x: -23.0, z: 24.75, rotY: Math.PI },
    serveDist: 1.55,
  },
  {
    id: 'pub-landlord',
    name: 'Reg',
    lines: [
      'Merry Christmas, all. The fire is up and the crackers are by the till.',
      'The Holly & Hog: warm fire, warmer ale, and a very cold doorstep.',
      'Pie of the day is steak and ale. Pie of tomorrow is also steak and ale.',
      'Pulling pints on this corner since before Big Ben had its chimes.',
    ],
    phaseLines: {
      0: [
        'Lamps are lit on the porch and the first regulars are stomping snow off their boots.',
        'Fresh barrel tapped for the early dusk crowd.',
      ],
      1: [
        'Proper snowstorm brewing out there. Good thing the hearth inside is roaring.',
        'Folks are pressing noses to the window to watch the lanterns rise.',
      ],
      2: [
        'Heard the river fireworks right through the oak door.',
        'Last orders before long. Half the crowd will amble down to the market hall for a nightcap.',
      ],
    },
    outfit: { coat: P.roof, hat: P.clayDeep, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'stout', wear: ['apron', 'moustache'] },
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
    outfit: { coat: P.clayDeep, hat: P.cream, scarf: P.roofBlue, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'bun-hair'] },
    route: { kind: 'idle', x: -13.0, z: -5.1, rotY: 0 },
  },
  {
    id: 'bus-kid',
    name: 'Dot',
    lines: [
      'Doreen, the marshmallows are bouncing again. I did not do it. Well, only once.',
      'The upstairs front seat is the warmest. I am keeping it for the next cocoa.',
      'Hot chocolate tastes better on a bus that is not going anywhere.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    // inside the double-decker (centre -15, -7.2; footprint 9 x 2.5), beside the serving hatch
    route: { kind: 'idle', x: -15.5, z: -7.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'waiting',
    name: 'Sofie',
    lines: [
      'My friends are late again. Typical.',
      'We said by the big wheel at seven. It is seven-ish.',
      'When the tall one in the green scarf turns up, I am going to be very cross.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.goldLight, scarf: P.scarf, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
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
    outfit: { coat: P.sage, hat: P.gold, scarf: P.pink, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid', wear: ['earmuffs'] },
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
      'Hark the herald... oh, I have lost my place.',
      'Nobody sings the first verse. By the chorus half the lane joins in, clock and all.',
      'Coins go in the hat, but the sing-along has always been free.',
    ],
    phaseLines: {
      0: [
        'Strings are still crisp in the early dusk. Best hour to play before the frost bites.',
        'Lamps just flickered on down the lane, right on my first chord.',
      ],
      1: [
        'Snow is landing right on the frets, so I am playing a little faster to stay warm.',
        'Hard to keep eyes on the guitar with all those sky lanterns drifting up.',
      ],
      2: [
        'Fireworks over the Thames gave me a grand drumbeat for the last tune.',
        'Packing up the case soon. A warm bench in the market hall is calling my name.',
      ],
    },
    outfit: { coat: P.roof, hat: P.clayDeep, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'adult', wear: ['flat-cap', 'beard'] },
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
    phaseLines: {
      0: [
        'Fresh ice at early dusk, hardly a scratch on it yet.',
        'The rink lamps just blinked on and the frost feels crisp.',
      ],
      1: [
        'Skating through a real snow swell feels like being inside a snow globe.',
        'Almost tripped staring up at those floating sky lanterns.',
      ],
      2: [
        'Caught the river fireworks mid-lap. Best view in the whole market.',
        'Legs are turning to jelly. Time to unlace and wander over to the market hall.',
      ],
    },
    outfit: { coat: P.coatGreen, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: [] },
    hobbies: ['watch', 'sit', 'sip', 'warm', 'play'],
    route: {
      kind: 'wander',
      speed: 1.1,
      // inside the rink, kept 1.2 m in from the boards (rink x -30..-16, z 7..16)
      points: [
        { x: -23.0, z: 9.0 },
        { x: -18.5, z: 11.5 },
        { x: -23.0, z: 14.0 },
        { x: -27.5, z: 11.5 },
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
      // a smaller diamond inside Kasper's, starting on the opposite side of the ice
      points: [
        { x: -20.5, z: 11.5 },
        { x: -23.0, z: 13.0 },
        { x: -25.5, z: 11.5 },
        { x: -23.0, z: 10.0 },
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
    outfit: { coat: P.clayLight, hat: P.pineLight, scarf: P.goldLight, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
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
    outfit: { coat: P.dustyGreen, hat: P.iron, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['police-helmet'] },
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
    phaseLines: {
      0: [
        'Dusk on the embankment is my favourite hour. The bridge lamps wake up first.',
        'Fresh thermos of tea beside my boots and the evening is young.',
      ],
      1: [
        'Snow is drifting sideways off the water now. Good thing my collar turns up high.',
        'Sky lanterns rising over the river look like embers floating up to the stars.',
      ],
      2: [
        'Front-row seat for the river fireworks right here on the embankment.',
        'Even the river looks sleepy now. One last tune, then up toward the market hall.',
      ],
    },
    outfit: { coat: P.dustyGreen, hat: P.dustyGreen, scarf: P.plum, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['beard'] },
    route: { kind: 'idle', x: -31.4, z: -6.5, rotY: Math.PI / 4 },
  },

  // far south-west: Christmas cottage (interior, centre -32.9, 32.6)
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
    outfit: { coat: P.sage, hat: P.pink, scarf: P.sage, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['satchel', 'long-hair'] },
    // local (-2.5, 1.0) near the dining table; world = centre + local
    route: { kind: 'idle', x: -35.4, z: 33.6, rotY: Math.PI / 4 },
  },

  // west: the pub (interior, centre -27, -4.2, rotated: world = (x + lz, z - lx))
  {
    id: 'pub-regular',
    name: 'Stan',
    lines: [
      'That is my stool, mate. Fine, borrow it. Everyone gets one carol and a half.',
      'The best seat is by the hearth, but Marge says I talk too much and moves me.',
      'Snow outside, fire inside, a pint in hand. That is England, that is.',
    ],
    outfit: { coat: P.coatGreen, hat: P.iron, scarf: P.scarf, skin: P.skinTan, hair: P.snow, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // by the hearth, local (2.0, -1.4)
    route: { kind: 'idle', x: -28.4, z: -6.2, rotY: Math.PI / 4 },
    idle: 'look',
  },
  {
    id: 'organ-grinder',
    name: 'Barnaby',
    lines: [
      'Seven turns of the crank, Maud, and the whole square starts humming.',
      'This organ was my uncle\'s. It only knows four carols, but it knows them very well.',
      'The monkey is retired. He lives in a cupboard and sends his regards.',
    ],
    outfit: { coat: P.plum, hat: P.gold, scarf: P.scarf, skin: P.skin, hair: P.cobble, hatStyle: 'none', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // beside the barrel organ cart (-13.4, 2.9), off its crank spot at z 4.3
    route: { kind: 'idle', x: -10.4, z: 3.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'fir-seller',
    name: 'Maud',
    lines: [
      'That little fir by the rail has been sold three times and is still here. Stubborn tree.',
      'Barnaby, your organ has made the needles drop. Tell it to play quieter.',
      'Every fir gets a sprig of holly. Call it a tip for the tree.',
    ],
    outfit: { coat: P.pine, hat: P.cream, scarf: P.carrot, skin: P.skinTan, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['apron', 'earmuffs'] },
    // east of the fir lot (-36.6, 16.2), clear of the igloo and the first chalet row
    route: { kind: 'idle', x: -33.6, z: 17.4, rotY: Math.PI / 4 },
  },
  {
    id: 'carol-walker',
    name: 'Winnie',
    lines: [
      'Priya, the tea from your tent tastes of cloves and a little bit of rain.',
      'I do this lane twice every evening. It is the only place the fire pit smells of toast.',
      'Gentle with the snowman, he is not as sturdy as he looks.',
    ],
    outfit: { coat: P.coatMustard, hat: P.plum, scarf: P.cream, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['cane', 'bun-hair'] },
    hobbies: ['warm', 'sit', 'wave', 'sip', 'watch'],
    route: {
      kind: 'wander',
      speed: 0.7,
      // the carol lane (z 30.5), east of the fire pit and west of the snowman
      points: [
        { x: -14.5, z: 30.5 },
        { x: -20.5, z: 30.5 },
      ],
    },
  },
  {
    id: 'pavilion-tea',
    name: 'Priya',
    lines: [
      'Chai with a pinch of clove, Winnie, and a biscuit for the wait.',
      'The canopy keeps the snow off the pot. Everything else is up to the pot.',
      'Bertie sends his lamp boy for tea twice a night. I charge him in stories.',
    ],
    outfit: { coat: P.dustyGreen, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['apron', 'long-hair'] },
    // east of the west cream pavilion (-14.5, 35), beside the hall trees
    route: { kind: 'idle', x: -10.4, z: 35.4, rotY: Math.PI / 4 },
  },
  {
    id: 'choir-lead',
    name: 'Winifred',
    lines: [
      'Chins up, everyone, and hats straight. The chalet crowd always sits in the front.',
      'Start on the low note, Basil. London likes a carol that begins in a fog.',
    ],
    outfit: { coat: P.clay, hat: P.clayDeep, scarf: P.snow, skin: P.skin, hair: P.snow, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -12.6, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -18.6, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-alto',
    name: 'Posy',
    lines: [
      'My scarf has a hole and a story. Both are staying in the choir photo.',
      'Steady on the second verse, Winifred. The chimney sweep is listening.',
    ],
    outfit: { coat: P.tangerine, hat: P.clay, scarf: P.cream, skin: P.skinTan, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -11.2, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -20.0, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-tenor',
    name: 'Basil',
    lines: [
      'Warmed up on a mince pie. Highly recommended vocal training.',
      'If I crack on the high note, blame the cold. And the pie.',
    ],
    outfit: { coat: P.sage, hat: P.clayDeep, scarf: P.tangerine, skin: P.skin, hair: P.iron, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -9.8, z: 27.2, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -17.2, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-bass',
    name: 'Gideon',
    lines: [
      'Somebody has to hold the bottom of the carol up. I enjoy the job.',
      'Last year a pigeon hit the high note for us. Humbling.',
    ],
    outfit: { coat: P.clayDeep, hat: P.clay, scarf: P.sageMist, skin: P.skinTan, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -12.6, z: 28.6, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -23.0, z: 32.7, rotY: Math.PI / 4 } }],
  },
  {
    id: 'choir-soprano',
    name: 'Tilly',
    lines: [
      'Ready when you are, Winifred. I have been practising all week in the bath.',
      'Mind the icy patch by the bandstand, Posy. Singing is easier upright.',
    ],
    outfit: { coat: P.sageMist, hat: P.clay, scarf: P.tangerine, skin: P.skin, hair: P.woodDark, hatStyle: 'santa', build: 'adult' },
    // carol choir: waits by the chalets, then sings in a row north of the bandstand in evening phase 1 (sim/scenes.ts carolChoir)
    route: { kind: 'idle', x: -11.2, z: 28.6, rotY: Math.PI / 4 },
    schedule: [{ phase: 1, route: { kind: 'idle', x: -15.8, z: 33.0, rotY: Math.PI / 4 } }],
  },
  {
    id: 'santa',
    name: 'Nicholas',
    lines: [
      'Ho ho ho, merry Christmas! Mind your elbows, I have a sack.',
      'Ho ho, mind the bells, Winifred. They tell the whole aisle I am coming.',
      'The sleigh is parked by the hall, so the reindeer get a rest.', 'Do not tell them about the stairs.',
      'Every chalet gets a wave and a jingle. That is the whole secret of Christmas.',
    ],
    outfit: { coat: P.clay, hat: P.clay, scarf: P.snow, skin: P.skin, hair: P.snow, hatStyle: 'santa', build: 'elder', wear: ['bun-hair'] },
    // waits by the sleigh; now and then he walks the chalet aisle ringing his bell (sim/scenes.ts santaWalk)
    route: { kind: 'idle', x: -6.6, z: 31.4, rotY: Math.PI / 4 },
  },

  // pub (centre -27, -4.2, rotated: world = (x + lz, z - lx))
  {
    id: 'pub-marge',
    name: 'Marge',
    lines: [
      'Stan is wearing the paper crown from the cracker. He thinks it suits him.',
      'Stan has told the one about the horse three times. I counted, and I kept the change.',
      'Hot pie, cold feet, warm company, Stan. The order has never mattered.',
      'I come for the fire and stay for the gossip. The fire is the lesser draw.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.snow, hatStyle: 'beanie', build: 'elder', wear: ['glasses', 'bun-hair'] },
    // between the bar and the front table, local (-0.8, 1.7)
    route: { kind: 'idle', x: -25.3, z: -3.4, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'pub-cyril',
    name: 'Cyril',
    lines: [
      'Twelve years on the same stool and Reg still asks what I am having.',
      'A quiz night is only fun if someone cheats.', 'Tonight it is Marge, and I am watching her hands.',
      'Last orders is a rumour. Reg has not said it once.',
    ],
    outfit: { coat: P.indigo, hat: P.iron, scarf: P.red, skin: P.skinTan, hair: P.woodDark, hatStyle: 'none', build: 'tall', wear: ['flat-cap'] },
    // local (0.9, 0.7), open floor on the hearth side
    route: { kind: 'idle', x: -26.3, z: -5.1, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },

  // warming lodge (centre -12, 13.6, unrotated)
  {
    id: 'hut-gus',
    name: 'Gus',
    lines: [
      'Stove is stoked, cocoa is hot, and the boots by the door are not mine.',
      'Twenty winters keeping this lodge. The kettle still beats me to the whistle.',
      'Astrid, stamp your boots and sit by the stove. The rules are short here.',
    ],
    outfit: { coat: P.coatGreen, hat: P.clay, scarf: P.cream, skin: P.skinTan, hair: P.snow, hatStyle: 'beanie', build: 'stout', wear: ['beard', 'apron'] },
    // by the stove end, local (1.6, 0.6)
    route: { kind: 'idle', x: -10.4, z: 14.2, rotY: Math.PI / 4 },
    idle: 'sway',
  },
  {
    id: 'hut-astrid',
    name: 'Astrid',
    lines: [
      'Fingers back, finally. I could kiss this stove. I will not, but I could.',
      'Skated four laps and sat down for twenty minutes. Perfect ratio.',
      'There is a very serious dog outside who judges everyone who comes in for cocoa.',
    ],
    outfit: { coat: P.red, hat: P.snow, scarf: P.gold, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'adult', wear: ['earmuffs', 'long-hair'] },
    // open floor east of the bench exit, local (0.8, 0.9)
    route: { kind: 'idle', x: -11.2, z: 14.5, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['sit', 'sip', 'warm'],
  },
  {
    id: 'hut-stoker',
    name: 'Ole',
    lines: [
      'Gus, the stove is hungry again. Two more logs and it will purr.',
      'Oak burns slow and the ash lies soft. Birch is for show-offs.',
      'Every skater thinks the stove is the warmest thing here. The woodpile knows better.',
    ],
    outfit: { coat: P.coatBlue, hat: P.iron, scarf: P.tangerine, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'tall', wear: ['flat-cap', 'apron'] },
    // by the woodpile west of the stove, local (-0.6, -0.9), over 1 m from the 'warming-hut' spot he steps to now and then
    route: { kind: 'idle', x: -12.6, z: 12.7, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['warm'],
  },

  // christmas cottage (centre -32.9, 32.6, unrotated)
  {
    id: 'cottage-nils',
    name: 'Nils',
    lines: [
      'A mince pie for Santa and a carrot for the reindeer. I checked the list.',
      'I am not peeking. I am inspecting. For the family.',
      'The big one with the green bow is mine. I can tell by how it rattles.',
      'Grandpa says Santa only comes if the biscuits are the good ones.', 'Edith, are these the good ones?',
    ],
    outfit: { coat: P.coatMustard, hat: P.red, scarf: P.cream, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'kid' },
    // by the rug, local (-1.2, 0.3)
    route: { kind: 'idle', x: -34.1, z: 32.9, rotY: Math.PI / 4 },
    idle: 'look',
    hobbies: ['admire', 'sip', 'warm', 'sit'],
  },
  {
    id: 'cottage-bjorn',
    name: 'Bjorn',
    lines: [
      'A grandfather\'s duty: pretend not to see the biscuit crumbs on a very guilty chin.',
      'Edith, a second cup, if the kettle is willing.', 'Then the story of the winter the river froze.',
      'There is nothing wrong with dozing in an armchair on a snowy night. Nothing at all.',
    ],
    outfit: { coat: P.cocoa, hat: P.beige, scarf: P.red, skin: P.skin, hair: P.snow, hatStyle: 'none', build: 'elder', wear: ['cane', 'glasses', 'moustache'] },
    // near the kitchen end, local (2.6, 1.6)
    route: { kind: 'idle', x: -30.3, z: 34.2, rotY: Math.PI / 4 },
    idle: 'sway',
    hobbies: ['sit', 'warm', 'sip'],
  },
  // Rink skaters: a trio that never leaves the ice (no hobbies), looping the boards in both directions and the middle
  {
    id: 'skater-ravi',
    name: 'Ravi',
    lines: [
      'Outside edge, inside edge, outside edge. Say it fast and you almost skate.',
      'Noor says I look like a heron on a frozen puddle. She is not wrong.',
    ],
    outfit: { coat: P.coatBlue, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.iron, hatStyle: 'beanie', build: 'tall', wear: [] },
    route: {
      kind: 'wander',
      speed: 1.35,
      // outer lap, clockwise from the north-west corner (rink x -30..-16, z 7..16, kept ~1.4 m in from the boards)
      points: [
        { x: -28.6, z: 8.4 },
        { x: -17.6, z: 8.4 },
        { x: -17.6, z: 14.6 },
        { x: -28.6, z: 14.6 },
      ],
    },
  },
  {
    id: 'skater-noor',
    name: 'Noor',
    lines: [
      'Race you to the far boards, Ravi. Loser carries the skates home.',
      'Arms out, chin up, and pretend the whole rink is yours.',
    ],
    outfit: { coat: P.plum, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    route: {
      kind: 'wander',
      speed: 1.25,
      // outer lap the other way round
      points: [
        { x: -17.6, z: 14.6 },
        { x: -17.6, z: 8.4 },
        { x: -28.6, z: 8.4 },
        { x: -28.6, z: 14.6 },
      ],
    },
  },
  {
    id: 'skater-pip',
    name: 'Tansy',
    lines: [
      'I can go backwards now! Only for three seconds, but it counts.',
      'Noor lets me hold her scarf on the corners. It is not cheating, it is teamwork.',
    ],
    outfit: { coat: P.coatRed, hat: P.snow, scarf: P.indigo, skin: P.skin, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    route: {
      kind: 'wander',
      speed: 0.95,
      // wobbly figure round the middle of the ice
      points: [
        { x: -23.4, z: 13.6 },
        { x: -25.4, z: 11.2 },
        { x: -22.0, z: 10.8 },
        { x: -20.6, z: 13.2 },
      ],
    },
  },
  // Two more rink skaters: a pair weaving the inner ice and the diagonals, away from the trio's boards loop
  {
    id: 'skater-mei',
    name: 'Maya',
    lines: [
      'Inner ring is mine today. Ravi keeps the boards, I keep the middle.',
      'The ice sounds different at night. Softer, like a held breath.',
    ],
    outfit: { coat: P.teal, hat: P.cream, scarf: P.clay, skin: P.skin, hair: P.iron, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    route: {
      kind: 'wander',
      speed: 1.15,
      points: [
        { x: -26.6, z: 12.8 },
        { x: -26.6, z: 10.4 },
        { x: -20.2, z: 10.4 },
        { x: -20.2, z: 12.8 },
      ],
    },
  },
  {
    id: 'skater-oskar',
    name: 'Oskar',
    lines: [
      'Diagonals only. It confuses the other skaters and delights me.',
      'Maya says I carve like a man signing a cheque. I say it is elegant.',
    ],
    outfit: { coat: P.coatMustard, hat: P.snow, scarf: P.indigo, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'tall', wear: [] },
    route: {
      kind: 'wander',
      speed: 1.3,
      points: [
        { x: -19.0, z: 9.2 },
        { x: -27.2, z: 13.4 },
        { x: -19.0, z: 13.4 },
        { x: -27.2, z: 9.2 },
      ],
    },
  },
  // Two more background walkers on the London chalet street (aisle z 22, lamps at x -14.25, -21.25 and -28.25)
  {
    id: 'chalet-dora',
    name: 'Dora',
    lines: [
      'Every chalet smells of something different. This one is clove and that one is toast.',
      'I came for a scarf and I am leaving with a bag of fudge. Sensible enough.',
    ],
    outfit: { coat: P.coatRed, hat: P.cream, scarf: P.gold, skin: P.skin, hair: P.woodDark, hatStyle: 'beanie', build: 'adult', wear: ['long-hair'] },
    hobbies: ['sip', 'watch', 'warm'],
    route: {
      kind: 'wander',
      speed: 1.0,
      points: [
        { x: -17.5, z: 22.0 },
        { x: -24.5, z: 22.2 },
        { x: -27.4, z: 22.0 },
        { x: -20.4, z: 21.8 },
      ],
    },
  },
  {
    id: 'chalet-leo',
    name: 'Leo',
    lines: [
      'One present left, and it is for Dora. Dora, stop looking.',
      'Dora walks the aisle slowly. I walk it twice as slowly and look at everything.',
      'Someone hung bunting over the gingerbread chalet. Very patriotic, very sticky.',
    ],
    outfit: { coat: P.plum, hat: P.snow, scarf: P.tangerine, skin: P.skinTan, hair: P.iron, hatStyle: 'bobble', build: 'tall', wear: ['earmuffs'] },
    hobbies: ['sip', 'watch'],
    route: {
      kind: 'wander',
      speed: 1.1,
      points: [
        { x: -26.2, z: 22.1 },
        { x: -19.0, z: 22.0 },
        { x: -16.4, z: 22.3 },
        { x: -23.0, z: 21.9 },
      ],
    },
  },
  {
    id: 'roaster-percy',
    name: 'Percy',
    lines: [
      'Chestnuts want patience. Shake the drum, count to ten, shake it again.',
      'The drum on the lane is the warmest spot on this side of the river.',
      'One burnt chestnut per batch. That one is my payment.',
    ],
    outfit: { coat: P.coatMustard, hat: P.clay, scarf: P.cream, skin: P.skin, hair: P.cobble, hatStyle: 'beanie', build: 'stout', wear: ['flat-cap', 'moustache'] },
    // beside the chestnut roaster (-26.2, 27.9), west of its stand spot (-26.2, 29.2)
    route: { kind: 'idle', x: -27.3, z: 27.0, rotY: 0.9 },
    idle: 'sway',
    hobbies: ['warm', 'sip', 'sit', 'watch', 'admire'],
  },
  {
    id: 'lawn-ivy',
    name: 'Ivy',
    lines: [
      'The picnic rug out on the lawn is the best splash of red in the whole market.',
      'I sketch the sledges first. They never move and they never complain.',
    ],
    outfit: { coat: P.teal, hat: P.tangerine, scarf: P.snow, skin: P.skinTan, hair: P.woodDark, hatStyle: 'bobble', build: 'adult', wear: ['long-hair'] },
    // on the open strip inside the west fence, looking out over the lawn scenes; viewing spots at z 30.0 and 35.0
    route: { kind: 'idle', x: -39.3, z: 32.6, rotY: -Math.PI / 2 },
    hobbies: ['admire', 'watch', 'sit', 'warm', 'sip'],
  },
  {
    id: 'sledge-wren',
    name: 'Wren',
    lines: [
      'The clay sledge in the middle is mine. The runners squeak and I love it.',
      'I pull my scarf up and stand here till the lamp gets its glow back.',
    ],
    outfit: { coat: P.coatMustard, hat: P.cream, scarf: P.clay, skin: P.skinTan, hair: P.cocoa, hatStyle: 'bobble', build: 'kid', wear: ['pigtails'] },
    // west strip inside the fence, north of Ivy; looking out over the sledges (viewing spot -39.3, 30.0)
    route: { kind: 'idle', x: -39.3, z: 28.0, rotY: -Math.PI / 2 },
    hobbies: ['admire', 'watch', 'sit', 'warm'],
  },
]
