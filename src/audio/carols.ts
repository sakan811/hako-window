/**
 * Traditional carols for the music box, as [MIDI note, beats] pairs (all tunes are in the public domain:
 * Gruber 1818, Pierpont 1857, and older folk melodies). `beat` is seconds per beat.
 */
export type Note = readonly [midi: number, beats: number]
export type Carol = { readonly name: string; readonly beat: number; readonly notes: readonly Note[] }

const SILENT_A: readonly Note[] = [[67, 1.5], [69, 0.5], [67, 1], [64, 3]]
const SILENT_B: readonly Note[] = [[69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1]]
const JINGLE_A: readonly Note[] = [
  [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
  [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
]
const TANNENBAUM_A: readonly Note[] = [
  [67, 0.5], [72, 0.75], [72, 0.25], [72, 1.5], [74, 0.5], [76, 0.75], [76, 0.25], [76, 1.5], [76, 0.5],
  [74, 0.5], [76, 0.5], [77, 1], [71, 1], [74, 1], [72, 1.5],
]
const WENCESLAS_A: readonly Note[] = [[72, 1], [72, 1], [72, 1], [74, 1], [72, 1], [72, 1], [67, 2], [69, 1], [67, 1], [69, 1], [71, 1], [72, 2], [72, 2]]

export const CAROLS: readonly Carol[] = [
  {
    name: 'Silent Night',
    beat: 0.62,
    notes: [
      ...SILENT_A, ...SILENT_A,
      [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
      ...SILENT_B, ...SILENT_A, ...SILENT_B, ...SILENT_A,
      [74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1], [72, 3], [76, 3],
      [72, 1], [67, 1], [64, 1], [67, 1.5], [65, 0.5], [62, 1], [60, 4],
    ],
  },
  {
    name: 'Jingle Bells',
    beat: 0.36,
    notes: [...JINGLE_A, [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2], ...JINGLE_A, [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]],
  },
  {
    name: 'O Christmas Tree',
    beat: 0.58,
    notes: [...TANNENBAUM_A, ...TANNENBAUM_A],
  },
  {
    name: 'We Wish You a Merry Christmas',
    beat: 0.42,
    notes: [
      [67, 1], [72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5], [69, 1], [69, 1],
      [69, 1], [74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5], [71, 1], [67, 1],
      [67, 1], [76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5], [72, 1], [69, 1],
      [67, 0.5], [67, 0.5], [69, 1], [74, 1], [71, 1], [72, 3],
    ],
  },
  {
    name: 'Good King Wenceslas',
    beat: 0.44,
    notes: [
      ...WENCESLAS_A, ...WENCESLAS_A,
      [79, 1], [77, 1], [76, 1], [74, 1], [76, 1], [74, 1], [72, 2], [69, 1], [67, 1], [69, 1], [71, 1], [72, 2], [72, 2],
      [67, 1], [67, 1], [69, 1], [71, 1], [72, 1], [72, 1], [74, 2], [79, 1], [77, 1], [76, 1], [74, 1], [72, 2], [77, 2], [72, 4],
    ],
  },
]

/** Traditional Scots melody, for New Year: played when asked for, not in the music box's round. */
export const AULD_LANG_SYNE: Carol = {
  name: 'Auld Lang Syne',
  beat: 0.56,
  notes: [
    [67, 1], [72, 1.5], [72, 0.5], [72, 1], [76, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1],
    [72, 1.5], [72, 0.5], [76, 1], [79, 1], [81, 3], [81, 1],
    [79, 1.5], [76, 0.5], [76, 1], [72, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1],
    [72, 1.5], [69, 0.5], [69, 1], [67, 1], [72, 3], [81, 1],
    [79, 1.5], [76, 0.5], [76, 1], [72, 1], [74, 1.5], [72, 0.5], [74, 1], [81, 1],
    [79, 1.5], [76, 0.5], [76, 1], [79, 1], [81, 3], [81, 1],
    [79, 1.5], [76, 0.5], [76, 1], [72, 1], [74, 1.5], [72, 0.5], [74, 1], [76, 1],
    [72, 1.5], [69, 0.5], [69, 1], [67, 1], [72, 4],
  ],
}

export const midiHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)
