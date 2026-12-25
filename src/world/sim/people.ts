import type { Meeting, Person, Story } from './types'
import { STAFF_PEOPLE } from '../characters/staffData'
import { groveSpot } from '../core/layout'

/**
 * Who everyone is to the sim: role, what they run low on, who they like, what vendors hand over. One entry per NPC id
 * in characters/npcData.ts. Friends are mutual (people.ts is checked for that by the logic suite).
 */
export const PEOPLE: Readonly<Record<string, Person>> = {
  // ---- hallway ----
  couple: { role: 'visitor', friends: ['grandpa', 'tunnel-couple'], drain: { warmth: 0.8, company: 0.6, fun: 1.1 } },
  grandpa: { role: 'visitor', roams: true, friends: ['couple', 'stroller-nan', 'elf', 'porter', 'santa'], drain: { rest: 1.6, food: 0.8, company: 0.9 } },
  elf: { role: 'visitor', roams: true, friends: ['grandpa', 'cocoa', 'cocoa-guest'], drain: { company: 1.4, fun: 1.2, rest: 0.7 } },
  carol: { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['stroller-nan', 'busker'], drain: { warmth: 1.3 } },
  porter: { role: 'worker', friends: ['grandpa', 'bus-cafe', 'hall-kid', 'bus-kid'], drain: { rest: 1.4, food: 1.2 } },
  'hall-kid': { role: 'kid', roams: true, friends: ['market-kid', 'kid', 'sando-kid', 'porter'], drain: { fun: 2.0, food: 1.4, rest: 0.6 } },

  // ---- west: London ----
  chestnut: { role: 'vendor', sells: { item: 'bag', need: 'food', what: 'hot chestnuts' }, friends: ['mulled-cider', 'scarves'], drain: { warmth: 0.5, company: 1.2 } },
  scarves: { role: 'vendor', sells: { item: 'bag', need: 'warmth', what: 'a knitted scarf' }, friends: ['chestnut', 'bus-cafe', 'chalet-dora'], drain: { company: 1.3 } },
  'mulled-cider': { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'mulled cider' }, friends: ['chestnut', 'pub-landlord', 'chalet-leo'], drain: { fun: 1.2 } },
  'pub-landlord': { role: 'vendor', sells: { item: 'cup', need: 'fun', what: 'a pint of ale', grownUps: true }, friends: ['mulled-cider', 'pub-regular', 'bobby', 'pub-marge'], drain: { rest: 1.3 } },
  'bus-cafe': { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'hot chocolate' }, friends: ['scarves', 'cab-driver', 'porter', 'bus-kid'], drain: { rest: 1.2, company: 1.1 } },
  'skate-hire': { role: 'vendor', sells: { item: 'bag', need: 'fun', what: 'a pair of hire skates' }, friends: ['skater', 'skater-elsie'], drain: { warmth: 1.4 } },
  'market-kid': { role: 'kid', roams: true, friends: ['kid', 'hall-kid', 'bobby', 'cottage-traveller'], drain: { fun: 1.8, food: 1.5, rest: 0.6 } },
  kid: { role: 'kid', roams: true, friends: ['market-kid', 'hall-kid', 'snow-kid', 'sledge-wren'], drain: { fun: 2.0, warmth: 1.2, company: 1.3 } },
  'snow-kid': { role: 'kid', friends: ['kid', 'cottage-baker', 'cottage-traveller', 'cottage-nils', 'sledge-wren'], drain: { fun: 1.6, warmth: 0.8 } },
  waiting: { role: 'visitor', roams: true, friends: ['cocoa-guest', 'thames-busker', 'stroller-mia'], drain: { company: 1.8, warmth: 1.2, fun: 0.9 }, crossStrip: ['tea-sip', 'konbini-oden', 'oden'] },
  busker: { role: 'performer', plays: 'strum', prop: 'guitar', friends: ['thames-busker', 'carol'], drain: { food: 1.3 } },
  'thames-busker': { role: 'performer', plays: 'strum', prop: 'guitar', friends: ['busker', 'waiting'], drain: { warmth: 1.5 } },
  skater: { role: 'visitor', friends: ['skater-elsie', 'skate-hire', 'hut-astrid'], drain: { fun: 0.5, food: 1.4, rest: 1.2 } },
  'skater-elsie': { role: 'visitor', friends: ['skater', 'skate-hire'], drain: { fun: 0.6, warmth: 1.3, company: 1.1 } },
  'cab-driver': { role: 'visitor', roams: true, friends: ['bobby', 'bus-cafe', 'pub-regular', 'pub-cyril'], drain: { food: 1.5, rest: 1.3, fun: 0.8 }, crossStrip: ['oden', 'konbini-oden', 'tea-sip'] },
  bobby: { role: 'visitor', roams: true, friends: ['cab-driver', 'pub-landlord', 'market-kid'], drain: { warmth: 1.2, company: 0.7, rest: 0.8 }, crossStrip: ['konbini-oden', 'tea-brazier', 'oden'] },
  'cottage-baker': { role: 'vendor', sells: { item: 'bun', need: 'food', what: 'warm gingerbread' }, friends: ['cottage-traveller', 'snow-kid', 'lawn-ivy', 'cottage-nils', 'cottage-bjorn'], drain: { rest: 1.2, company: 1.5 } },
  'cottage-traveller': { role: 'visitor', roams: true, friends: ['cottage-baker', 'snow-kid', 'market-kid', 'roaster-percy', 'tea-oliver', 'cottage-bjorn'], drain: { rest: 1.5, food: 1.1 }, crossStrip: ['tea-brazier', 'tea-sip', 'oden'] },
  'pub-regular': { role: 'visitor', roams: true, friends: ['pub-landlord', 'cab-driver', 'salaryman', 'pub-marge', 'pub-cyril'], drain: { fun: 1.4, warmth: 0.7, company: 1.2 }, crossStrip: ['oden', 'konbini-oden', 'tea-brazier', 'tea-sip'] },

  // ---- east: Tokyo ----
  'konbini-shopper': { role: 'visitor', roams: true, friends: ['konbini-clerk', 'cocoa-guest', 'konbini-haruka'], drain: { food: 1.7, fun: 1.0, company: 0.8 }, crossStrip: ['mulled-wine', 'gingerbread', 'chestnut', 'pub-pint'] },
  miko: { role: 'staff', prop: 'broom', friends: ['sando-kid', 'oden', 'stroller-ken', 'tea-bench-ume', 'shrine-priest'], drain: { warmth: 1.3, company: 0.9 } },
  'sando-kid': { role: 'kid', roams: true, friends: ['alley-kid', 'hall-kid', 'miko'], drain: { fun: 1.9, food: 1.3, rest: 0.7 }, crossStrip: ['gingerbread', 'chestnut', 'scarves'] },
  takoyaki: { role: 'vendor', prop: 'skewer', sells: { item: 'skewer', need: 'food', what: 'takoyaki' }, friends: ['yakitori', 'oden', 'izakaya-master', 'alley-kid'], drain: { rest: 1.3 } },
  yakitori: { role: 'vendor', prop: 'skewer', sells: { item: 'skewer', need: 'food', what: 'yakitori' }, friends: ['takoyaki', 'oden', 'izakaya-master', 'izakaya-emi'], drain: { company: 1.2, fun: 1.1 } },
  oden: { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'food', what: 'a bowl of oden' }, friends: ['miko', 'takoyaki', 'yakitori', 'tunnel-couple'], drain: { rest: 1.5 } },
  cocoa: { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'hot cocoa' }, friends: ['cocoa-guest', 'elf', 'star-operator'], drain: { fun: 1.4, company: 1.2 } },
  'cocoa-guest': { role: 'visitor', roams: true, friends: ['cocoa', 'elf', 'konbini-shopper', 'waiting'], drain: { warmth: 1.5, food: 1.2, company: 0.9 }, crossStrip: ['mulled-cider', 'mulled-wine', 'gingerbread', 'pub-fire'] },
  'star-operator': { role: 'staff', friends: ['stroller-mia', 'cocoa'], drain: { fun: 1.5, warmth: 1.1 } },
  'tunnel-couple': { role: 'visitor', friends: ['couple', 'oden'], drain: { warmth: 0.8, company: 0.5 } },
  'konbini-clerk': { role: 'vendor', sells: { item: 'bun', need: 'food', what: 'a steamed bun' }, friends: ['konbini-shopper', 'salaryman', 'konbini-haruka', 'konbini-itsuki'], drain: { rest: 1.4, fun: 1.3 } },
  'izakaya-master': { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'a cup of warm sake', grownUps: true }, friends: ['takoyaki', 'yakitori', 'alley-kid', 'izakaya-daisuke', 'izakaya-toru', 'izakaya-emi'], drain: { company: 1.4 } },
  salaryman: { role: 'visitor', roams: true, friends: ['pub-regular', 'konbini-clerk', 'stroller-ken', 'konbini-itsuki'], drain: { rest: 1.7, fun: 1.5, food: 1.1 }, crossStrip: ['pub-landlord', 'pub-pint', 'pub-fire', 'mulled-wine', 'mulled-cider'] },
  'alley-kid': { role: 'kid', roams: true, friends: ['sando-kid', 'izakaya-master', 'takoyaki'], drain: { fun: 1.8, food: 1.6, warmth: 1.0 }, crossStrip: ['gingerbread', 'chestnut'] },

  // ---- inside the walk-in buildings ----
  'pub-marge': { role: 'visitor', roams: true, homebody: 10, friends: ['pub-regular', 'pub-landlord', 'pub-cyril'], drain: { company: 1.6, rest: 1.2, warmth: 0.8 } },
  'pub-cyril': { role: 'visitor', roams: true, homebody: 10, friends: ['pub-marge', 'pub-regular', 'cab-driver'], drain: { fun: 1.5, food: 1.0, company: 1.1 } },
  'konbini-haruka': { role: 'visitor', roams: true, homebody: 9, friends: ['konbini-clerk', 'konbini-shopper', 'konbini-itsuki'], drain: { food: 1.5, rest: 1.3, company: 0.9 } },
  'konbini-itsuki': { role: 'visitor', roams: true, homebody: 9, friends: ['konbini-haruka', 'konbini-clerk', 'salaryman'], drain: { food: 1.7, fun: 1.2, warmth: 0.9 } },
  'izakaya-daisuke': { role: 'visitor', roams: true, homebody: 9, friends: ['izakaya-master', 'izakaya-toru', 'izakaya-emi'], drain: { warmth: 1.2, company: 1.5, food: 1.1 } },
  'izakaya-toru': { role: 'visitor', roams: true, homebody: 9, friends: ['izakaya-master', 'izakaya-daisuke', 'izakaya-emi'], drain: { warmth: 1.1, fun: 1.3, food: 1.2 } },
  'izakaya-emi': { role: 'visitor', roams: true, homebody: 9, friends: ['izakaya-master', 'izakaya-daisuke', 'izakaya-toru', 'yakitori'], drain: { company: 1.4, warmth: 1.0, fun: 1.1 } },
  'tea-sachiko': { role: 'staff', friends: ['tea-oliver', 'hall-keeper'], drain: { company: 1.0 } },
  'tea-oliver': { role: 'visitor', roams: true, homebody: 9, friends: ['tea-sachiko', 'cottage-traveller'], drain: { rest: 1.4, warmth: 1.1, fun: 0.9 } },
  'hut-gus': { role: 'staff', friends: ['hut-astrid', 'hall-keeper', 'hut-stoker'], drain: { company: 1.2, rest: 0.9 } },
  'hut-astrid': { role: 'visitor', roams: true, homebody: 9, friends: ['hut-gus', 'stroller-nan', 'skater', 'hut-stoker'], drain: { warmth: 1.8, rest: 1.3, food: 1.1 } },
  'cottage-nils': { role: 'kid', roams: true, homebody: 9, friends: ['cottage-bjorn', 'cottage-baker', 'snow-kid'], drain: { fun: 1.7, food: 1.5, warmth: 1.0 } },
  'cottage-bjorn': { role: 'visitor', roams: true, homebody: 9, friends: ['cottage-nils', 'cottage-baker', 'cottage-traveller'], drain: { rest: 1.8, warmth: 1.3, company: 1.0 } },

  // ---- north-west: Strasbourg ----
  'stork-child': { role: 'kid', roams: true, friends: ['mamie-odile', 'tourist-ines', 'sb-minou'], drain: { fun: 1.8, food: 1.3, warmth: 1.0 } },
  'mamie-odile': { role: 'visitor', roams: true, homebody: 14, friends: ['stork-child', 'tourist-paul', 'sb-verger', 'sb-hansel'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'tourist-ines': { role: 'visitor', roams: true, friends: ['tourist-paul', 'stork-child', 'sb-bruno'], drain: { food: 1.4, fun: 1.1, warmth: 1.0 } },
  'tourist-paul': { role: 'visitor', roams: true, homebody: 14, friends: ['tourist-ines', 'mamie-odile', 'sb-pilgrim'], drain: { fun: 1.2, rest: 1.3, food: 1.0 } },

  'sb-etienne': { role: 'visitor', roams: true, homebody: 14, friends: ['sb-odon', 'sb-margaux', 'sb-bruno'], drain: { fun: 1.2, warmth: 1.1, food: 1.0 } },
  'sb-odon': { role: 'visitor', roams: true, homebody: 16, friends: ['sb-etienne', 'sb-hansel', 'sb-jules'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'sb-margaux': { role: 'visitor', roams: true, homebody: 14, friends: ['sb-jules', 'sb-etienne', 'sb-viviane'], drain: { warmth: 1.4, company: 1.1, food: 1.0 } },
  'sb-jules': { role: 'visitor', roams: true, homebody: 14, friends: ['sb-margaux', 'sb-minou', 'sb-odon'], drain: { food: 1.5, rest: 1.2, company: 0.9 } },
  'sb-viviane': { role: 'visitor', roams: true, homebody: 14, friends: ['sb-bruno', 'sb-margaux'], drain: { warmth: 1.3, fun: 1.1, company: 1.0 } },
  'sb-bruno': { role: 'visitor', roams: true, friends: ['sb-viviane', 'sb-etienne', 'tourist-ines', 'sb-wen'], drain: { food: 1.6, fun: 1.1, warmth: 1.0 } },
  'sb-hansel': { role: 'visitor', roams: true, homebody: 16, friends: ['mamie-odile', 'sb-odon', 'sb-dario'], drain: { rest: 1.5, warmth: 1.2, company: 1.1 } },
  'sb-dario': { role: 'visitor', roams: true, homebody: 14, friends: ['sb-wen', 'sb-hansel'], drain: { fun: 1.2, food: 1.2, warmth: 1.0 } },
  'sb-wen': { role: 'visitor', roams: true, friends: ['sb-dario', 'sb-bruno', 'sb-minou'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },
  'sb-minou': { role: 'kid', roams: true, friends: ['sb-jules', 'stork-child', 'sb-wen'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },

  // ---- north-east: Nuremberg ----
  christkind: { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['kunigunde', 'fritzi', 'tourist-theo', 'nb-sacristan'], drain: { warmth: 1.1, food: 1.2 } },
  kunigunde: { role: 'visitor', roams: true, homebody: 16, friends: ['christkind', 'fritzi', 'tourist-mei', 'nb-gustl', 'nb-pepi'], drain: { rest: 1.4, warmth: 1.1, company: 1.0 } },
  fritzi: { role: 'kid', roams: true, friends: ['christkind', 'kunigunde', 'tourist-mei', 'nb-irmgard', 'nb-pepi'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  'tourist-theo': { role: 'visitor', roams: true, homebody: 14, friends: ['tourist-mei', 'christkind', 'nb-pilgrim', 'nb-burkhard', 'nb-mathilde'], drain: { fun: 1.2, food: 1.2, rest: 1.1 } },
  'tourist-mei': { role: 'visitor', roams: true, friends: ['tourist-theo', 'kunigunde', 'fritzi', 'nb-hedwig', 'nb-mathilde'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },

  // ---- south-west: Prague ----
  zdenka: { role: 'visitor', roams: true, homebody: 16, friends: ['honza', 'bara', 'eliska', 'milos', 'pg-vlasta'], drain: { rest: 1.4, warmth: 1.1, company: 1.0 } },
  honza: { role: 'visitor', roams: true, homebody: 12, friends: ['eliska', 'zdenka', 'pg-clerk', 'pg-radek', 'pg-dusan'], drain: { fun: 1.2, food: 1.2, rest: 1.1 } },
  bara: { role: 'kid', roams: true, friends: ['milos', 'zdenka', 'eliska', 'pg-vojta'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  milos: { role: 'visitor', roams: true, homebody: 8, friends: ['bara', 'zdenka', 'pg-alzbeta'], drain: { rest: 1.3, warmth: 1.2, company: 1.0 } },
  eliska: { role: 'visitor', roams: true, friends: ['honza', 'zdenka', 'bara', 'pg-visitor', 'pg-tereza', 'pg-lukas'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },
  'pg-radek': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-tereza', 'honza', 'pg-dusan'], drain: { fun: 1.2, rest: 1.2, food: 1.0 } },
  'pg-tereza': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-radek', 'eliska', 'pg-jana'], drain: { fun: 1.3, food: 1.2, warmth: 1.0 } },
  'pg-dusan': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-radek', 'pg-vlasta', 'honza'], drain: { rest: 1.5, warmth: 1.2, company: 1.1 } },
  'pg-marta': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-jana', 'pg-vlasta', 'pg-alzbeta'], drain: { fun: 1.2, food: 1.1, warmth: 1.0 } },
  'pg-lukas': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-filip', 'pg-matej', 'eliska', 'pg-vojta'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },
  'pg-vlasta': { role: 'visitor', roams: true, homebody: 16, friends: ['pg-dusan', 'zdenka', 'pg-marta'], drain: { rest: 1.4, warmth: 1.3, company: 1.0 } },
  'pg-matej': { role: 'visitor', roams: true, friends: ['pg-lukas', 'pg-filip'], drain: { food: 1.3, fun: 1.2, rest: 1.0 } },
  'pg-jana': { role: 'visitor', roams: true, homebody: 14, friends: ['pg-tereza', 'pg-marta'], drain: { fun: 1.3, warmth: 1.1, food: 1.0 } },
  'pg-vojta': { role: 'kid', roams: true, friends: ['bara', 'pg-lukas', 'pg-alzbeta'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  'pg-alzbeta': { role: 'visitor', roams: true, homebody: 12, friends: ['milos', 'pg-marta', 'pg-vojta'], drain: { rest: 1.4, company: 1.2, warmth: 1.1 } },
  'pg-filip': { role: 'visitor', roams: true, homebody: 16, friends: ['pg-lukas', 'pg-matej'], drain: { warmth: 1.4, fun: 1.1, food: 1.0 } },

  // ---- south-east: Vienna ----
  'vn-anton': { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['vn-liesl', 'vn-poldi', 'vn-resi', 'vn-cilli'], drain: { warmth: 1.1, food: 1.2 } },
  'vn-liesl': { role: 'visitor', friends: ['vn-anton', 'vn-poldi'], drain: { fun: 0.5, food: 1.3, rest: 1.1 } },
  'vn-resi': { role: 'visitor', roams: true, homebody: 16, friends: ['vn-anton', 'vn-hiro', 'vn-poldi', 'vn-clerk', 'vn-ernst', 'vn-theres'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'vn-hiro': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-resi', 'vn-poldi', 'vn-guest', 'vn-ludwig', 'vn-gregor'], drain: { fun: 1.2, food: 1.4, rest: 1.0 } },
  'vn-poldi': { role: 'kid', roams: true, friends: ['vn-liesl', 'vn-anton', 'vn-resi', 'vn-hiro', 'vn-mimi'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  'vn-ludwig': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-marlene', 'vn-hiro', 'vn-gregor'], drain: { fun: 1.2, rest: 1.2, food: 1.0 } },
  'vn-marlene': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-ludwig', 'vn-franzi'], drain: { fun: 1.3, food: 1.2, warmth: 1.0 } },
  'vn-franzi': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-marlene', 'vn-ernst', 'vn-ferdinand'], drain: { warmth: 1.4, company: 1.1, food: 1.0 } },
  'vn-ernst': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-franzi', 'vn-resi', 'vn-ferdinand'], drain: { warmth: 1.4, food: 1.3, rest: 1.0 } },
  'vn-valerie': { role: 'visitor', roams: true, homebody: 16, friends: ['vn-gregor', 'vn-cilli'], drain: { fun: 1.3, food: 1.0, warmth: 1.0 } },
  'vn-gregor': { role: 'visitor', roams: true, homebody: 16, friends: ['vn-ludwig', 'vn-valerie', 'vn-hiro'], drain: { fun: 1.3, warmth: 1.1, food: 1.0 } },
  'vn-cilli': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-valerie', 'vn-xaver', 'vn-anton'], drain: { fun: 1.2, company: 1.2, warmth: 1.0 } },
  'vn-xaver': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-cilli', 'vn-theres'], drain: { rest: 1.5, warmth: 1.2, company: 1.0 } },
  'vn-theres': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-xaver', 'vn-mimi', 'vn-resi'], drain: { rest: 1.4, company: 1.2, warmth: 1.1 } },
  'vn-mimi': { role: 'kid', roams: true, friends: ['vn-theres', 'vn-poldi'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  'vn-ferdinand': { role: 'visitor', roams: true, friends: ['vn-franzi', 'vn-ernst'], drain: { food: 1.4, rest: 1.2, warmth: 1.0 } },

  // ---- new residents of the walk-in buildings: they stay in their room (no `roams`: the buildings are solid blocks to nav) ----
  'bus-kid': { role: 'kid', friends: ['bus-cafe', 'porter'], drain: { fun: 1.6, food: 1.5, warmth: 0.9 } },
  'shrine-priest': { role: 'staff', friends: ['miko', 'jizo-haru'], drain: { warmth: 1.2, company: 1.0 } },
  'hut-stoker': { role: 'visitor', roams: true, homebody: 5, friends: ['hut-gus', 'hut-astrid'], drain: { warmth: 1.4, rest: 1.2, company: 0.9 } },
  'sb-verger': { role: 'staff', friends: ['sb-pilgrim', 'mamie-odile'], drain: { warmth: 1.2, company: 1.1 } },
  'sb-pilgrim': { role: 'visitor', friends: ['sb-verger', 'tourist-paul'], drain: { warmth: 1.1, rest: 1.2, fun: 0.8 } },
  'nb-gustl': { role: 'visitor', roams: true, homebody: 16, friends: ['nb-irmgard', 'kunigunde', 'nb-dorothea', 'nb-anselm'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'nb-irmgard': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-gustl', 'nb-leni', 'fritzi'], drain: { warmth: 1.4, company: 1.1, food: 1.0 } },
  'nb-hedwig': { role: 'visitor', roams: true, friends: ['nb-leni', 'nb-wolfram', 'tourist-mei'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },
  'nb-wolfram': { role: 'visitor', roams: true, friends: ['nb-hedwig', 'nb-dorothea', 'nb-magnus'], drain: { food: 1.4, fun: 1.2, rest: 1.0 } },
  'nb-anselm': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-leni', 'nb-magnus', 'nb-gustl'], drain: { fun: 1.3, food: 1.1, warmth: 1.0 } },
  'nb-leni': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-anselm', 'nb-hedwig', 'nb-irmgard', 'nb-pepi'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },
  'nb-magnus': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-anselm', 'nb-wolfram'], drain: { warmth: 1.5, food: 1.2, company: 0.9 } },
  'nb-burkhard': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-mathilde', 'tourist-theo', 'nb-dorothea'], drain: { fun: 1.2, rest: 1.2, food: 1.0 } },
  'nb-mathilde': { role: 'visitor', roams: true, homebody: 14, friends: ['nb-burkhard', 'tourist-theo', 'tourist-mei'], drain: { fun: 1.3, food: 1.2, warmth: 1.0 } },
  'nb-dorothea': { role: 'visitor', roams: true, homebody: 16, friends: ['nb-burkhard', 'nb-gustl', 'nb-wolfram'], drain: { rest: 1.5, warmth: 1.2, company: 1.1 } },
  'nb-pepi': { role: 'kid', roams: true, friends: ['fritzi', 'nb-leni', 'kunigunde'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  'nb-sacristan': { role: 'staff', friends: ['nb-pilgrim', 'christkind'], drain: { warmth: 1.2, company: 1.1 } },
  'nb-pilgrim': { role: 'visitor', friends: ['nb-sacristan', 'tourist-theo'], drain: { warmth: 1.1, rest: 1.2, fun: 0.8 } },
  'pg-clerk': { role: 'staff', friends: ['pg-visitor', 'honza'], drain: { company: 1.2, rest: 1.0 } },
  'pg-visitor': { role: 'visitor', friends: ['pg-clerk', 'eliska'], drain: { fun: 1.0, warmth: 1.1, rest: 1.0 } },
  'vn-clerk': { role: 'staff', friends: ['vn-guest', 'vn-resi'], drain: { company: 1.2, rest: 1.0 } },
  'vn-guest': { role: 'visitor', friends: ['vn-clerk', 'vn-hiro'], drain: { fun: 1.0, food: 1.2, warmth: 1.0 } },

  // ---- strollers ----
  'stroller-nan': { role: 'visitor', roams: true, friends: ['stroller-ken', 'stroller-mia', 'grandpa', 'carol', 'hut-astrid'], drain: { rest: 1.4, warmth: 1.1, fun: 0.7 } },
  'stroller-ken': { role: 'visitor', roams: true, friends: ['stroller-nan', 'stroller-mia', 'salaryman', 'miko', 'jizo-haru'], drain: { fun: 1.5, rest: 1.2, food: 0.9 } },
  // ---- lawn and bench regulars (spots: chestnut roaster, tea bench, lawn viewpoints) ----
  'roaster-percy': { role: 'visitor', roams: true, friends: ['lawn-ivy', 'cottage-traveller'], drain: { warmth: 1.5, food: 1.0, company: 1.1 } },
  'lawn-ivy': { role: 'visitor', roams: true, friends: ['roaster-percy', 'cottage-baker', 'sledge-wren'], drain: { fun: 1.3, warmth: 1.1, company: 0.8 } },
  'tea-bench-ume': { role: 'visitor', roams: true, friends: ['jizo-haru', 'miko', 'lantern-nori'], drain: { rest: 1.4, warmth: 1.3, food: 0.8 } },
  'jizo-haru': { role: 'visitor', roams: true, friends: ['tea-bench-ume', 'stroller-ken', 'bamboo-kaito', 'lantern-nori', 'shrine-priest'], drain: { fun: 1.2, company: 1.2, rest: 0.9 } },
  'sledge-wren': { role: 'kid', roams: true, friends: ['lawn-ivy', 'kid', 'snow-kid'], drain: { fun: 1.7, warmth: 1.2, company: 1.0 } },
  'bamboo-kaito': { role: 'visitor', roams: true, friends: ['jizo-haru', 'lantern-nori'], drain: { fun: 1.2, rest: 1.1, company: 0.9 } },
  'lantern-nori': { role: 'visitor', roams: true, friends: ['bamboo-kaito', 'jizo-haru', 'tea-bench-ume'], drain: { warmth: 1.2, fun: 1.0, food: 0.9 } },
  'stroller-mia': { role: 'visitor', roams: true, friends: ['stroller-nan', 'stroller-ken', 'star-operator', 'waiting'], drain: { fun: 1.3, company: 1.4, warmth: 0.8 } },
  // ---- more residents ----
  'organ-grinder': { role: 'staff', friends: ['fir-seller', 'carol-walker'], drain: { company: 1.3, warmth: 1.0 } },
  'fir-seller': { role: 'vendor', sells: { item: 'bag', need: 'fun', what: 'a sprig of fir' }, friends: ['organ-grinder', 'pavilion-tea'], drain: { warmth: 1.2 } },
  'choir-lead': { role: 'performer', friends: ['choir-alto', 'choir-tenor', 'santa'], drain: { warmth: 1.2 } },
  'choir-alto': { role: 'performer', friends: ['choir-lead', 'choir-soprano'], drain: { warmth: 1.2 } },
  'choir-tenor': { role: 'performer', friends: ['choir-lead', 'choir-bass'], drain: { warmth: 1.2 } },
  'choir-bass': { role: 'performer', friends: ['choir-tenor', 'choir-soprano'], drain: { warmth: 1.2 } },
  'choir-soprano': { role: 'performer', friends: ['choir-alto', 'choir-bass'], drain: { warmth: 1.2 } },
  santa: { role: 'visitor', friends: ['choir-lead', 'grandpa'], drain: { warmth: 0.8, rest: 1.0 } },
  'carol-walker': { role: 'visitor', roams: true, friends: ['organ-grinder', 'pavilion-tea', 'hall-sweeper'], drain: { warmth: 1.4, rest: 1.3, company: 1.0 } },
  'hall-sweeper': { role: 'visitor', roams: true, prop: 'broom', friends: ['carol-walker', 'hall-keeper', 'visitor-fitz'], drain: { rest: 1.5, warmth: 1.0 } },
  'hall-keeper': { role: 'staff', friends: ['hall-sweeper', 'pavilion-tea', 'tea-sachiko', 'hut-gus'], drain: { company: 1.2, rest: 1.0 } },
  'pavilion-tea': { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'spiced chai' }, friends: ['fir-seller', 'carol-walker', 'hall-keeper'], drain: { company: 1.2 } },

  // ---- visitors: arrive through a gate, leave again ----
  'visitor-hollis': { role: 'visitor', roams: true, friends: ['visitor-aiko', 'visitor-fitz', 'visitor-jun'], drain: { fun: 1.3, food: 1.2, warmth: 1.0 }, crossStrip: ['oden', 'shrine', 'ema', 'tea-sip'] },
  'visitor-aiko': { role: 'visitor', roams: true, friends: ['visitor-hollis', 'visitor-saki', 'visitor-odette'], drain: { fun: 1.2, warmth: 1.2, company: 0.8 }, crossStrip: ['mulled-wine', 'gingerbread', 'chestnuts', 'pub-fire'] },
  'visitor-dev': { role: 'visitor', roams: true, friends: ['visitor-jun', 'visitor-saki', 'visitor-fitz'], drain: { rest: 1.6, food: 1.4, warmth: 1.1 }, crossStrip: ['pub-pint', 'pub-fire', 'konbini-oden', 'mulled-cider'] },
  'visitor-odette': { role: 'visitor', roams: true, friends: ['visitor-ben', 'visitor-aiko', 'visitor-fitz'], drain: { warmth: 1.3, rest: 1.2, food: 1.0 } },
  'visitor-ben': { role: 'kid', roams: true, friends: ['visitor-odette', 'visitor-saki', 'visitor-jun'], drain: { fun: 2.0, food: 1.5, rest: 0.6 }, crossStrip: ['gingerbread', 'chestnuts', 'pond'] },
  'visitor-fitz': { role: 'visitor', roams: true, friends: ['visitor-hollis', 'visitor-odette', 'visitor-dev', 'hall-sweeper'], drain: { rest: 1.7, warmth: 1.3, fun: 0.7 } },
  'visitor-saki': { role: 'visitor', roams: true, friends: ['visitor-aiko', 'visitor-dev', 'visitor-ben'], drain: { food: 1.5, fun: 1.2, rest: 1.0 }, crossStrip: ['pub-fire', 'mulled-wine', 'gingerbread'] },
  'visitor-jun': { role: 'visitor', roams: true, friends: ['visitor-hollis', 'visitor-dev', 'visitor-ben'], drain: { food: 1.4, warmth: 1.2, fun: 1.0 }, crossStrip: ['chestnuts', 'mulled-cider', 'oden'] },
  // group vignettes: a skating trio on the rink and a queue at the Nakamise taiyaki yatai
  'skater-ravi': { role: 'visitor', friends: ['skater-noor', 'skater-pip', 'skater-mei'], drain: { fun: 0.5, food: 1.3, rest: 1.1 } },
  'skater-noor': { role: 'visitor', friends: ['skater-ravi', 'skater-pip', 'skater-oskar'], drain: { fun: 0.6, warmth: 1.2, company: 1.0 } },
  'skater-pip': { role: 'kid', friends: ['skater-ravi', 'skater-noor'], drain: { fun: 0.7, food: 1.5, warmth: 1.1 } },
  'queue-aiko': { role: 'visitor', friends: ['queue-sota', 'queue-mina', 'browse-kenji'], drain: { food: 1.6, warmth: 1.1, company: 0.8 } },
  'queue-sota': { role: 'visitor', friends: ['queue-aiko', 'queue-mina', 'browse-yui'], drain: { food: 1.5, warmth: 1.3, fun: 0.9 } },
  'skater-mei': { role: 'visitor', friends: ['skater-oskar', 'skater-ravi'], drain: { fun: 0.6, warmth: 1.2, company: 1.0 } },
  'skater-oskar': { role: 'visitor', friends: ['skater-mei', 'skater-noor'], drain: { fun: 0.5, food: 1.3, rest: 1.1 } },
  'chalet-dora': { role: 'visitor', roams: true, friends: ['chalet-leo', 'scarves'], drain: { food: 1.4, warmth: 1.0, company: 0.9 } },
  'chalet-leo': { role: 'visitor', roams: true, friends: ['chalet-dora', 'mulled-cider'], drain: { food: 1.2, fun: 1.1, rest: 0.9 } },
  'browse-kenji': { role: 'visitor', friends: ['browse-yui', 'queue-aiko'], drain: { food: 1.6, warmth: 1.0, fun: 0.8 } },
  'browse-yui': { role: 'visitor', friends: ['browse-kenji', 'queue-sota'], drain: { food: 1.5, company: 1.0, warmth: 1.1 } },
  'queue-mina': { role: 'kid', friends: ['queue-aiko', 'queue-sota'], drain: { food: 1.7, fun: 1.2, warmth: 1.0 } },
  // shopkeepers of every stall, generated with their NPCs (characters/staffData.ts)
  // ---- Riverside ----
  'bridge-fergus': { role: 'visitor', friends: ['bridge-nell', 'promenade-kofi'], drain: { rest: 0.7, company: 1.2 } },
  'bridge-nell': { role: 'kid', roams: true, homebody: 14, friends: ['bridge-fergus', 'promenade-bess', 'promenade-otis'], drain: { fun: 1.6 } },
  'promenade-isolde': { role: 'visitor', friends: ['promenade-bess', 'promenade-kofi'], drain: { warmth: 1.2, fun: 0.6 } },
  'star-henrik': { role: 'visitor', roams: true, homebody: 9, friends: ['star-lumi', 'promenade-otis'], drain: { warmth: 1.3, company: 0.8 } },
  'star-lumi': { role: 'visitor', roams: true, homebody: 14, friends: ['star-henrik', 'promenade-bess'], drain: { food: 1.2, fun: 0.9 } },
  'promenade-otis': { role: 'kid', roams: true, homebody: 16, friends: ['star-henrik', 'bridge-nell'], drain: { fun: 1.6, rest: 0.8 } },
  'promenade-bess': { role: 'visitor', roams: true, homebody: 16, friends: ['promenade-isolde', 'bridge-nell', 'star-lumi'], drain: { rest: 1.4, company: 1.1 } },
  'promenade-kofi': { role: 'visitor', roams: true, friends: ['bridge-fergus', 'promenade-isolde'], drain: { food: 1.4, rest: 0.6 } },

  // ---- far south: the Christmas Grove ----
  'gv-noelle': { role: 'kid', roams: true, homebody: 26, friends: ['gv-kasper', 'gv-mila'], drain: { fun: 1.8, food: 1.3, warmth: 1.0 } },
  'gv-kasper': { role: 'kid', roams: true, homebody: 26, friends: ['gv-noelle', 'gv-mila', 'gv-keeper'], drain: { fun: 1.8, food: 1.5, warmth: 1.0 } },
  'gv-mila': { role: 'kid', roams: true, homebody: 26, friends: ['gv-bastian', 'gv-noelle', 'gv-kasper'], drain: { fun: 1.4, food: 1.2, warmth: 1.1 } },
  'gv-bastian': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-mila', 'gv-punch'], drain: { food: 1.2, warmth: 1.1, rest: 1.0 } },
  'gv-margit': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-aksel', 'gv-emil', 'gv-cantor'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'gv-aksel': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-margit', 'gv-emil', 'gv-keeper'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'gv-amara': { role: 'visitor', friends: ['gv-ginger', 'gv-yara'], drain: { warmth: 0.8, company: 0.5 } },
  'gv-jun': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-signe', 'gv-yara'], drain: { fun: 1.2, food: 1.2, warmth: 1.1 } },
  'gv-signe': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-jun', 'gv-cantor'], drain: { warmth: 1.3, fun: 1.0, food: 1.0 } },
  'gv-yara': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-jun', 'gv-amara', 'gv-emil'], drain: { food: 1.2, fun: 1.1, company: 1.1 } },
  'gv-emil': { role: 'visitor', roams: true, homebody: 26, friends: ['gv-margit', 'gv-aksel', 'gv-yara', 'gv-ginger'], drain: { rest: 1.5, food: 1.2, company: 1.2 } },
  'gv-cantor': { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['gv-tenor', 'gv-margit', 'gv-signe'], drain: { warmth: 1.1, food: 1.0 } },
  'gv-tenor': { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['gv-cantor', 'gv-punch'], drain: { warmth: 1.1, food: 1.2 } },
  'gv-keeper': { role: 'staff', prop: 'broom', friends: ['gv-aksel', 'gv-kasper', 'gv-punch'], drain: { company: 1.1, warmth: 0.9 } },
  'gv-punch': { role: 'vendor', prop: 'ladle', sells: { item: 'cup', need: 'warmth', what: 'a mug of hot punch' }, friends: ['gv-ginger', 'gv-keeper', 'gv-tenor', 'gv-bastian'], drain: { company: 1.1, rest: 1.1 } },
  'gv-ginger': { role: 'vendor', sells: { item: 'bun', need: 'food', what: 'a gingerbread heart' }, friends: ['gv-punch', 'gv-amara', 'gv-emil'], drain: { company: 1.1, rest: 1.1 } },
  'tn-piret': { role: 'vendor', sells: { item: 'bun', need: 'food', what: 'a marzipan hedgehog' }, friends: ['tn-jaak'], drain: { company: 1.1, rest: 1.1 } },
  'tn-jaak': { role: 'visitor', roams: true, homebody: 26, friends: ['tn-piret'], drain: { rest: 1.3, warmth: 1.1, food: 1.2 } },

  ...STAFF_PEOPLE,
}

/** People who walk to a spot in a phase and talk. Spots are open hallway floor, away from idle people and performers. */
export const MEETINGS: readonly Meeting[] = [
  { id: 'bench-chat', who: ['salaryman', 'pub-regular'], phase: 0, x: -2.6, z: 17.8 },
  { id: 'statue-walk', who: ['stroller-ken', 'stroller-nan'], phase: 0, x: 2.6, z: 3.4 },
  { id: 'patrol-pair', who: ['bobby', 'cab-driver'], phase: 1, x: 2.4, z: 20.6 },
  { id: 'recorder-chat', who: ['stroller-mia', 'market-kid'], phase: 1, x: -2.6, z: 22.0 },
  { id: 'lost-friends', who: ['waiting', 'stroller-mia'], phase: 2, x: -2.8, z: -5.8 },
]

const at = ({ x, z }: { x: number; z: number }) => ({ x, z })

export const STORIES: readonly Story[] = [
  {
    id: 'grove-present',
    item: 'gift',
    steps: [
      { phase: 0, kind: 'drop', actor: 'gv-bastian', ...at(groveSpot(118, 11)), line: 'If I leave it here by the tree, she will think the tree brought it.' },
      { phase: 1, kind: 'pickup', actor: 'gv-bastian', ...at(groveSpot(118, 11)), line: 'Still here. Nobody has shaken it but me.' },
      { phase: 1, kind: 'give', actor: 'gv-bastian', to: 'gv-mila', ...at(groveSpot(112, 11)), line: 'Mila, this one has your name on it. Merry Christmas.', reply: 'It rattles! That is the good kind.' },
    ],
  },
  {
    id: 'lost-mitten',
    item: 'mitten',
    steps: [
      { phase: 0, kind: 'drop', actor: 'market-kid', x: 19.2, z: 5.2, line: 'Oh no, my mitten has gone for a walk by itself.' },
      { phase: 1, kind: 'pickup', actor: 'bobby', x: 19.2, z: 5.2, line: 'A small red mitten. Somebody will be missing this one.' },
      { phase: 2, kind: 'give', actor: 'bobby', to: 'market-kid', x: -2.4, z: 19.5, line: 'Is this yours, young man? Found it by the pond.', reply: 'My mitten! Thank you, constable. It was getting lonely.' },
    ],
  },
  {
    id: 'london-letter',
    item: 'letter',
    steps: [
      { phase: 0, kind: 'drop', actor: 'waiting', x: 2.4, z: 20.6, line: 'My letter to Tokyo. I will leave it here for luck.' },
      { phase: 1, kind: 'pickup', actor: 'stroller-mia', x: 2.4, z: 20.6, line: 'A letter, stamped with a snowflake. It looks like it is going far.' },
      { phase: 2, kind: 'give', actor: 'stroller-mia', to: 'cocoa-guest', x: 2.6, z: 3.4, line: 'This came all the way from London. It has your name on it.', reply: 'From Sofie! She always writes in purple ink. Thank you.' },
    ],
  },
  {
    id: 'cottage-parcel',
    item: 'gift',
    steps: [
      { phase: 0, kind: 'drop', actor: 'cottage-traveller', x: -2.6, z: 22.0, line: 'One parcel, wrapped. I will let the lane find it.' },
      { phase: 1, kind: 'pickup', actor: 'konbini-shopper', x: -2.6, z: 22.0, line: 'A little gift, with a ribbon. This cannot be for me. Can it?' },
      { phase: 2, kind: 'give', actor: 'konbini-shopper', to: 'sando-kid', x: 2.8, z: -5.2, line: 'A parcel from the London cottage, with a ribbon. I think it is yours.', reply: 'A present! For me? Oh, I will not tell Mama.' },
    ],
  },
]
