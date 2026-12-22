import type { Meeting, Person, Story, Talk } from './types'
import { STAFF_PEOPLE } from '../characters/staffData'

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
  zdenka: { role: 'visitor', roams: true, homebody: 16, friends: ['honza', 'bara', 'eliska', 'milos'], drain: { rest: 1.4, warmth: 1.1, company: 1.0 } },
  honza: { role: 'visitor', roams: true, homebody: 12, friends: ['eliska', 'zdenka', 'pg-clerk'], drain: { fun: 1.2, food: 1.2, rest: 1.1 } },
  bara: { role: 'kid', roams: true, friends: ['milos', 'zdenka', 'eliska'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },
  milos: { role: 'visitor', roams: true, homebody: 8, friends: ['bara', 'zdenka'], drain: { rest: 1.3, warmth: 1.2, company: 1.0 } },
  eliska: { role: 'visitor', roams: true, friends: ['honza', 'zdenka', 'bara', 'pg-visitor'], drain: { food: 1.5, fun: 1.1, warmth: 1.0 } },

  // ---- south-east: Vienna ----
  'vn-anton': { role: 'performer', plays: 'sing', prop: 'songbook', friends: ['vn-liesl', 'vn-poldi', 'vn-resi'], drain: { warmth: 1.1, food: 1.2 } },
  'vn-liesl': { role: 'visitor', friends: ['vn-anton', 'vn-poldi'], drain: { fun: 0.5, food: 1.3, rest: 1.1 } },
  'vn-resi': { role: 'visitor', roams: true, homebody: 16, friends: ['vn-anton', 'vn-hiro', 'vn-poldi', 'vn-clerk'], drain: { rest: 1.4, warmth: 1.2, company: 1.0 } },
  'vn-hiro': { role: 'visitor', roams: true, homebody: 14, friends: ['vn-resi', 'vn-poldi', 'vn-guest'], drain: { fun: 1.2, food: 1.4, rest: 1.0 } },
  'vn-poldi': { role: 'kid', roams: true, friends: ['vn-liesl', 'vn-anton', 'vn-resi', 'vn-hiro'], drain: { fun: 1.8, food: 1.4, warmth: 1.0 } },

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
  ...STAFF_PEOPLE,
}

