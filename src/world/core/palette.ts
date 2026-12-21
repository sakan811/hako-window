// Cozy colored-pencil palette. All scene colors should come from here so the
// world reads as one drawing. Slightly desaturated, warm, paper-friendly tones.
export const P = {
  // sky / night
  night: '#3d4f48',
  nightDeep: '#2c3b36',
  dusk: '#8aa58f',
  // ground
  grass: '#92aa78',
  grassDark: '#718b5f',
  path: '#c9b38f',
  pathDark: '#a8946f',
  cobble: '#9c8f86',
  snow: '#f7f2dc',
  softSnow: '#d9dcbe',
  lawnSnow: '#cfd5b4',
  water: '#5f8c86',
  waterLight: '#a3c4b0',
  // stone / wood
  stone: '#d9cdb8',
  stoneShade: '#b3a68f',
  wood: '#a9774f',
  woodDark: '#76503a',
  roof: '#5d6a5a',
  roofBlue: '#6a8570',
  iron: '#4d564a',
  // festive
  pine: '#4a7048',
  pineLight: '#6f9a5c',
  gold: '#e8b84a',
  goldLight: '#f6d77d',
  red: '#b9574a',
  redDeep: '#8c3d35',
  plum: '#85594f',
  purple: '#7a7a8c',
  cream: '#f2e6cf',
  pink: '#eba58f',
  teal: '#72a994',
  carrot: '#e0874a',
  cocoa: '#6e4630',
  // japanese quarter
  vermilion: '#c85a3c',
  indigo: '#56705f',
  bamboo: '#aec06f',
  // lights
  warmLight: '#ffd7a0',
  coolLight: '#eef0dc',
  // skin / clothes
  skin: '#f0c9a5',
  skinTan: '#c9906a',
  coatGreen: '#4e7a5c',
  coatBlue: '#6a8a78',
  coatRed: '#b5584a',
  coatMustard: '#d1a23f',
  scarf: '#ee9068',
  // cottage interior
  ember: '#ff8a3a',
  flame: '#ffc94d',
  floorWood: '#b98a5e',
  brick: '#b4755a',
  sage: '#8fae8a',
  fur: '#d9904f',
  kraft: '#c9a679',
  // Pastel Comfort (see docs/visuals/palette-pastel-comfort.md)
  teaGreen: '#D4E09B',
  beige: '#F6F4D2',
  sageMist: '#CBDFBD',
  tangerine: '#F19C79',
  clay: '#A44A3F',
  clayDeep: '#7d3830',
  clayLight: '#c98270',
  dustyGreen: '#7f9a7c',
  // the dim gallery room round the display case (darker than nightDeep, so the case reads as its own night)
  gallery: '#1f2824',
  galleryFloor: '#3a2e26',
  // daytime sky of the day / night cycle (core/daycycle.ts): a pale tea-green blue, a high airy blue-green and a peach dawn glow
  daySky: '#c6dfd2',
  dayHigh: '#9cc4c2',
  dawn: '#e9b99c',
  // pure white base for instancedMesh materials that multiply by instanceColor
  white: '#ffffff',
} as const
