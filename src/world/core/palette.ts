// Cozy colored-pencil palette. All scene colors should come from here so the
// world reads as one drawing. Slightly desaturated, warm, paper-friendly tones.
export const P = {
  // sky / night
  night: '#2b3a67',
  nightDeep: '#1f2a4d',
  dusk: '#5a6aa0',
  // ground
  grass: '#6f9a5a',
  grassDark: '#557a46',
  path: '#c9b38f',
  pathDark: '#a8916d',
  cobble: '#9c8f86',
  snow: '#f4efe6',
  water: '#4f6f9a',
  waterLight: '#7f9cc4',
  // stone / wood
  stone: '#d9cdb8',
  stoneShade: '#b3a68f',
  wood: '#a9774f',
  woodDark: '#7c5236',
  roof: '#4b5568',
  roofBlue: '#3e5a86',
  iron: '#3a3f4a',
  // festive
  pine: '#3f6b46',
  pineLight: '#5b8a55',
  gold: '#e8b84a',
  goldLight: '#f6d77d',
  red: '#c4413c',
  redDeep: '#8f2a2e',
  plum: '#6b3f7a',
  purple: '#5a4a9a',
  cream: '#f2e6cf',
  pink: '#e58fa6',
  teal: '#4fa3a0',
  carrot: '#e0874a',
  cocoa: '#6e4630',
  // japanese quarter
  vermilion: '#d8452c',
  indigo: '#35477c',
  bamboo: '#9bb56a',
  // lights
  warmLight: '#ffd27a',
  coolLight: '#bcd6ff',
  // skin / clothes
  skin: '#f0c9a5',
  skinTan: '#c9906a',
  coatGreen: '#4e7a5c',
  coatBlue: '#4a6aa0',
  coatRed: '#b5473f',
  coatMustard: '#d1a23f',
  scarf: '#d65a5a',
  // cottage interior
  ember: '#ff8a3a',
  flame: '#ffc94d',
  floorWood: '#b98a5e',
  brick: '#b4755a',
  sage: '#8fae8a',
  fur: '#d9904f',
  kraft: '#c9a679',
  // Pastel Comfort (see docs/palette-pastel-comfort.md)
  teaGreen: '#D4E09B',
  beige: '#F6F4D2',
  sageMist: '#CBDFBD',
  tangerine: '#F19C79',
  clay: '#A44A3F',
  // pure white base for instancedMesh materials that multiply by instanceColor
  white: '#ffffff',
} as const