export const TALKS: readonly Talk[] = [
  { who: ['pub-marge', 'pub-regular'], kind: 'chat', lines: [
    [0, 'Stan, that is the same story as Tuesday, and it has grown a horse.'],
    [1, 'It improves with age, Marge. Like me.'],
    [0, 'Like vinegar, you mean. Move your elbow, you are in the crisps.'],
    [1, 'Fair. A pint says the horse was real.'],
  ] },
  { who: ['izakaya-daisuke', 'izakaya-master'], kind: 'chat', lines: [
    [0, 'Masaru, the chicken skin tonight. Whatever you did, do it forever.'],
    [1, 'A little more salt, a little less talking. Thank you, Daisuke.'],
    [0, 'I am a customer. Talking is part of the price.'],
    [1, 'Then the next cup is on the house, to keep it short.'],
  ] },
  { who: ['cottage-nils', 'cottage-baker'], kind: 'chat', lines: [
    [0, 'Edith, I counted nine gingerbread men. There were ten this morning.'],
    [1, 'The cat has been very busy, Nils. Very, very busy.'],
    [0, 'The cat has crumbs on his whiskers and on mine.'],
    [1, 'Then we are all guilty. Take two, and say nothing.'],
  ] },
  { who: ['stork-child', 'mamie-odile'], kind: 'chat', lines: [
    [0, 'Mamie, the stork put one foot up. Is she cold, or is she showing off?'],
    [1, 'Both, Lotte. Storks do everything on one leg, even worrying.'],
    [0, 'I will wave. If she waves back I get a bretzel.'],
    [1, 'Then I hope she is feeling polite. Mind the ice, it is the canal.'],
  ] },
  { who: ['tourist-ines', 'tourist-paul'], kind: 'chat', lines: [
    [0, 'Paul, you have photographed the same spire nine times.'],
    [1, 'It is a different spire each time. The light moves, Ines.'],
    [0, 'The light moves, and your tarte flambee is getting cold.'],
    [1, 'Cold tarte flambee is a crime. Lead on.'],
  ] },
  { who: ['christkind', 'kunigunde'], kind: 'chat', lines: [
    [0, 'Kunigunde, is the crown crooked? Tell me honestly, the whole square will see.'],
    [1, 'Straight as a roof beam, Christkind. Take a lebkuchen, you have a long prologue ahead.'],
    [0, 'Ginger and honey, and I am ready for the balcony.'],
    [1, 'Mind the third step. It has been waiting for an angel since 1952.'],
  ] },
  { who: ['fritzi', 'kunigunde'], kind: 'chat', lines: [
    [0, 'Frau Kunigunde, the golden ring turned twice. I counted.'],
    [1, 'Then one more turn, Fritzi. Wishes like company, and so do lebkuchen.'],
    [0, 'Can the wish be a very big gingerbread heart?'],
    [1, 'It can, if you carry it flat. Flat, like a promise.'],
  ] },
  { who: ['tourist-theo', 'tourist-mei'], kind: 'chat', lines: [
    [0, 'Mei, the Maenleinlaufen at noon. Seven electors walking in a circle round an emperor.'],
    [1, 'It is evening, Theo. The emperor has gone home, and I want sausages.'],
    [0, 'Three in a roll is the local rule. I read it on the sign.'],
    [1, 'Then lead on. The castle can wait until the mustard is finished.'],
  ] },
  { who: ['honza', 'eliska'], kind: 'chat', lines: [
    [0, 'Eliska, look up. The little windows above the dial are about to open.'],
    [1, 'Honza, that is the third time you have said it, and the third time they were closed.'],
    [0, 'The hour has not struck yet. Patience is the whole attraction.'],
    [1, 'Then patience can have a klobasa while it waits.'],
  ] },
  { who: ['bara', 'milos'], kind: 'chat', lines: [
    [0, 'Pan Milos, the lamb followed me to the fence and then pretended she had not.'],
    [1, 'That is a sheep for you, Bara. She follows the whole flock, and takes the credit for the lead.'],
    [0, 'Can I give her the apple this time?'],
    [1, 'Flat hand, like a plate. Fingers tucked away, and she will be a gentleman about it.'],
  ] },
  { who: ['zdenka', 'honza'], kind: 'chat', lines: [
    [0, 'Honza, the tower is not going anywhere. Your trdelnik is, if you let it cool.'],
    [1, 'Zdenka, I am studying the Astronomical Clock. It shows twelve different kinds of time at once.'],
    [0, 'And I show one kind, warm. It has never been wrong.'],
    [1, 'Fair. Cinnamon, please.'],
  ] },
  // ---------------- friends: chat ----------------
  { who: ['skater', 'skater-elsie'], kind: 'chat', lines: [
    [0, 'Elsie, you are gripping my sleeve so hard it has gone out of shape.'],
    [1, 'It is a very good sleeve. It would be rude to let go.'],
    [0, 'Corner coming up. Knees soft, eyes forward.'],
    [1, 'Eyes shut is more fun. Oh! That was a wobble. A tasteful wobble.'],
    [0, 'Mince pie after this lap. Loser buys.'],
  ] },
  { who: ['skater-ravi', 'skater-noor'], kind: 'chat', lines: [
    [0, 'Noor, you cut the corner again. I saw that.'],
    [1, 'It was a shortcut. The ice is shared, Ravi.'],
    [0, 'Tansy is catching up. Slow down so she can hold on.'],
    [1, 'Fine. Heron on the left, hummingbird on the right.'],
  ] },
  { who: ['skater-mei', 'skater-oskar'], kind: 'chat', lines: [
    [0, 'Oskar, you crossed my ring again. Diagonals go on the outside.'],
    [1, 'The ice has no outside. It is a very democratic surface.'],
    [0, 'Then democratically move over. Ravi is coming round the boards.'],
    [1, 'Fine. One more diagonal and I retire undefeated.'],
  ] },
  { who: ['chalet-dora', 'chalet-leo'], kind: 'chat', lines: [
    [0, 'Leo, you have walked this aisle three times without buying anything.'],
    [1, 'Research. The fudge chalet is winning on smell alone.'],
    [0, 'Then fudge it is. Scarf stall next, my ears are going numb.'],
    [1, 'Lead on. I will carry the bags and the opinions.'],
  ] },
  { who: ['browse-kenji', 'browse-yui'], kind: 'chat', lines: [
    [0, 'Yui, I have decided. Yakitori. No, wait, takoyaki.'],
    [1, 'Get both. The lane is only this long once an evening.'],
    [0, 'Wise. You take the oden, I take the skewers, we trade halfway.'],
    [1, 'Deal. Careful with the sauce, that is my good scarf.'],
  ] },
  { who: ['queue-aiko', 'queue-sota'], kind: 'chat', lines: [
    [0, 'Two more and we are at the counter. Stay in line, Shota.'],
    [1, 'I am not leaving. I can feel my fingers again just from the smell.'],
    [0, 'Red bean for me. And a custard for Mina, she asked twice.'],
    [1, 'Then I will have one of each and call it research.'],
  ] },
  { who: ['skater', 'skate-hire'], kind: 'chat', lines: [
    [0, 'Ingrid, the left skate is a size too kind. My toes have started a rebellion.'],
    [1, 'That is the lucky pair. Lucky pairs are always a little generous.'],
    [0, 'Lucky? I fell twice in them.'],
    [1, 'And got up twice. Luck is mostly getting up, Kasper.'],
  ] },
  { who: ['skater-elsie', 'skate-hire'], kind: 'chat', lines: [
    [0, 'Ingrid, the blue skates remembered me. They did a little glide on their own.'],
    [1, 'They do that. They are lonely when nobody hires them.'],
    [0, 'Then I shall hire them every night until spring.'],
    [1, 'I shall put a pair aside, then. Two coins and a smile, as always.'],
  ] },
  { who: ['cab-driver', 'bobby'], kind: 'chat', lines: [
    [0, 'Alf, a lad asked me for Hogwarts earlier. I said it was off my route.'],
    [1, 'Ha! Mine wanted the Queen. I told him she was out, and left it there.'],
    [0, 'Cuppa later? The heater is giving up again.'],
    [1, 'Only if you whack the dashboard first. For luck.'],
    [0, 'It is always for luck, Alf.'],
  ] },
  { who: ['cottage-baker', 'cottage-traveller'], kind: 'chat', lines: [
    [0, 'Tove, there is a gingerbread man missing and a very smug cat.'],
    [1, 'I saw nothing. I was busy with ribbon.'],
    [0, 'You have a crumb on your sleeve, dear.'],
    [1, 'That is not a crumb, that is evidence of a very good evening.'],
    [0, 'Take two for the road, and wrap them better than the last.'],
  ] },
  { who: ['chestnut', 'mulled-cider'], kind: 'chat', lines: [
    [0, 'Hugo, my chestnuts smell of your cinnamon again. Half my customers sneeze.'],
    [1, 'Half of mine come for the chestnut smell. We are partners, Greta.'],
    [0, 'Partners who do not share a cut.'],
    [1, 'Swap you a cider for a bag of chestnuts. Fair?'],
    [0, 'Fair. And I get the big mug.'],
  ] },
  { who: ['couple', 'tunnel-couple'], kind: 'chat', lines: [
    [0, 'Forty winters, and Hal still reads the map upside down.'],
    [1, 'Daichi does that with the trains. We have a very scenic marriage.'],
    [0, 'Ours began under a tree, you know. A plain, dull tree.'],
    [1, 'Ours under a tunnel of lights. Dull would have been cheaper.'],
    [0, 'Cheaper is not better. Happy winter, dear.'],
  ] },
  { who: ['stroller-nan', 'stroller-ken'], kind: 'chat', lines: [
    [0, 'Ken, you have sighed four times since the bells. I counted.'],
    [1, 'It is a contented sigh, Nan. A very specific kind.'],
    [0, 'Then sigh by the cocoa hut. It sounds better with steam.'],
    [1, 'Fine. Only if you carry the lantern.'],
  ] },
  { who: ['stroller-nan', 'stroller-mia'], kind: 'chat', lines: [
    [0, 'Mia, is that a microphone in your pocket or are you pleased to see me?'],
    [1, 'Microphone, Nan. I have you ringing the hall bells on tape. Twice.'],
    [0, 'Twice, for luck. Play it back later; I want to hear how smug I sound.'],
    [1, 'Very. I shall name the track Nan Is Right.'],
  ] },
  { who: ['konbini-shopper', 'konbini-clerk'], kind: 'chat', lines: [
    [0, 'Sota, I read your whole magazine rack again. I feel a little guilty.'],
    [1, 'I know. You always put them back in the wrong order.'],
    [0, 'Perhaps I am improving the order.'],
    [1, 'Perhaps you are. There is a warm bun in the steamer for the effort.'],
  ] },
  { who: ['cocoa', 'cocoa-guest'], kind: 'chat', lines: [
    [0, 'Aoi, that is your third cup. The marshmallows are getting nervous.'],
    [1, 'Then they should have been less delicious, Bram.'],
    [0, 'A fair point. Fourth is half price, if you tell no one.'],
    [1, 'My lips are sealed. With cocoa.'],
  ] },
  { who: ['cocoa', 'elf'], kind: 'chat', lines: [
    [0, 'Pip, a lady said you sent her for the extra marshmallow.'],
    [1, 'I send everyone. It is good for business and better for morale.'],
    [0, 'Someone has to pay for the marshmallows, you know.'],
    [1, 'Then I shall send them twice as fast. Efficient, see?'],
  ] },
  { who: ['elf', 'cocoa-guest'], kind: 'chat', lines: [
    [0, 'Aoi, a family asked for the sleigh. I told them it is for looking only.'],
    [1, 'You tell everyone that. You told me that when I wanted to sit on it.'],
    [0, 'And you sat on it.'],
    [1, 'Only for a moment. It was a very nice moment, Pip.'],
  ] },
  { who: ['takoyaki', 'yakitori'], kind: 'chat', lines: [
    [0, 'Kenji, your smoke is in my takoyaki again. It tastes of tare.'],
    [1, 'Then it tastes better, Takumi. You are welcome.'],
    [0, 'I shall bill you for the flavour.'],
    [1, 'Pay me in a tray of the little octopus balls. Hot, please.'],
  ] },
  { who: ['oden', 'miko'], kind: 'chat', lines: [
    [0, 'Sakura, the daikon is ready. Take a bowl before the wishes get too heavy.'],
    [1, 'Grandmother says wishes weigh nothing. Hunger weighs a great deal.'],
    [0, 'Your grandmother is a wise woman. And a fussy eater.'],
    [1, 'She says the egg is the best part. She will never admit it.'],
  ] },
  { who: ['sando-kid', 'alley-kid'], kind: 'chat', lines: [
    [0, 'Hana, I can do a taiko beat on the lantern pole. Listen. Dum, dum, dum.'],
    [1, 'That is a very quiet taiko, Yuki. Mine goes ba-DUM.'],
    [0, 'Then let us do it together at the torii. Shopkeepers will not mind.'],
    [1, 'They will mind a bit. But they will also smile.'],
  ] },
  { who: ['market-kid', 'kid'], kind: 'chat', lines: [
    [0, 'Pim, I counted ninety-three flags. One was upside down.'],
    [1, 'Which one? I want to turn it round and be a hero.'],
    [0, 'The one by the tall lamp. Third from the left, no, right.'],
    [1, 'Race you. Winner gets the first candy cane.'],
  ] },
  { who: ['market-kid', 'hall-kid'], kind: 'chat', lines: [
    [0, 'Poppy, I have a theory. The big tree is where all the snow goes.'],
    [1, 'Wim, that is a good theory. I have another: the hedge is hiding a dragon.'],
    [0, 'A very small dragon. Probably shy.'],
    [1, 'Let us bring it a biscuit later. A ginger one.'],
  ] },
  { who: ['grandpa', 'stroller-nan'], kind: 'chat', lines: [
    [0, 'Nan, Brenda has told the others that you are all right. High praise.'],
    [1, 'That is the nicest thing a pigeon has ever said about me, Olaf.'],
    [0, 'Sit a moment. The crumbs are free and the bench is warm.'],
    [1, 'Only a moment. The bells will not ring themselves.'],
  ] },
  { who: ['pub-landlord', 'pub-regular'], kind: 'chat', lines: [
    [0, 'Stan, that is your fourth story about the stool. I know how it ends.'],
    [1, 'It ends with me keeping the stool, Reg. It always has.'],
    [0, 'It ends with me lending the stool, you mean.'],
    [1, 'Same difference. Another pint for the fire?'],
    [0, 'On the house. Just promise me a shorter story.'],
  ] },
  { who: ['salaryman', 'pub-regular'], kind: 'chat', lines: [
    [0, 'In London do you also sit and watch the snow, or is that only Tokyo?'],
    [1, 'Only if there is a pint nearby, young man. Snow is better with a fire.'],
    [0, 'In Tokyo it is cocoa from a machine. Reliable, at least.'],
    [1, 'Reliable is underrated. I have been reliable for forty years.'],
  ] },
  { who: ['busker', 'thames-busker'], kind: 'chat', lines: [
    [0, 'Otis, the second verse of Hark the Herald. Do you know it?'],
    [1, 'I know the first verse of it three times over. That counts, surely.'],
    [0, 'Then we shall sing it three times. The lane will thank us.'],
    [1, 'Or ask us to stop. Either way, the lane will remember.'],
  ] },
  { who: ['choir-lead', 'santa'], kind: 'chat', lines: [
    [0, 'Nicholas, the choir goes on by the bandstand soon. A jingle in the second verse, please.'],
    [1, 'Winifred, one jingle, perfectly timed. I have been practising on the sleigh.'],
    [0, 'Last year it was three jingles and a sneeze.'],
    [1, 'The sneeze was the reindeer. I will speak to him.'],
  ] },
  { who: ['carol', 'busker'], kind: 'chat', lines: [
    [0, 'Benny, your guitar is a quarter-tone flat, dear. It sounds charming.'],
    [1, 'Agnes, it is meant to be flat. It is a rustic tuning.'],
    [0, 'Of course it is. Take the alto line, you are good at hiding.'],
    [1, 'Hiding is my best talent. Lead on, Agnes.'],
  ] },
  { who: ['waiting', 'thames-busker'], kind: 'chat', lines: [
    [0, 'Otis, if my friends come while you play, please do not stop. I will look busy.'],
    [1, 'Sofie, I will play a loud, dramatic chord so they know you waited.'],
    [0, 'Make it a sad one. They deserve a guilty conscience.'],
    [1, 'Minor key, slow tempo. It is what the river likes best.'],
  ] },
  // ---------------- familiar talks (unlocked after 2+ chats) ----------------
  { who: ['skater', 'skater-elsie'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Same time tomorrow, Elsie? My ankles have almost forgiven me.'],
    [1, 'Only if you let me pick the music, Kasper. And no racing the corners.'],
    [0, 'Deal. Though you are already faster than me on the turn.'],
  ] },
  { who: ['cab-driver', 'bobby'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Still out on your beat, Alf? Your nose is redder than the pillar box.'],
    [1, 'Keeping the peace, Arthur. Mostly keeping an eye on your kettle.'],
    [0, 'Kettle is always on for you, old friend.'],
  ] },
  { who: ['grandpa', 'stroller-nan'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Back again, Nan? We are becoming fixtures of the market.'],
    [1, 'The best kind of fixture, Olaf. Warm coats and good company.'],
    [0, 'I would not trade this bench for the whole city.'],
  ] },
  { who: ['stroller-nan', 'stroller-ken'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Kenji, we have walked this lane three times and still found something new.'],
    [1, 'That is the trick of a good market, Nan. It changes while you look away.'],
  ] },
  { who: null, roles: ['visitor', 'visitor'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Fancy bumping into you again! Making a proper evening of it?'],
    [1, 'Couldn’t tear myself away. The lights look even warmer now.'],
    [0, 'See you by the hall before closing, no doubt.'],
  ] },
  { who: null, roles: ['kid', 'kid'], kind: 'chat', minTalks: 2, lines: [
    [0, 'Hey! We are practically best friends by now.'],
    [1, 'Obviously! Same team if another snowball fight starts.'],
  ] },
  { who: ['cab-driver', 'pub-regular'], kind: 'chat', lines: [
    [0, 'Stan, the fare I took tonight tipped me in toffees. Seven toffees.'],
    [1, 'Seven! That is a fortune, Dennis. Share one with the landlord.'],
    [0, 'Never. The landlord has pies, I have toffees. We trade.'],
    [1, 'Then trade me one, and I shall tell you where I hid the good stool.'],
  ] },
  { who: ['scarves', 'bus-cafe'], kind: 'chat', lines: [
    [0, 'Doreen, I knitted a hat in the shape of your old bus. Two small windows.'],
    [1, 'Mireille, I shall wear it behind the counter. Customers will think I have lost my mind.'],
    [0, 'They will think you have gained a very nice hat.'],
    [1, 'Then it is settled. Pass the knitting, I will warm it on the kettle.'],
  ] },
  { who: ['izakaya-master', 'alley-kid'], kind: 'chat', lines: [
    [0, 'Hana, do not drum on my counter. The sake cups are nervous.'],
    [1, 'I drum very softly, Masaru. Like snow on a lantern.'],
    [0, 'Then drum on the lantern. It will thank you with a flicker.'],
    [1, 'I will, and I will bring you a sugar plum for the wife.'],
  ] },
  { who: ['porter', 'hall-kid'], kind: 'chat', lines: [
    [0, 'Mind the wheels, Poppy. This cart has right of way and a very squeaky temper.'],
    [1, 'Tam, may I ride on the crates? Only to the lamp.'],
    [0, 'Only if the crates agree. They are very strict about passengers.'],
    [1, 'I shall ask them nicely and bribe them with a biscuit.'],
  ] },
  { who: ['stroller-ken', 'salaryman'], kind: 'chat', lines: [
    [0, 'Shinji, is that a report in your bag or a very large rice cracker?'],
    [1, 'Both, Ken. I am marking one with the other.'],
    [0, 'Tonight the cracker wins. The report can wait.'],
    [1, 'The report has been waiting since Tuesday. It is very patient.'],
  ] },
  { who: ['star-operator', 'stroller-mia'], kind: 'chat', lines: [
    [0, 'Mia, the Star Flyer makes a lovely creak at the top. Want it on tape?'],
    [1, 'Ren, you have just made my night. The creak and the screams, please.'],
    [0, 'The screams are free. I only charge for the creak.'],
    [1, 'Deal. I will pay you in one very good pigeon sound.'],
  ] },

  // ---------------- lawn and bench regulars ----------------
  { who: ['roaster-percy', 'lawn-ivy'], kind: 'chat', lines: [
    [0, 'Ivy, a hot chestnut for the sketching hand. Cold fingers draw wobbly sledges.'],
    [1, 'Percy, my sledges are only wobbly because the lamp keeps flickering.'],
    [0, 'Blame the lamp, never the artist. That is the first rule of the lane.'],
    [1, 'Then I shall draw it a very small, very flattering halo.'],
  ] },
  { who: ['tea-bench-ume', 'jizo-haru'], kind: 'chat', lines: [
    [0, 'Haru, did you bow to the jizo again? Their bibs look newly knitted.'],
    [1, 'Ume, somebody ties a fresh knot every winter. I would love to meet them.'],
    [0, 'They do not wait around. They leave tea and a very neat bow.'],
    [1, 'Then I shall leave the bench to you and keep watch for the knitter.'],
  ] },
  { who: ['sledge-wren', 'lawn-ivy'], kind: 'chat', lines: [
    [0, 'Ivy, do you draw the sledges with the ropes on? The rope is my favourite bit.'],
    [1, 'Wren, a sledge without its rope is a sad plank. I always draw the rope.'],
    [0, 'Then draw mine with the clay stripe, and put me in the corner holding it.'],
    [1, 'Agreed. You can pose, but only if you promise not to wobble.'],
  ] },
  { who: ['bamboo-kaito', 'jizo-haru'], kind: 'chat', lines: [
    [0, 'Haru, I counted the stepping stones on the lawn. Five, and one is secretly a crate.'],
    [1, 'Kaito, the crate is the sixth. It hides in the snow and pretends.'],
    [0, 'Then the path is longer than it looks. I am keeping that fact.'],
  ] },
  { who: ['lantern-nori', 'tea-bench-ume'], kind: 'chat', lines: [
    [0, 'Ume, both lanterns by the jizo are lit tonight. Somebody trimmed the wicks.'],
    [1, 'Nori, the lantern light and a hot cup is all a bench ever asks for.'],
  ] },
  { who: ['lawn-ivy', 'cottage-baker'], kind: 'chat', lines: [
    [0, 'Your gingerbread house window made it into my sketchbook, with the icing.'],
    [1, 'Ivy, draw me a second chimney and I will bake you one to match.'],
  ] },
  { who: ['jizo-haru', 'stroller-ken'], kind: 'chat', lines: [
    [0, 'Ken, stand here a minute. The lawn looks like a snow globe from this strip.'],
    [1, 'Haru, that is the first quiet view I have found all week. I am staying put.'],
  ] },

  // ---------------- new residents and visitors ----------------
  { who: ['organ-grinder', 'fir-seller'], kind: 'chat', lines: [
    [0, 'Maud, the organ has sneezed. I think it caught a cold from your firs.'],
    [1, 'Firs do not give colds, Barnaby. They give needles, and strong opinions.'],
    [0, 'Then it has opinions about carols too. It refuses the fifth verse.'],
    [1, 'Wise organ. Nobody knows the fifth verse.'],
  ] },
  { who: ['carol-walker', 'pavilion-tea'], kind: 'chat', lines: [
    [0, 'Priya, one chai, and may I stand under your canopy while it steeps?'],
    [1, 'Winnie, you may stand under it all evening. The tea is on the house, the stories cost extra.'],
    [0, 'I have a story about a goose. It is mostly true.'],
    [1, 'Then sit, sit. The goose goes well with cloves.'],
  ] },
  { who: ['hall-sweeper', 'hall-keeper'], kind: 'chat', lines: [
    [0, 'Bertie, I swept the plaza clean and it snowed straight onto it. Rude.'],
    [1, 'It is the snow that is polite, Cosmo. It tidies up everything but you.'],
    [0, 'One day I shall sweep so well the snow gives up.'],
    [1, 'Then I shall light the lamps in its honour.'],
  ] },
  { who: ['visitor-hollis', 'visitor-aiko'], kind: 'chat', lines: [
    [0, 'Aiko, hold the map. No, the other way up. There. Wonderful.'],
    [1, 'It says we are standing in a river. I do not think that is right.'],
    [0, 'The river is up there. We are in the lovely bit.'],
    [1, 'Then I shall trust the lovely bit and ignore the map.'],
  ] },
  { who: ['visitor-odette', 'visitor-ben'], kind: 'chat', lines: [
    [0, 'Ben, one more look at the wheel and then cocoa. Hold my hand, please.'],
    [1, 'Mum, a snowflake landed on my eyelash. Is that good luck?'],
    [0, 'It is a very small wish. Make it before it melts.'],
    [1, 'Done. I wished for a second cocoa.'],
  ] },
  { who: ['visitor-dev', 'visitor-jun'], kind: 'chat', lines: [
    [0, 'Jun, you look like you have walked a hundred miles with a parcel on your back.'],
    [1, 'Only seven. The last one is the long one, and it is mostly stairs.'],
    [0, 'I have the last bus in half an hour. Share a hot can with me first.'],
    [1, 'Half a can. Then I run.'],
  ] },
  { who: ['visitor-fitz', 'visitor-odette'], kind: 'chat', lines: [
    [0, 'Odette, that holly by the bench wants a trim. I shall pretend I did not see it.'],
    [1, 'Fitz, you say that about every hedge in London. Come and have a cocoa.'],
    [0, 'A cocoa and a quiet look at the lamps. Then I go home.'],
    [1, 'Home before midnight. That is the rule.'],
  ] },
  { who: ['visitor-saki', 'visitor-aiko'], kind: 'chat', lines: [
    [0, 'Aiko, you are the first person who did not ask if I am studying.'],
    [1, 'I assume you are. And procrastinating beautifully, with a scarf.'],
    [0, 'Beautifully is a high bar. I shall try my best.'],
    [1, 'Take a lantern with you for the trip home.'],
  ] },
  { who: ['visitor-jun', 'visitor-ben'], kind: 'chat', lines: [
    [0, 'Little one, can you point me to the chalet with the knitted hats?'],
    [1, 'That one! With the pom-poms. I counted forty-one.'],
    [0, 'Forty-one. I shall tell them the number. They will be thrilled.'],
    [1, 'Say I counted. I would like a hat tip.'],
  ] },

  // ---------------- residents of the walk-in buildings ----------------
  { who: ['bus-cafe', 'bus-kid'], kind: 'chat', lines: [
    [0, 'Dot, the marshmallows go in the cups, not in your pockets.'],
    [1, 'They are for emergencies, Doreen. The cold is an emergency.'],
    [0, 'Then one emergency marshmallow, and the rest go back in the jar.'],
    [1, 'Deal. I will guard the jar with my life and my mittens.'],
  ] },
  { who: ['miko', 'shrine-priest'], kind: 'chat', lines: [
    [0, 'Tadashi, the snow keeps landing on the offering box. Shall I sweep it again?'],
    [1, 'Leave a little. Snow on the box is a blessing the spirits sent themselves.'],
    [0, 'Then I will sweep only the steps, and the box can keep its hat.'],
    [1, 'A sensible compromise, Sakura. The kami approve of compromise.'],
  ] },
  { who: ['hut-stoker', 'hut-gus'], kind: 'chat', lines: [
    [0, 'Gus, the stove is hungry again. Two more logs and it will purr.'],
    [1, 'Ole, you said that an hour ago. The woodpile has opinions.'],
    [0, 'Then one log, and I will whisper the second one in.'],
    [1, 'Whisper quietly. Astrid is dozing on the bench.'],
  ] },
  { who: ['sb-verger', 'sb-pilgrim'], kind: 'chat', lines: [
    [0, 'Clemence, mind the candle rack. The drips freeze before they reach the floor.'],
    [1, 'Fabrice, I am only lighting one. For the stork, in case she is cold.'],
    [0, 'The stork has a warmer chimney than this nave. But the candle is welcome.'],
    [1, 'Then I will light a second one, for the chimney.'],
  ] },
  { who: ['sb-margaux', 'sb-jules'], kind: 'chat', lines: [
    [0, 'Jules, you have a bredele crumb on your moustache. The left side.'],
    [1, 'It is a reserve, Margaux. A man should never walk this market without provisions.'],
    [0, 'And the vin chaud is nearly gone. Same chalet again before the clock strikes?'],
    [1, 'Same chalet, same cinnamon, and a bag for Minou to share with the storks.'],
  ] },
  { who: ['sb-dario', 'sb-wen'], kind: 'chat', lines: [
    [0, 'Wen, is that the cathedral clock or a very polite bell?'],
    [1, 'Both. The little figures come out at half past noon, but the bell never stops caring.'],
    [0, 'Then we will come back tomorrow. And have another flammekueche in the meantime.'],
    [1, 'Folded once, with the fingers. The stallholder showed me, and I will not forget.'],
  ] },
  { who: ['sb-etienne', 'sb-odon'], kind: 'chat', lines: [
    [0, 'Odon, that star at the top is leaning. I am almost sure of it.'],
    [1, 'It has leaned since 1984, Etienne. The tree has simply grown used to it.'],
    [0, 'Then I will lean too. A little. For the photograph.'],
    [1, 'Lean towards the tarte flambee cart, and we shall both be happier.'],
  ] },
  { who: ['sb-viviane', 'sb-bruno'], kind: 'chat', lines: [
    [0, 'Bruno, the Riesling is warm in my hands and the square smells of cloves.'],
    [1, 'It smells of cloves and burnt sugar. The roasted almonds are two chalets down.'],
    [0, 'Then we pace ourselves. The wine, the almonds, then the tarte flambee.'],
    [1, 'In that order, and not one sip faster.'],
  ] },
  { who: ['sb-hansel', 'mamie-odile'], kind: 'chat', lines: [
    [0, 'Odile, she put the other foot up. That is a sign of snow before morning.'],
    [1, 'Hansel, storks have called the snow in Alsace for four hundred years. Never wrong.'],
    [0, 'Not once. Unlike the radio, which has been wrong all week.'],
    [1, 'Then we trust the stork and carry an extra scarf.'],
  ] },
  { who: ['sb-minou', 'sb-jules'], kind: 'chat', lines: [
    [0, 'Papi, I rang the bell on the wooden stork and nobody noticed.'],
    [1, 'Minou, a stork with a bell and a child who rings it. A very old Alsace tradition.'],
    [0, 'Can I have one bredele now, the star one?'],
    [1, 'One star, and the rest wait for supper. I will pretend I did not see the second.'],
  ] },
  { who: ['nb-gustl', 'nb-irmgard'], kind: 'chat', lines: [
    [0, 'Irmgard, the gold ring is warm from all the hands. I think that is the real wish.'],
    [1, 'Gerhard, if it were that easy I would have hung a mug of Gluehwein on it years ago.'],
    [0, 'Then we turn it together, once each, and keep the wishes secret.'],
    [1, 'Mine is for snow on the castle roof. Yours I will guess by the time you are home.'],
  ] },
  { who: ['nb-burkhard', 'nb-mathilde'], kind: 'chat', lines: [
    [0, 'Mathilde, step left and the angel on the balcony fits in the frame with the gable.'],
    [1, 'Burkhard, step left yourself, you are in front of the clock.'],
    [0, 'A guide is always in front of the clock. It is in the contract.'],
    [1, 'Then I will photograph the contract. After the sausages, please.'],
  ] },
  { who: ['nb-anselm', 'nb-leni'], kind: 'chat', lines: [
    [0, 'Leni, I have named him Herr Pflaume. He has a walnut face and the look of a banker.'],
    [1, 'Anselm, he will sit beside the Lebkuchen heart on my shelf and judge us both.'],
    [0, 'Then we should buy a second one, for balance.'],
    [1, 'Balance is a Rostbratwurst in each hand. Come on, the queue is moving.'],
  ] },
  { who: ['nb-hedwig', 'nb-wolfram'], kind: 'chat', lines: [
    [0, 'Wolfram, the whole Hauptmarkt is lit and the fountain looks like a gilded candle.'],
    [1, 'Hedwig, the castle looks down on it like a very patient grandmother.'],
    [0, 'And the Christkind waves from the balcony. Everyone pretends not to be moved.'],
    [1, 'I am moved. I will blame the Gluehwein if anybody asks.'],
  ] },
  { who: ['nb-pepi', 'fritzi'], kind: 'chat', lines: [
    [0, 'Fritzi, I turned the golden ring and my wish is a secret. A very large secret.'],
    [1, 'Pepi, mine is also a secret. It involves a Lebkuchen the size of a door.'],
    [0, 'Then we both wish for the same thing and the ring will be confused.'],
    [1, 'Rings are never confused. They are only waiting for the evening.'],
  ] },
  { who: ['nb-magnus', 'nb-anselm'], kind: 'chat', lines: [
    [0, 'Anselm, the blue flame on the sugar is the nicest thing in all of Franconia tonight.'],
    [1, 'Magnus, keep your sleeve back. Nuremberg has enough excitement without a flaming coat.'],
    [0, 'Pour slowly and I will count the drips. Seven makes a good evening.'],
    [1, 'Seven it is, and one more for luck. For the road to the castle.'],
  ] },
  { who: ['nb-sacristan', 'nb-pilgrim'], kind: 'chat', lines: [
    [0, 'Ottilie, the clock figures are resting. They walk again at noon.'],
    [1, 'Albrecht, I came to see the electors, and I am staying for the lanterns.'],
    [0, 'The lanterns are older than the clock. They have outlasted three pendulums.'],
    [1, 'Then they deserve company. I will take the pew by the runner.'],
  ] },
  { who: ['pg-clerk', 'pg-visitor'], kind: 'chat', lines: [
    [0, 'Blazena, the lectern is for the clerk. The carpet is for everyone.'],
    [1, 'Then I will stand on the carpet and admire the lectern from a respectful distance.'],
    [0, 'Very wise. The charter has never been admired from too far away.'],
    [1, 'Then it has waited a long time for a visitor like me.'],
  ] },
  { who: ['vn-clerk', 'vn-guest'], kind: 'chat', lines: [
    [0, 'Amalia, the Kaffeehaus is through the arch. The torte is not going anywhere.'],
    [1, 'Neither am I, Leopold. The windows are still being admired.'],
    [0, 'Take your time. The Festsaal has waited a century for a guest who looks up.'],
    [1, 'Then I will look up twice, and the torte can wait a quarter hour.'],
  ] },

  // ---------------- generic chats ----------------
  { who: null, roles: ['visitor', 'visitor'], kind: 'chat', lines: [
    [0, 'I always forget how warm a crowd makes a cold night.'],
    [1, 'Everyone is a little stove, if you stand close enough.'],
    [0, 'Then I shall stand a little closer to the chestnuts.'],
  ] },
  { who: null, roles: ['visitor', 'visitor'], kind: 'chat', lines: [
    [0, 'Did you see the lights come on? All at once, like a held breath.'],
    [1, 'I did. I think I clapped. In my mittens, so nobody noticed.'],
    [0, 'I noticed. It was a lovely, muffled clap.'],
  ] },
  { who: null, roles: ['visitor', 'visitor'], kind: 'chat', lines: [
    [0, 'Good evening for a very slow walk.'],
    [1, 'The slowest. I have decided to be late for everything.'],
    [0, 'Then we are agreed. Cocoa first, plans second.'],
  ] },
  { who: null, roles: ['kid', 'kid'], kind: 'chat', lines: [
    [0, 'Snowball. Two seconds. Three. Duck!'],
    [1, 'Missed! My coat is armoured. It has a bobble.'],
    [0, 'Armoured bobbles do not exist. Let us test it.'],
  ] },
  { who: null, roles: ['kid', 'kid'], kind: 'chat', lines: [
    [0, 'I found a puddle that is frozen all the way down.'],
    [1, 'Frozen puddles are the best. They crack like glass biscuits.'],
    [0, 'Stamp on it first, then ask afterwards.'],
    [1, 'Stamp, crunch, giggle. That is the law.'],
  ] },
  { who: null, roles: ['visitor', 'kid'], kind: 'chat', lines: [
    [0, 'That is a fine bobble hat. Does it keep your ears warm?'],
    [1, 'Mostly. Mum says it makes me look like a gumdrop.'],
    [0, 'A very respectable gumdrop. Mind the ice, now.'],
  ] },
  { who: null, roles: ['any', 'any'], kind: 'chat', lines: [
    [0, 'Funny how the snow makes everything sound a bit softer.'],
    [1, 'Even the arguments. I heard two pigeons sort one out politely.'],
    [0, 'London manners. Even the birds queue.'],
  ] },
  { who: null, roles: ['any', 'any'], kind: 'chat', lines: [
    [0, 'Smell that? Roast sugar and woodsmoke.'],
    [1, 'It is the smell of someone else cooking. My favourite kind.'],
    [0, 'Then let us follow our noses.'],
  ] },

  // ---------------- buying: customer 0, vendor 1 ----------------
  { who: ['*', 'chestnut'], kind: 'buy', lines: [
    [0, 'A bag of chestnuts, please. The big bag.'],
    [1, 'Careful, they are scalding. Two for a smile, one for a pocket.'],
    [0, 'Smile delivered. Pocket warmed.'],
  ] },
  { who: ['*', 'scarves'], kind: 'buy', lines: [
    [0, 'That blue one, please. It looks like it was knitted for the evening.'],
    [1, 'Wrap it twice. The wind is sharp by the river.'],
  ] },
  { who: ['*', 'mulled-cider'], kind: 'buy', lines: [
    [0, 'One mulled cider, extra cinnamon. I like to sneeze a little.'],
    [1, 'Careful with the mug. Scalding, spiced and worth the queue.'],
    [0, 'It is a perfect little fireplace in a cup.'],
  ] },
  { who: ['*', 'pub-landlord'], kind: 'buy', lines: [
    [0, 'A pint, landlord, and a seat near the fire if there is one.'],
    [1, 'Pint coming. The hearth stool is yours. Mind Stan, he talks.'],
  ] },
  { who: ['*', 'bus-cafe'], kind: 'buy', lines: [
    [0, 'Hot chocolate, please, and a marshmallow that bounces.'],
    [1, 'Mind the step up. The marshmallows are on the house tonight.'],
  ] },
  { who: ['*', 'skate-hire'], kind: 'buy', lines: [
    [0, 'A pair of skates, please. Sizes are a guess, I hear.'],
    [1, 'Wiggle your toes. If they are happy, off you go. Two coins.'],
    [0, 'Lucky pair, I hope.'],
  ] },
  { who: ['*', 'takoyaki'], kind: 'buy', lines: [
    [0, 'Six takoyaki, please. And the bonito on top, like little ghosts.'],
    [1, 'Let them cool. Everyone nods, and everyone burns their tongue.'],
    [0, 'I shall be the exception. Probably.'],
  ] },
  { who: ['*', 'yakitori'], kind: 'buy', lines: [
    [0, 'Two skewers, one salt, one sauce.'],
    [1, 'Salt first, sauce after. That is how Grandfather did it.'],
  ] },
  { who: ['*', 'oden'], kind: 'buy', lines: [
    [0, 'Oden, please. Egg, daikon, and whatever the pot is proudest of.'],
    [1, 'The daikon drinks the broth like a sponge. Warm hands, warm heart.'],
  ] },
  { who: ['*', 'cocoa'], kind: 'buy', lines: [
    [0, 'Cocoa, extra thick, and the secret marshmallows.'],
    [1, 'Top secret. Do not tell the vending machine.'],
    [0, 'My lips are sealed. With chocolate.'],
  ] },
  { who: ['*', 'konbini-clerk'], kind: 'buy', lines: [
    [0, 'One steamed bun and a hot can of tea, please.'],
    [1, 'Fresh from the warmer. Mind the steam on the way out.'],
  ] },
  { who: ['*', 'izakaya-master'], kind: 'buy', lines: [
    [0, 'Warm sake and a little edamame, if the counter has space.'],
    [1, 'One seat left. Sake warm enough to fog the windows.'],
    [0, 'Perfect weather for foggy windows.'],
  ] },
  { who: ['*', 'cottage-baker'], kind: 'buy', lines: [
    [0, 'A gingerbread man, please. The one with the sweetest buttons.'],
    [1, 'Still warm. Mind the cat, she has opinions.'],
  ] },
  // ---------------- cross-strip visits ----------------
  { who: ['pub-regular', 'oden'], kind: 'buy', lines: [
    [0, 'Came across the bridge to try this oden, madam. Smells marvellous.'],
    [1, 'Welcome from London! Daikon and egg to keep the frost out.'],
    [0, 'Better than a pub pie on a night like this—don’t tell Reg.'],
  ] },
  { who: ['salaryman', 'pub-landlord'], kind: 'buy', lines: [
    [0, 'Evening! Stan told me the hearth here is worth crossing the whole market for.'],
    [1, 'Stan knows a good fire. Pint of winter ale, warm as toast.'],
    [0, 'Kanpai! I see why he never leaves his stool.'],
  ] },
  { who: ['konbini-shopper', 'chestnut'], kind: 'buy', lines: [
    [0, 'I smelled roasted chestnuts all the way past the glass hall!'],
    [1, 'Fresh off the tray, dear. Tuck the bag right into your mitten.'],
  ] },
  { who: ['cocoa-guest', 'mulled-cider'], kind: 'buy', lines: [
    [0, 'All the way from the koi pond for a mug of spiced cider, please.'],
    [1, 'Worth the walk, I promise. Extra cinnamon on top tonight.'],
  ] },
  { who: null, roles: ['any', 'vendor'], kind: 'buy', lines: [
    [0, 'One of those, please. Whatever is hottest.'],
    [1, 'Coming right up. Mind your fingers, it is only just ready.'],
    [0, 'Perfect for a night like this.'],
  ] },
  { who: null, roles: ['any', 'vendor'], kind: 'buy', lines: [
    [0, 'What is the best thing you have tonight?'],
    [1, 'Whatever is still steaming. Take two, you look cold.'],
  ] },

  // ---------------- meetings ----------------
  { who: ['salaryman', 'pub-regular'], kind: 'meet', lines: [
    [0, 'Evening. You are the man from the pub, yes? I have heard about the stool.'],
    [1, 'And you are the cocoa man from the machines. Sit, sit. The bench is warm.'],
    [0, 'Two worlds, one bench. I will take it.'],
  ] },
  { who: ['bobby', 'cab-driver'], kind: 'meet', lines: [
    [0, 'Dennis, off the clock, are we?'],
    [1, 'The heater is on strike, Alf. A stroll is the only warmth left.'],
    [0, 'Walk with me. We shall keep the tower in sight.'],
  ] },
  { who: ['stroller-ken', 'stroller-nan'], kind: 'meet', lines: [
    [0, 'Nan! There you are. Lap number four?'],
    [1, 'Lap number five, Ken. You have been sighing in the wrong places.'],
    [0, 'Then lead me to the right ones.'],
  ] },
  { who: ['stroller-mia', 'market-kid'], kind: 'meet', lines: [
    [0, 'Wim, say something into my recorder. The more embarrassing the better.'],
    [1, 'I counted ninety-three flags. One was upside down.'],
    [0, 'Perfect. That one goes straight into my collection.'],
  ] },
  { who: ['waiting', 'stroller-mia'], kind: 'meet', lines: [
    [0, 'Excuse me, you have not seen a tall person in a green scarf?'],
    [1, 'Not yet. But I have recorded half the market, so I know where it echoes.'],
    [0, 'Then I shall walk with you and be late in good company.'],
  ] },
]

/** People who walk to a spot in a phase and talk. Spots are open hallway floor, away from idle people and performers. */
export const MEETINGS: readonly Meeting[] = [
  { id: 'bench-chat', who: ['salaryman', 'pub-regular'], phase: 0, x: -2.6, z: 17.8 },
  { id: 'statue-walk', who: ['stroller-ken', 'stroller-nan'], phase: 0, x: 2.6, z: 3.4 },
  { id: 'patrol-pair', who: ['bobby', 'cab-driver'], phase: 1, x: 2.4, z: 20.6 },
  { id: 'recorder-chat', who: ['stroller-mia', 'market-kid'], phase: 1, x: -2.6, z: 22.0 },
  { id: 'lost-friends', who: ['waiting', 'stroller-mia'], phase: 2, x: -2.8, z: -5.8 },
]

export const STORIES: readonly Story[] = [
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
