// Map layout: the single source of truth for where things go.
// Coordinates are world units on the XZ plane (Y up). 1 unit ≈ 1 meter.
// The camera looks from the south-east (+x, +y, +z) toward the origin, so
// -Z is "far / up the screen" and +Z is "near / bottom of the screen".
//
// Three long strips side by side. The CENTRE is a hallway: a straight 10 m promenade from the
// river to the covered market hall, walled by low snowy hedges that open onto side lanes.
// WEST is a London winter market, EAST is a Tokyo winter market.
//
//      x = -40                    -5      0      5                      40
// z -11 ┌─ river walk ────────────────────────────────────────────────────┐
//       │ Elizabeth Tower  pub   bus cafe │ ░ big tree ░ │ KAMINARIMON → NAKAMISE lane → shrine
//       │ carousel   London Eye   cabs    │ ░ (0,-3)   ░ │ cocoa hut   koi pond   (flyer SE green)
//       │ ice rink + igloo                │ ░ statue   ░ │ illumination tunnel (z 10.5)
//       │ chalet street ← arch            │ ░ light tree░│ izakaya alley ← torii
//       │ XMAS COTTAGE+fire pit, bandstand│ ░ ░ ░ ░ ░ ░  │ vending machines, konbini
// z 33.5│                                 │ ░ MARKET HALL│
//       └──────────────────────────────────────────────────────────────────┘ z 41
// backdrops: Greenwich dome (far west), Tower Bridge (north), pagoda + Tokyo Tower across the river (north-east)
//
// NORTH (z < -42.4, over the footbridge and the promenade): the main street continues the hallway axis to z -80 (hedge kerbs
// with side openings). West of it is STRASBOURG (x -41..-5.3): the cathedral and its spire (-27.5, -81.5) at the back, Petite
// France half-timbered houses along a frozen canal (west edge and north edge), the giant tree in a cobbled square ringed by
// 12 chalets (-20, -60), a nativity crib and a tarte flambee cart. East of the street is NUREMBERG (x 5.3..41): the Hauptmarkt
// square (21, -60) with the gilded Schoener Brunnen, the Frauenkirche front (21, -82.2) with the Christkind balcony, two rows of
// 16 red-and-white striped stalls along the south lane, half-timbered houses (north and east edges), a bratwurst grill and the
// Kaiserburg castle (35, -82.8) on the north edge.
//
// SOUTH (z > 41.5, beyond the market hall and the old south fence): a hedge-lined boulevard (z 45.2) joins the two south gates and
// two openings beside the hall (x +-18); the main street continues the hallway axis to z 90.2. West of it is PRAGUE (x -41..-5.3):
// the Tyn church (-29, 52.5) with twin spires and the Old Town Hall with the Astronomical Clock (-13.5, 52.5) at the north edge,
// a cobbled square with the Jan Hus monument (-21.5, 67.6), a big tree (-13.5, 67.6), 14 wooden stalls in two facing rows, a
// nativity crib with a small animal pen, and pastel burgher houses along the west and south edges. East of it is VIENNA (x 5.3..41): the neo-Gothic Rathaus (32, 52.5) with a ~26 m tower on the north edge, the
// Rathauspark skating trail winding round a tree (25.5, 71), 14 market huts, a children's choir stage, a carousel, a crib, Ringstrasse
// townhouses on three edges and the Riesenrad (37.5, 84.0) at the south-east corner.
//
// FAR SOUTH (z > 90.5): the main street runs on through a pine arch into the CHRISTMAS GROVE, a round cobbled clearing in a pine wood
// with one great decorated tree (0, 107), ~20 m, a toy train round its foot, benches, two fire bowls, two huts and carol singers.
// Its south-west corner is a little of TALLINN: the old pharmacy with a marzipan table and a small Christmas tree.
//
// Deliberate back-facing rows (exceptions to the +x / +z facing rule; do not rotate them): the Strasbourg chalet ring round the
// square (each chalet faces the tree), Nuremberg's east house row (faces -x across the square; its two end stalls at x 30 face +x), Vienna's east Ringstrasse row
// (faces -x onto the park) and the south-edge Prague / Vienna house rows at z 87.8 (face -z onto their squares).
//
// Anything with a collider registers it itself (see core/useCollider.ts).

/** A tall townhouse of the House builder (props/PetiteFrance.tsx): front on local +z. `plain` drops the timber frame (Prague's painted plaster). */
export type HouseDef = { x: number; z: number; rotY: number; w: number; d: number; floors: 2 | 3; plaster: 'cream' | 'pink' | 'sage' | 'beige' | 'tangerine'; roof: 'clay' | 'clayDeep'; stork: boolean; plain?: boolean }

const HW = 4.4 // hallway lamp rows sit at x = ±HW
const HALL_LAMP_ZS = [-8.5, -1.5, 12.2, 16.0, 25.0, 33] as const
// Cross strings skip z = -3 (the big tree) and any line a tall centre prop stands on.
const CROSS_FESTOON_ZS = [-8.5, -1.5, 12.2, 25.0, 33] as const

const hallwayLamps = HALL_LAMP_ZS.flatMap((z) => [
  { x: -HW, z },
  { x: HW, z },
])

const riversideLamps = [-39, -33, -27, -21, -15, -9, -3, 3, 9, 15, 21, 27, 33, 39].map((x) => ({ x, z: -10.5 }))

const hallwayFestoons = [
  // along each lamp row
  ...[-HW, HW].flatMap((x) =>
    HALL_LAMP_ZS.slice(1).map((z, i) => [{ x, z: HALL_LAMP_ZS[i] ?? z }, { x, z }] as const),
  ),
  // across the hallway
  ...CROSS_FESTOON_ZS.map((z) => [{ x: -HW, z }, { x: HW, z }] as const),
]

const riversideFestoons = riversideLamps
  .slice(1)
  .map((l, i) => [{ x: riversideLamps[i]?.x ?? l.x, z: l.z }, { x: l.x, z: l.z }] as const)


// ---- north: Strasbourg Winter Market (west half of the North section) ----
const SB_SQUARE = { x: -20, z: -60, r: 9.0 } as const
const SB_RING_R = 10
/** What the 12 ring chalets sell, in slot order (the four ring slots on the axes are the gates into the square). */
const SB_STALL_KINDS = ['bredele', 'vinchaud', 'bretzel', 'toys', 'pain', 'baubles', 'scarves', 'wine', 'sweets', 'bredele', 'bretzel', 'pain'] as const
type SbStallKind = (typeof SB_STALL_KINDS)[number]
const r2 = (v: number) => Math.round(v * 100) / 100
const sbStalls = Array.from({ length: 16 }, (_, i) => i)
  .filter((i) => i % 4 !== 0)
  .map((i, n) => {
    const a = (i / 16) * Math.PI * 2
    return {
      x: r2(SB_SQUARE.x + Math.cos(a) * SB_RING_R),
      z: r2(SB_SQUARE.z + Math.sin(a) * SB_RING_R),
      // the counter (local +z) faces the tree
      rotY: r2(Math.atan2(-Math.cos(a), -Math.sin(a))),
      kind: SB_STALL_KINDS[n] ?? 'bredele',
    }
  }) as ReadonlyArray<{ x: number; z: number; rotY: number; kind: SbStallKind }>

/** Main street kerb: x of the hedge kerbs, the z range it runs over (from the promenade end northwards), and the openings (z ranges, from -> to). */
const sbStreet = {
  kerbX: 5.3,
  minZ: -80,
  maxZ: -42.4,
  gaps: [
    [-49.5, -44.5], // west: south lane (A) to Petite France.  east: Nuremberg's south lane
    [-64, -54], // west: lane B into the Christmas square.  east: Nuremberg's Hauptmarkt
    [-76, -71], // west: lane C to the cathedral forecourt.  east: Frauenkirche side
  ] as const,
  lampZs: [-43.5, -51.7, -67.5, -78] as const,
}
const sbLamps = [
  ...[-1, 1].flatMap((s) => sbStreet.lampZs.map((z) => ({ x: s * 4.4, z }))),
  // the Petite France quay (x -31.1) and the four plaza corners
  ...[-48.5, -55, -62, -69].map((z) => ({ x: -31.1, z })),
  { x: -15.6, z: -55.6 },
  { x: -24.4, z: -55.6 },
  { x: -24.4, z: -64.4 },
  { x: -15.6, z: -64.4 },
  // cathedral forecourt, either side of lane C
  { x: -22.2, z: -71.8 },
  { x: -33.0, z: -71.8 },
]
const sbFestoons = [
  // street rows, between neighbouring lamps
  ...[-1, 1].flatMap((s) => sbStreet.lampZs.slice(1).map((z, i) => [{ x: s * 4.4, z: sbStreet.lampZs[i] ?? z }, { x: s * 4.4, z }] as const)),
  // across the street
  ...sbStreet.lampZs.map((z) => [{ x: -4.4, z }, { x: 4.4, z }] as const),
  // along the quay
  ...[0, 1, 2].map((i) => [{ x: -31.1, z: [-48.5, -55, -62, -69][i] ?? 0 }, { x: -31.1, z: [-55, -62, -69][i] ?? 0 }] as const),
  // the plaza loop
  [{ x: -15.6, z: -55.6 }, { x: -24.4, z: -55.6 }] as const,
  [{ x: -24.4, z: -55.6 }, { x: -24.4, z: -64.4 }] as const,
  [{ x: -24.4, z: -64.4 }, { x: -15.6, z: -64.4 }] as const,
  [{ x: -15.6, z: -64.4 }, { x: -15.6, z: -55.6 }] as const,
  // lane C, along the cathedral forecourt
  [{ x: -22.2, z: -71.8 }, { x: -33.0, z: -71.8 }] as const,
]

/**
 * Petite France: tall half-timbered houses, front on local +z. `w` is the facade width, `d` the depth, `floors` 2 or 3.
 * West row: backs to the west fence, fronts (+x) onto the frozen canal. North row: backs to the north fence, fronts (+z) onto the lane.
 */
const sbHouses = [
  { x: -38.0, z: -47.0, rotY: Math.PI / 2, w: 4.4, d: 4.4, floors: 3, plaster: 'cream', roof: 'clay', stork: false },
  { x: -38.0, z: -51.6, rotY: Math.PI / 2, w: 4.8, d: 4.4, floors: 2, plaster: 'pink', roof: 'clayDeep', stork: false },
  { x: -38.0, z: -56.1, rotY: Math.PI / 2, w: 4.2, d: 4.4, floors: 3, plaster: 'sage', roof: 'clay', stork: true },
  { x: -38.0, z: -60.5, rotY: Math.PI / 2, w: 4.6, d: 4.4, floors: 3, plaster: 'beige', roof: 'clayDeep', stork: false },
  { x: -38.0, z: -65.0, rotY: Math.PI / 2, w: 4.4, d: 4.4, floors: 2, plaster: 'tangerine', roof: 'clay', stork: false },
  { x: -17.7, z: -84.0, rotY: 0, w: 4.6, d: 4.4, floors: 3, plaster: 'sage', roof: 'clayDeep', stork: false },
  { x: -13.3, z: -84.0, rotY: 0, w: 4.2, d: 4.4, floors: 2, plaster: 'pink', roof: 'clay', stork: false },
  { x: -8.8, z: -84.0, rotY: 0, w: 4.8, d: 4.4, floors: 3, plaster: 'cream', roof: 'clayDeep', stork: false },
] as ReadonlyArray<{ x: number; z: number; rotY: number; w: number; d: number; floors: 2 | 3; plaster: 'cream' | 'pink' | 'sage' | 'beige' | 'tangerine'; roof: 'clay' | 'clayDeep'; stork: boolean }>

// ---- north: Nuremberg Christkindlesmarkt (east half of the North section) ----
const NB_SQUARE = { x: 21, z: -60, r: 7.5 } as const
/** Goods of the red-and-white striped stalls (props/NurembergMarket.tsx); the keepers' lines are in characters/staffData.ts. */
const NB_KINDS = ['lebkuchen', 'wurst', 'zwetschgen', 'feuerzangen', 'toys', 'glass'] as const
type NbStallKind = (typeof NB_KINDS)[number]
/** Two rows of striped stalls face each other across the south lane A' (aisle z -46.8); two more face the fountain. */
const NB_ROW_XS = [8.9, 12.3, 15.7, 19.1, 22.5, 25.9, 29.3] as const
const NB_ROW_N = -49.6
const NB_ROW_S = -44.0
const nbStalls = [
  ...NB_ROW_XS.map((x, i) => ({ x, z: NB_ROW_N, rotY: 0, kind: NB_KINDS[i % 6] ?? 'lebkuchen' })),
  ...NB_ROW_XS.map((x, i) => ({ x, z: NB_ROW_S, rotY: Math.PI, kind: NB_KINDS[(i + 3) % 6] ?? 'wurst' })),
  { x: 30.0, z: -58.5, rotY: Math.PI / 2, kind: 'lebkuchen' },
  { x: 30.0, z: -62.5, rotY: Math.PI / 2, kind: 'wurst' },
] as ReadonlyArray<{ x: number; z: number; rotY: number; kind: NbStallKind }>
const nbLamps = [
  // the four corners of the Hauptmarkt
  { x: 15.6, z: -65.4 },
  { x: 26.4, z: -65.4 },
  { x: 26.4, z: -54.6 },
  { x: 15.6, z: -54.6 },
  // Frauenkirche forecourt, either side of the church axis
  { x: 15.2, z: -71.8 },
  { x: 26.8, z: -71.8 },
  // the quay lane in front of the east houses
  { x: 32.7, z: -51.5 },
  { x: 32.7, z: -66.5 },
  { x: 32.7, z: -70.8 },
]
const nbFestoons = [
  // the Hauptmarkt loop
  [{ x: 15.6, z: -54.6 }, { x: 26.4, z: -54.6 }] as const,
  [{ x: 26.4, z: -54.6 }, { x: 26.4, z: -65.4 }] as const,
  [{ x: 26.4, z: -65.4 }, { x: 15.6, z: -65.4 }] as const,
  [{ x: 15.6, z: -65.4 }, { x: 15.6, z: -54.6 }] as const,
  // forecourt, and over to the quay
  [{ x: 15.2, z: -71.8 }, { x: 26.8, z: -71.8 }] as const,
  [{ x: 26.4, z: -65.4 }, { x: 32.7, z: -66.5 }] as const,
  [{ x: 32.7, z: -66.5 }, { x: 32.7, z: -70.8 }] as const,
  // across the stall aisle, from post to post between the stalls of the two rows
  ...[10.6, 17.4, 24.2].map((x) => [{ x, z: NB_ROW_N + 1.22 }, { x, z: NB_ROW_S - 1.22 }] as const),
]
/** Half-timbered houses (same builder as Petite France): the north edge (fronts +z) and the east edge (fronts -x, onto the quay lane). */
const nbHouses = [
  { x: 8.0, z: -84.0, rotY: 0, w: 4.4, d: 4.4, floors: 3, plaster: 'cream', roof: 'clayDeep', stork: false },
  { x: 12.4, z: -84.0, rotY: 0, w: 4.2, d: 4.4, floors: 2, plaster: 'beige', roof: 'clay', stork: false },
  { x: 38.0, z: -49.6, rotY: -Math.PI / 2, w: 4.4, d: 4.4, floors: 2, plaster: 'sage', roof: 'clay', stork: false },
  { x: 38.0, z: -54.2, rotY: -Math.PI / 2, w: 4.6, d: 4.4, floors: 3, plaster: 'cream', roof: 'clayDeep', stork: false },
  { x: 38.0, z: -58.8, rotY: -Math.PI / 2, w: 4.4, d: 4.4, floors: 3, plaster: 'beige', roof: 'clay', stork: false },
  { x: 38.0, z: -63.3, rotY: -Math.PI / 2, w: 4.2, d: 4.4, floors: 2, plaster: 'sage', roof: 'clayDeep', stork: false },
  { x: 38.0, z: -67.8, rotY: -Math.PI / 2, w: 4.6, d: 4.4, floors: 3, plaster: 'cream', roof: 'clay', stork: false },
] as ReadonlyArray<{ x: number; z: number; rotY: number; w: number; d: number; floors: 2 | 3; plaster: 'cream' | 'pink' | 'sage' | 'beige' | 'tangerine'; roof: 'clay' | 'clayDeep'; stork: boolean }>

// ---- south: the boulevard, the main street and Prague (west half of the South section) ----
/** The old south fence (z WORLD.maxZ + 0.5 before the section grew) stays where it was; the new fence closes the section. */
const OLD_FENCE_Z = 41.5
const SOUTH_STREET = {
  kerbX: 5.3,
  /** the boulevard's south hedge line; the main street starts here */
  minZ: 47.3,
  /** the street runs on to the arch of the Christmas Grove */
  maxZ: 90.2,
  gaps: [
    [50.5, 55.5], // west: beside the Old Town Hall.  east: Vienna
    [62, 73], // west: into the Old Town Square, between the stall rows.  east: Vienna
    [78, 83], // west: the south lane before the houses.  east: Vienna
  ] as const,
  lampZs: [49.5, 58, 67, 76, 84] as const,
}
const southBoulevard = {
  /** cobbled promenade between the old fence / pine row (north) and the hedge (south): z 43.4..47.0 */
  z: 45.2,
  width: 3.6,
  minX: -39.5,
  maxX: 39.5,
  /** x ranges where the south hedge is open: the Prague and Vienna lanes (the main street opens it between its own kerbs) */
  gaps: [
    [-24, -19],
    [19, 24],
  ] as const,
  lampXs: [-37.5, -32, -13.5, -8, 8, 13.5, 32, 38.5] as const,
}
const southLamps = [
  ...southBoulevard.lampXs.map((x) => ({ x, z: 46.4 })),
  ...[-1, 1].flatMap((s) => SOUTH_STREET.lampZs.map((z) => ({ x: s * 4.4, z }))),
]

// Prague Old Town Square (x -35.4..-5.9, z 56.6..85.6); props in props/PragueMarket.tsx, TynChurch.tsx, TownHall.tsx, HusMonument.tsx, PragueTree.tsx
const PG_SQUARE = { minX: -35.4, maxX: -5.9, minZ: 56.6, maxZ: 85.6 } as const
const PG_KINDS = ['trdelnik', 'klobasa', 'medovina', 'toys', 'glass'] as const
type PgStallKind = (typeof PG_KINDS)[number]
/** Two rows of stalls face each other across the square (z 59.2 faces +z, z 76 faces -z), split by the lane axis x -21.5; two more flank the monument. */
const PG_ROW_XS = [-33.0, -29.6, -26.2, -17.0, -13.6, -10.2] as const
const PG_ROW_N_KINDS: readonly PgStallKind[] = ['trdelnik', 'klobasa', 'medovina', 'toys', 'glass', 'trdelnik']
const PG_ROW_S_KINDS: readonly PgStallKind[] = ['klobasa', 'trdelnik', 'glass', 'medovina', 'toys', 'klobasa']
const pgStalls = [
  ...PG_ROW_XS.map((x, i) => ({ x, z: 59.2, rotY: 0, kind: PG_ROW_N_KINDS[i] ?? 'trdelnik' })),
  ...PG_ROW_XS.map((x, i) => ({ x, z: 76.0, rotY: Math.PI, kind: PG_ROW_S_KINDS[i] ?? 'klobasa' })),
  { x: -27.5, z: 65.8, rotY: Math.PI / 2, kind: 'trdelnik' },
  { x: -27.5, z: 69.4, rotY: Math.PI / 2, kind: 'medovina' },
] as ReadonlyArray<{ x: number; z: number; rotY: number; kind: PgStallKind }>
const pgLamps = [
  // mouth of the Prague lane and the north row
  { x: -23.6, z: 57.4 },
  { x: -19.4, z: 57.4 },
  { x: -35.2, z: 57.4 },
  { x: -9.0, z: 57.4 },
  // west edge (in front of the houses), east edge (along the kerb), south row (in front of the houses)
  { x: -34.8, z: 62.0 },
  { x: -34.8, z: 73.2 },
  { x: -34.8, z: 80.0 },
  { x: -6.6, z: 64.0 },
  { x: -6.6, z: 72.0 },
  { x: -6.6, z: 80.5 },
  { x: -28.9, z: 84.4 },
  { x: -19.5, z: 84.4 },
  { x: -10.5, z: 84.4 },
]
const pgFestoons = [
  [{ x: -35.2, z: 57.4 }, { x: -23.6, z: 57.4 }] as const,
  [{ x: -23.6, z: 57.4 }, { x: -19.4, z: 57.4 }] as const,
  [{ x: -19.4, z: 57.4 }, { x: -9.0, z: 57.4 }] as const,
  [{ x: -35.2, z: 57.4 }, { x: -34.8, z: 62.0 }] as const,
  [{ x: -34.8, z: 62.0 }, { x: -34.8, z: 73.2 }] as const,
  [{ x: -34.8, z: 73.2 }, { x: -34.8, z: 80.0 }] as const,
  [{ x: -34.8, z: 80.0 }, { x: -28.9, z: 84.4 }] as const,
  [{ x: -28.9, z: 84.4 }, { x: -19.5, z: 84.4 }] as const,
  [{ x: -19.5, z: 84.4 }, { x: -10.5, z: 84.4 }] as const,
  [{ x: -10.5, z: 84.4 }, { x: -6.6, z: 80.5 }] as const,
  [{ x: -6.6, z: 80.5 }, { x: -6.6, z: 72.0 }] as const,
  [{ x: -6.6, z: 72.0 }, { x: -6.6, z: 64.0 }] as const,
  [{ x: -6.6, z: 64.0 }, { x: -9.0, z: 57.4 }] as const,
]
const southFestoons = [
  // along the boulevard (between neighbouring lamps) and down the main street's lamp rows
  ...[[-37.5, -32], [-13.5, -8], [8, 13.5], [32, 38.5]].map(([a, b]) => [{ x: a ?? 0, z: 46.4 }, { x: b ?? 0, z: 46.4 }] as const),
  ...[-1, 1].flatMap((s) => SOUTH_STREET.lampZs.slice(1).map((z, i) => [{ x: s * 4.4, z: SOUTH_STREET.lampZs[i] ?? z }, { x: s * 4.4, z }] as const)),
  ...SOUTH_STREET.lampZs.map((z) => [{ x: -4.4, z }, { x: 4.4, z }] as const),
  ...pgFestoons,
]
/** Burgher houses (painted plaster, no timber): the west edge faces +x onto the square, the south edge faces -z (backs to the default camera, kept to two floors). */
const pgHouses: ReadonlyArray<HouseDef> = [
  ...[51.5, 56.0, 60.5, 65.0, 69.5, 74.0, 78.5, 83.0].map(
    (z, i): HouseDef => ({
      x: -38.0,
      z,
      rotY: Math.PI / 2,
      w: [4.4, 4.6, 4.2, 4.8, 4.4, 4.6, 4.2, 4.4][i] ?? 4.4,
      d: 4.4,
      floors: i % 2 === 0 ? 3 : 2,
      plaster: (['pink', 'sage', 'tangerine', 'cream', 'beige', 'pink', 'sage', 'tangerine'] as const)[i] ?? 'cream',
      roof: i % 3 === 1 ? 'clayDeep' : 'clay',
      stork: false,
      plain: true,
    }),
  ),
  ...[-31.0, -26.4, -21.9, -17.3, -12.9, -8.5].map(
    (x, i): HouseDef => ({
      x,
      z: 87.8,
      rotY: Math.PI,
      w: [4.6, 4.2, 4.8, 4.4, 4.2, 4.6][i] ?? 4.4,
      d: 4.4,
      floors: 2,
      plaster: (['cream', 'pink', 'beige', 'sage', 'tangerine', 'cream'] as const)[i] ?? 'cream',
      roof: i % 2 === 0 ? 'clayDeep' : 'clay',
      stork: false,
      plain: true,
    }),
  ),
]

// ---- south: Vienna Rathausplatz Christkindlmarkt (east half of the South section) ----
// Props in props/Rathaus.tsx, ViennaMarket.tsx, KinderchorStage.tsx, ViennaCarousel.tsx, Riesenrad.tsx; ground in scenery/ViennaSquare.tsx.
const VN_SQUARE = { minX: 5.9, maxX: 35.6, minZ: 56.6, maxZ: 85.6 } as const
/** Goods of the market huts (props/ViennaMarket.tsx); the keepers' lines are in characters/staffData.ts. */
const VN_KINDS = ['punsch', 'kaesekrainer', 'maroni', 'lebkuchen', 'glass', 'krippe'] as const
type VnStallKind = (typeof VN_KINDS)[number]
/** Two rows face each other across the Rathauspark (z 59.2 faces +z, z 82.5 faces -z), split by the lane axis x 21.5; one more hut beside the Rathaus. */
const VN_ROW_N_XS = [10.2, 13.6, 17.0, 26.2, 29.6, 33.0] as const
const VN_ROW_S_XS = [10.2, 13.6, 17.0, 20.4, 23.8, 27.2, 30.6] as const
const VN_ROW_N_KINDS: readonly VnStallKind[] = ['punsch', 'kaesekrainer', 'maroni', 'lebkuchen', 'glass', 'krippe']
const VN_ROW_S_KINDS: readonly VnStallKind[] = ['kaesekrainer', 'punsch', 'krippe', 'maroni', 'glass', 'lebkuchen', 'punsch']
const vnStalls = [
  ...VN_ROW_N_XS.map((x, i) => ({ x, z: 59.2, rotY: 0, kind: VN_ROW_N_KINDS[i] ?? 'punsch' })),
  ...VN_ROW_S_XS.map((x, i) => ({ x, z: 82.5, rotY: Math.PI, kind: VN_ROW_S_KINDS[i] ?? 'punsch' })),
  { x: 37.6, z: 58.9, rotY: 0, kind: 'punsch' },
] as ReadonlyArray<{ x: number; z: number; rotY: number; kind: VnStallKind }>
/** The skating trail: a closed, winding ribbon of ice round the Christmas tree (centre line = an ellipse with a three-lobed wobble). */
const VN_TRAIL = { x: 25.5, z: 71.0, a: 6.8, b: 5.8, wobble: 0.9, width: 2.6 } as const
const vnTrailPoints = Array.from({ length: 48 }, (_, i) => {
  const t = (i / 48) * Math.PI * 2
  const w = VN_TRAIL.wobble * Math.sin(3 * t + 0.6)
  return { x: r2(VN_TRAIL.x + (VN_TRAIL.a + w) * Math.cos(t)), z: r2(VN_TRAIL.z + (VN_TRAIL.b + w) * Math.sin(t)) }
})
/** Lamps round the trail (outside the ice), at the stage-end angles. */
const vnTrailLamps = [270, 330, 30, 90, 150, 210].map((deg) => {
  const t = (deg * Math.PI) / 180
  return { x: r2(VN_TRAIL.x + 9.4 * Math.cos(t)), z: r2(VN_TRAIL.z + 8.4 * Math.sin(t)) }
})
const vnLamps = [
  // mouth of the Vienna lane and the north row
  { x: 19.4, z: 57.4 },
  { x: 23.6, z: 57.4 },
  { x: 35.2, z: 57.4 },
  { x: 9.0, z: 57.4 },
  // west edge (along the kerb); the south row has no lamps (a lamp in the 2 m strip between huts and houses would seal it)
  { x: 6.6, z: 66.0 },
  { x: 6.6, z: 72.4 },
  ...vnTrailLamps,
]
const vnFestoons = [
  [{ x: 9.0, z: 57.4 }, { x: 19.4, z: 57.4 }] as const,
  [{ x: 19.4, z: 57.4 }, { x: 23.6, z: 57.4 }] as const,
  [{ x: 23.6, z: 57.4 }, { x: 35.2, z: 57.4 }] as const,
  [{ x: 9.0, z: 57.4 }, { x: 6.6, z: 66.0 }] as const,
  [{ x: 6.6, z: 66.0 }, { x: 6.6, z: 72.4 }] as const,
  [{ x: 6.6, z: 72.4 }, vnTrailLamps[4] ?? { x: 17.4, z: 75.2 }] as const,
  // a string of lights round the skating trail
  ...vnTrailLamps.map((l, i) => [l, vnTrailLamps[(i + 1) % vnTrailLamps.length] ?? l] as const),
]
/** Ringstrasse townhouses (painted plaster): the north-west edge faces +z, the east edge faces -x onto the park, the south edge faces -z. */
const vnHouses: ReadonlyArray<HouseDef> = [
  ...[11.0, 15.4].map(
    (x, i): HouseDef => ({ x, z: 50.2, rotY: 0, w: [4.4, 4.2][i] ?? 4.4, d: 4.4, floors: i === 0 ? 3 : 2, plaster: i === 0 ? 'cream' : 'beige', roof: 'clayDeep', stork: false, plain: true }),
  ),
  ...[64.5, 69.0, 73.5].map(
    (z, i): HouseDef => ({
      x: 38.0,
      z,
      rotY: -Math.PI / 2,
      w: [4.4, 4.6, 4.2][i] ?? 4.4,
      d: 4.4,
      floors: i === 1 ? 3 : 2,
      plaster: (['tangerine', 'cream', 'beige'] as const)[i] ?? 'cream',
      roof: i % 2 === 0 ? 'clay' : 'clayDeep',
      stork: false,
      plain: true,
    }),
  ),
  // (the row starts at x 10.6: the open corner x 5.3..10.6 keeps the strip behind the huts connected to the main street)
  ...[12.9, 17.3, 21.9, 26.4, 31.0].map(
    (x, i): HouseDef => ({
      x,
      z: 87.8,
      rotY: Math.PI,
      w: [4.6, 4.2, 4.8, 4.4, 4.6][i] ?? 4.4,
      d: 4.4,
      floors: 2,
      plaster: (['cream', 'tangerine', 'cream', 'beige', 'tangerine'] as const)[i] ?? 'cream',
      roof: i % 2 === 0 ? 'clay' : 'clayDeep',
      stork: false,
      plain: true,
    }),
  ),
]

// ---- far south: the Christmas Grove ----
const GROVE = { x: 0, z: 107 } as const
/** A spot on a circle round the great tree, facing it. `deg` 0 = east (+x), 90 = south (+z), 270 = the lane from the main street. */
export function groveSpot(deg: number, r: number): { x: number; z: number; rotY: number } {
  const a = (deg * Math.PI) / 180
  const dx = Math.cos(a) * r
  const dz = Math.sin(a) * r
  return { x: +(GROVE.x + dx).toFixed(2), z: +(GROVE.z + dz).toFixed(2), rotY: Math.atan2(-dx, -dz) }
}
const gvLamps = Array.from({ length: 12 }, (_, k) => {
  const { x, z } = groveSpot(15 + k * 30, 14)
  return { x, z }
})
const gvFestoons = gvLamps.map((l, i) => [l, gvLamps[(i + 1) % gvLamps.length] ?? l] as const)

/**
 * The model base and glass vitrine the whole map stands in (a museum diorama on a table).
 * Everything drawn, backdrops included, stays inside minX..maxX / minZ..maxZ; the river, bridge, grass and far bank span it edge to edge.
 */
const diorama = {
  minX: -56,
  maxX: 56,
  // grown for the North (Strasbourg, Nuremberg) and South (Prague, Vienna, then the Christmas Grove) sections; see `fuyuCore` for the original extent
  minZ: -92,
  maxZ: 130,
  /** raised wooden rim round the base board; hides the cut edges of the terrain and the river */
  rimH: 0.7,
  /** top of the glass case (Tokyo Tower's tip reaches ~27 m) */
  glassTop: 30,
  /** the plinth runs from the rim down to this y, where it sits on the table */
  tableY: -4.5,
} as const

/**
 * The case's z extent before the North and South sections were added. Everything from the first version of the map (far bank,
 * Tokyo Tower, pagoda, berm, hedge rows, margin pine clumps) still lives inside it and is laid out against these edges.
 */
const fuyuCore = { minZ: -42, maxZ: 47 } as const

export const LAYOUT = {
  diorama,
  fuyuCore,
  river: {
    z: -16.5,
    width: 8,
    length: diorama.maxX - diorama.minX,
    /** snow-dusted mooring bollards along the water-side edge of the stone coping */
    bollards: [-36, -24, -12, -4, 4, 12, 24, 36] as const,
    /** slow lantern barge stadium loop inside the display case (south channel -> under bridge -> north channel) */
    barge: { southZ: -14.0, northZ: -19.0, turnX: 44, speed: 0.75 },
  },
  /** stargazers' corner on the west side of the north promenade, between the two benches (telescope, star chart, cocoa crate); the lane east of it stays open */
  starCorner: { x: -2.2, z: -32.7 },

  embankmentZ: -12,
  bridge: { z: -16.5, towerXs: [-8, 8] as const },

  /**
   * The way north: a footbridge across the river on the hallway axis (over the Tower-Bridge deck), then a hedge-lined promenade
   * through the old far bank (backdrops, no colliders, unreachable) to the North sections (z < sectionZ). `noGo` are the
   * rectangles NPCs cannot enter (water, far bank flanks): see `NO_GO` in core/store.ts. The landmarks and scattered pines stand clear of it.
   */
  north: {
    footbridge: {
      halfWidth: 2.4,
      /** top of the deck (clears the Tower-Bridge deck at y 1.15 and its lights) */
      deckY: 1.4,
      /** south ramp: [z where it leaves the ground, z where the deck is level] */
      rampS: [-9.0, -12.3] as const,
      /** north ramp: [z where the deck ends, z where it meets the far bank] */
      rampN: [-19.2, -22.0] as const,
    },
    /** open water between the embankment wall and the far bank */
    waterZ: [-20.6, -12.3] as const,
    /** hedge kerbs of the promenade (same look as the hallway) and the z range of the far bank they run over */
    promenade: { kerbX: 5.3, minZ: -42.4, maxZ: -20.6 },
    /** the far bank ends here; the North sections (Strasbourg west, Nuremberg east) lie north of it */
    sectionZ: -42.4,
    /** rectangles NPCs cannot enter (a walker's centre stays 0.4 m outside them) */
    noGo: [
      { minX: -41, maxX: -5.3, minZ: -42.4, maxZ: -12.3 }, // west: far bank and the river beside it (one block, so no corner to jam in)
      { minX: -5.3, maxX: -2.4, minZ: -20.6, maxZ: -12.3 }, // river between the west block and the footbridge
      { minX: 5.3, maxX: 41, minZ: -42.4, maxZ: -12.3 }, // east: far bank and the river
      { minX: 2.4, maxX: 5.3, minZ: -20.6, maxZ: -12.3 }, // river between the footbridge and the east block
    ] as readonly { minX: number; maxX: number; minZ: number; maxZ: number }[],
    /** benches along the promenade's west hedge, facing the pagoda and Tokyo Tower */
    benches: [
      { x: -4.2, z: -27.0, rotY: Math.PI / 2 },
      { x: -4.2, z: -38.4, rotY: Math.PI / 2 },
    ],
    /** far-bank lamps that stand in the promenade (circles) */
    blockers: [
      { x: -4, z: -22.6, r: 0.25 },
      { x: 4, z: -22.6, r: 0.25 },
    ] as readonly { x: number; z: number; r: number }[],
  },

  /**
   * Strasbourg Winter Market, the west half of the North section (x -41..-5.3, z -86..-42.4), reached from the promenade end along
   * the main street (the hallway axis continued to z -80). Prop positions here; see props/Cathedral.tsx, PetiteFrance.tsx,
   * AlsaceStalls.tsx, StrasbourgTree.tsx, NativityCrib.tsx and scenery/StrasbourgStreet.tsx.
   */
  strasbourg: {
    street: sbStreet,
    lamps: sbLamps,
    /** cobbled Christmas square; the giant tree stands in its middle and the 12 chalets ring it at `ringR` */
    square: SB_SQUARE,
    ringR: SB_RING_R,
    stalls: sbStalls,
    /** the giant Christmas tree (height m) */
    tree: { x: SB_SQUARE.x, z: SB_SQUARE.z, height: 14 },
    /** Notre-Dame cathedral, front (rose window) on +z, one tall asymmetric spire on the west tower, ~25 m; footprint 11.6 x 9 */
    cathedral: { x: -27.5, z: -81.5, rotY: 0, width: 11.6, depth: 9 },
    houses: sbHouses,
    /** the frozen canal in front of the west row of houses (a walkable ice strip) */
    canal: { x: -34.8, minZ: -70, maxZ: -44.8, width: 1.6 },
    /** cobbled lanes: [ax, az, bx, bz, width] */
    lanes: [
      [-5.3, -47, -33, -47, 3.0], // A: south lane from the street
      [-5.3, -60, -12, -60, 3.6], // B: into the square (aligned with the east ring gate)
      [-5.3, -73.5, -38, -73.5, 2.4], // C: cathedral forecourt
      [-32.8, -47, -32.8, -73.5, 1.8], // D: the quay along the canal
    ] as const,
    /** tiny nativity crib west of the cathedral, front faces +z; stand at z + 2.2 */
    crib: { x: -37.0, z: -76.2, rotY: 0 },
    /** tarte flambee (flammekueche) oven cart in the pocket between the forecourt lane and the north houses, front faces +z */
    ovenCart: { x: -12.5, z: -77.0, rotY: 0 },
  },

  /**
   * Nuremberg Christkindlesmarkt, the east half of the North section (x 5.3..41, z -86..-42.4), off the same main street (its east
   * kerb openings mirror the west ones). See props/NurembergMarket.tsx, SchoenerBrunnen.tsx, Frauenkirche.tsx, Kaiserburg.tsx,
   * PetiteFrance.tsx (NurembergHouses) and scenery/NurembergStreet.tsx.
   */
  nuremberg: {
    street: sbStreet,
    lamps: nbLamps,
    /** Hauptmarkt: a cobbled square with the gilded fountain in its middle */
    square: NB_SQUARE,
    /** Schoener Brunnen: a ~9.6 m gilded Gothic spire in an octagonal basin behind an iron fence (golden wish ring on the fence) */
    fountain: { x: NB_SQUARE.x, z: NB_SQUARE.z, height: 9.6 },
    /** Frauenkirche front, facing +z: stepped gable ~15 m, clock and Maenleinlaufen, a porch whose roof is the Christkind balcony */
    frauenkirche: { x: 21, z: -82.2, rotY: 0, width: 10.2, depth: 7.6 },
    /** Kaiserburg castle on the north-east edge: a round tower, a pentagonal tower and a curtain wall, front on +z */
    kaiserburg: { x: 35, z: -82.8, rotY: 0, width: 10, depth: 6 },
    /** Rostbratwurst grill cart, front faces +z */
    grill: { x: 29.0, z: -76.5, rotY: 0 },
    stalls: nbStalls,
    houses: nbHouses,
    /** cobbled lanes: [ax, az, bx, bz, width]. A' south lane (between the stall rows), B' into the square, C' to the church forecourt, D' the quay */
    lanes: [
      [5.3, -46.8, 33.5, -46.8, 3.4],
      [5.3, -60, 14, -60, 3.6],
      [5.3, -73.5, 35.3, -73.5, 2.4],
      [34.4, -45.1, 34.4, -72.3, 1.8],
    ] as const,
  },

  /**
   * The way south: the hedge-lined boulevard (z 45.2) behind the old south fence and pine row, reached through the two south gates
   * and two openings beside the hall (`fenceGaps`), and the main street along the hallway axis (x 0, z 47.3..90.2) between the two
   * halves (Prague west, Vienna east). The old fence and pine row stay; `pineGaps` are the stretches of that pine dressing left out
   * so the openings read (rects: centre x, z and half sizes). See scenery/SouthStreet.tsx.
   */
  south: {
    oldFenceZ: OLD_FENCE_Z,
    /** x of the extra openings in the old fence, on either flank of the market hall (the gates have their own) */
    fenceGaps: [-18, 18] as const,
    pineGaps: [
      { x: -27.5, z: 42.55, hx: 2.2, hz: 1.1 },
      { x: -18, z: 42.55, hx: 2.2, hz: 1.1 },
      { x: 18, z: 42.55, hx: 2.2, hz: 1.1 },
      { x: 36.5, z: 42.55, hx: 2.2, hz: 1.1 },
      { x: 0, z: 45.2, hx: 41, hz: 2.2 }, // the boulevard strip itself (the south-strip clump pines stood on it)
    ] as readonly { x: number; z: number; hx: number; hz: number }[],
    sectionZ: SOUTH_STREET.minZ,
    boulevard: southBoulevard,
    street: SOUTH_STREET,
    lamps: southLamps,
  },

  /**
   * Prague Old Town Square Christmas Market, the west half of the South section (x -41..-5.3, z 47.3..90). Reached from the
   * boulevard by the Prague lane (x -21.5, between the church and the Old Town Hall) or from the main street's west kerb openings.
   */
  prague: {
    square: PG_SQUARE,
    /** the lane from the boulevard to the square, running between the church and the town hall */
    lane: { x: -21.5, width: 4.0, minZ: 47.3, maxZ: 58.0 },
    lamps: pgLamps,
    /** Tyn church: front on +z, central stepped gable and two slim Gothic spires (~23 m); footprint 10 x 7 */
    tynChurch: { x: -29, z: 52.5, rotY: 0, width: 10, depth: 7 },
    /** Old Town Hall: a block with the ~24.5 m tower and the Astronomical Clock on its +z face; footprint 9 x 6 (tower at the west end) */
    townHall: { x: -13.5, z: 52.5, rotY: 0, width: 9, depth: 6 },
    /** Jan Hus monument, the bronze group on a stone plinth (~5.5 m) in the middle of the lane axis */
    hus: { x: -21.5, z: 67.6 },
    /** the square's Christmas tree (m) */
    tree: { x: -13.5, z: 67.6, height: 12 },
    /** nativity crib facing +x onto the square, and its small animal pen (sheep, goat) south of it; the pen's gate faces +x too */
    crib: { x: -33.2, z: 63.3, rotY: Math.PI / 2 },
    pen: { x: -33.0, z: 69.8, rotY: Math.PI / 2, halfX: 1.6, halfZ: 1.5 },
    stalls: pgStalls,
    houses: pgHouses,
  },

  /**
   * Vienna Rathausplatz Christkindlmarkt, the east half of the South section (x 5.3..41, z 47.3..90). Reached from the boulevard
   * by the Vienna lane (x 21.5, beside the Rathaus) or from the main street's east kerb openings. The Rathaus closes the north
   * edge (front +z), the Rathauspark skating trail winds round the tree, the Children's Choir sings beside the street, and the
   * Riesenrad turns at the south-east corner.
   */
  vienna: {
    square: VN_SQUARE,
    /** the lane from the boulevard to the square, beside the Rathaus */
    lane: { x: 21.5, width: 4.0, minZ: 47.3, maxZ: 58.0 },
    lamps: vnLamps,
    /** Rathaus: neo-Gothic, front on +z; a ~26 m central tower with the Rathausmann, two lower towers, arcaded wings; footprint 15 x 6 */
    rathaus: { x: 32, z: 52.5, rotY: 0, width: 15, depth: 6 },
    /** the park's tree (m) and the skating trail round it: centre line `points` (a closed loop, walkable ice `width` m wide) */
    tree: { x: VN_TRAIL.x, z: VN_TRAIL.z, height: 11 },
    trail: { ...VN_TRAIL, points: vnTrailPoints },
    /** Vienna Children's Choir stage (a low podium, five singers and a conductor's spot in front), front faces +x onto the street side */
    choir: { x: 10.8, z: 67.2, rotY: Math.PI / 2, width: 4.6, depth: 3.0 },
    /** Krippe (nativity crib) facing +x, south of the choir stage */
    crib: { x: 7.8, z: 75.6, rotY: Math.PI / 2 },
    /** small round carousel pavilion (radius 2.6) */
    carousel: { x: 13.4, z: 76.0, r: 2.6 },
    /** Wiener Riesenrad: plane faces +x; hub height 8.4, wheel radius 6.6 (~15 m overall) */
    riesenrad: { x: 37.5, z: 84.0, rotY: Math.PI / 2 },
    stalls: vnStalls,
    houses: vnHouses,
  },

  /**
   * The Christmas Grove, south of Prague and Vienna at the end of the main street: a round clearing (radius `plazaR`) in a pine wood.
   * Everything stands on circles round the tree (`groveSpot`): the tree's own railing, the strolling ring, benches, lamps, huts.
   */
  grove: {
    ...GROVE,
    plazaR: 14.9,
    /** the great tree: height (m), and the round railing people stop at */
    tree: { height: 20, railR: 7.5 },
    /** the walkable clearing: inside x +-halfX, from the arch to the south fence */
    halfX: 22,
    minZ: 90.9,
    maxZ: 122,
    lane: { halfWidth: 2.6, archZ: 91.6 },
    lamps: gvLamps,
    /** log benches facing the tree */
    benches: [25, 65, 115, 155, 215, 325].map((d) => groveSpot(d, 11.7)),
    fireBowls: [groveSpot(35, 17), groveSpot(145, 17)],
    /** wooden huts north of the clearing, front +z: hot punch (west) and gingerbread (east) */
    stalls: [
      { x: -13, z: 94.6, rotY: 0, variant: 3 },
      { x: 13, z: 94.6, rotY: 0, variant: 2 },
    ],
    /** the singers' podium on the west side, front +x */
    podium: { x: -17.6, z: 107, rotY: Math.PI / 2, width: 5, depth: 2.4 },
    /** letterbox for Father Christmas, front +z */
    letterbox: { x: 17.4, z: 102.4 },
    snowmen: [
      { x: 18.4, z: 107.6, s: 1, r: 0.55 },
      { x: 17.6, z: 109.2, s: 0.7, r: 0.4 },
    ],
    /** kept out of the pine wood and its fence: either side of the lane, and west and east of the clearing */
    noGo: [
      { minX: -41, maxX: -2.6, minZ: 90.5, maxZ: 92.4 },
      { minX: 2.6, maxX: 41, minZ: 90.5, maxZ: 92.4 },
      { minX: -41, maxX: -22, minZ: 90.5, maxZ: 123 },
      { minX: 22, maxX: 41, minZ: 90.5, maxZ: 123 },
    ] as readonly { minX: number; maxX: number; minZ: number; maxZ: number }[],
  },

  /**
   * The Tallinn corner, in the south-west of the grove's clearing: the Raeapteek (the old pharmacy on Tallinn's Town Hall Square,
   * front +x), a marzipan table in front of it and the square's Christmas tree on its north side, behind it from the default view.
   */
  tallinn: {
    /** its own patch of paving, running in under the plaza's edge */
    yard: { minX: -21.9, maxX: -12.6, minZ: 110.4, maxZ: 121.4 },
    pharmacy: { x: -20.1, z: 117, rotY: Math.PI / 2, width: 6.2, depth: 3.2 },
    /** the keeper stands between the table and the wall (npcData.ts `tn-piret`) */
    table: { x: -17.1, z: 115.1, rotY: Math.PI / 2 },
    tree: { x: -18.4, z: 111.7, height: 6 },
  },

  /**
   * Six visitor entrances round the edge of the walkable area. (x, z) is the open threshold between the two posts (inside WORLD,
   * clear of colliders, opening 2.5 m); `out` is 3 m further out along the same line, where a visitor fades in or out.
   * rotY 0 = passage along z (north / south gates), PI/2 = passage along x (west / east gates).
   * theme: hall = lamp-lit arch, london = iron railing arch, tokyo = timber gate.
   */
  gates: [
    { id: 'north', x: 0, z: -8.6, rotY: 0, /* at the foot of the footbridge's ramp */ out: { x: 0, z: -13.4 }, theme: 'hall' },
    { id: 'north-east', x: 35, z: -10.4, rotY: 0, out: { x: 35, z: -13.4 }, theme: 'tokyo' },
    { id: 'west', x: -39.5, z: 4.5, rotY: Math.PI / 2, out: { x: -42.5, z: 4.5 }, theme: 'london' },
    { id: 'south-west', x: -27.5, z: 40.6, rotY: 0, out: { x: -27.5, z: 43.6 }, theme: 'london' },
    { id: 'south-east', x: 36.5, z: 40.6, rotY: 0, out: { x: 36.5, z: 43.6 }, theme: 'tokyo' },
    { id: 'east', x: 39.5, z: 6.5, rotY: Math.PI / 2, out: { x: 42.5, z: 6.5 }, theme: 'tokyo' },
  ] as { id: string; x: number; z: number; rotY: number; out: { x: number; z: number }; theme: 'hall' | 'london' | 'tokyo' }[],

  // ---- centre: the hallway ----
  hallway: {
    halfWidth: 5,
    minZ: -10.5,
    maxZ: 33,
    /** x of the hedge kerb on each side (mirrored) */
    kerbX: 5.3,
    /** z ranges where the kerb is open onto a side lane: [from, to] */
    gaps: [
      [-7, -2], // west: lane to the pub, bus and cabs. east: Kaminarimon and the Nakamise lane
      [3, 12], // west: carousel and rink. east: cocoa hut, koi pond, illumination tunnel
      [19.5, 24.5], // west: chalet street. east: izakaya alley
      [28, 33], // south plazas: pavilion (west), vending machines and konbini (east)
    ] as const,
  },
  riversideLamps,
  hallwayLamps,
  festoons: [...riversideFestoons, ...hallwayFestoons, ...sbFestoons, ...nbFestoons, ...southFestoons, ...vnFestoons, ...gvFestoons],
  bigTree: { x: 0, z: -3 },
  plazaRadius: 5,
  statue: { x: 0, z: 7 },
  lightTree: { x: 0, z: 18, height: 9 },
  // benches line both kerbs, facing into the hallway (west: +x, east: -x)
  // (the west statue-walk bench sits at z 9 so the light tree does not hide it from the camera)
  hallwayBenches: [
    ...[0.5, 9.0, 17.8].map((z) => ({ x: -4.0, z, rotY: Math.PI / 2 })),
    ...[0.5, 13.8, 17.8].map((z) => ({ x: 4.0, z, rotY: -Math.PI / 2 })),
  ],
  // covered glass market hall closes the south end (open front faces north)
  marketHall: { x: 0, z: 36.5, width: 14, depth: 6 },
  sleigh: { x: -4.0, z: 36.2 },
  bells: [
    { x: 3, z: 35, y: 4.2 },
    { x: 5, z: 36, y: 4.6 },
  ],
  hallTrees: [
    { x: -5.6, z: 37.9 },
    { x: -4.0, z: 37.9 },
    { x: -8.2, z: 36.5 },
    { x: 8.2, z: 36.5 },
  ],
  flowerbeds: [
    { x: -2.6, z: 11 },
    { x: 2.6, z: 11 },
    { x: -2.0, z: 26 },
    { x: 2.0, z: 26 },
    { x: -21.5, z: 33.5 },
    { x: 23.5, z: 35.5 },
  ],

  // ---- west: London winter market ----
  // Alpine-style chalets (Winter Wonderland) in a street: two rows facing each other across an aisle at z = 22.
  // Entrance arch spans z, so the street runs along x.
  marketStalls: [-12.5, -16, -19.5, -23, -26.5, -30].flatMap((x) => [
    { x, z: 19.2, rotY: 0 },
    { x, z: 24.8, rotY: Math.PI },
  ]),
  festiveArch: { x: -8, z: 22, span: 6, height: 4.2 },
  // Elizabeth Tower (the Big Ben clock tower), ~24 m tall, 4.2 m square. Backdrop-sized but collidable at its foot.
  elizabethTower: { x: -35, z: -6.8 },
  pub: { x: -27, z: -4.2, rotY: Math.PI / 2 },
  doubleDecker: { x: -15, z: -7.2, rotY: 0 },
  // black cabs (long axis along local x, front at +x) parked along the south side of the pub lane, west of the wheel
  blackCabs: [
    { x: -15.6, z: -2.0, rotY: 0 },
    { x: -20.4, z: -2.0, rotY: 0 },
  ],
  phoneBoxes: [
    { x: -7.6, z: -8.9, rotY: 0 },
    { x: -7.6, z: -7.5, rotY: 0 },
  ],
  pillarBoxes: [{ x: -7.4, z: 13 }],
  // the London Eye-style wheel
  ferrisWheel: { x: -10.5, z: -2 },
  carousel: { x: -33.2, z: 2.2 },
  iceRink: { x: -23, z: 11.5, width: 14, depth: 9 },
  /** Trafalgar Square's kind of tree, on the open ground between the cabs and the rink (props/PragueTree.tsx, scaled) */
  londonTree: { x: -21.5, z: 2.5 },
  igloo: { x: -34.8, z: 11.5, r: 1.9 },
  snowman: { x: -11.9, z: 32.5 },
  // Union-flag-coloured pennant strings: [from, to], each end { x, z, y } (post top height)
  bunting: [
    [{ x: -8, z: 19, y: 4.1 }, { x: -14.25, z: 20.6, y: 2.75 }],
    [{ x: -8, z: 25, y: 4.1 }, { x: -14.25, z: 20.6, y: 2.75 }],
    [{ x: -14.25, z: 20.6, y: 2.75 }, { x: -21.25, z: 23.4, y: 2.75 }],
    [{ x: -21.25, z: 23.4, y: 2.75 }, { x: -28.25, z: 20.6, y: 2.75 }],
  ],
  // extra Victorian lamps staggered along the chalet street kerb edges so the z = 22 aisle stays clear
  streetLamps: [
    { x: -14.25, z: 20.6, light: true },
    { x: -21.25, z: 23.4, light: false },
    { x: -28.25, z: 20.6, light: false },
  ],

  // ---- east: Tokyo winter market ----
  // Kaminarimon (the Senso-ji thunder gate with its giant red lantern): you walk through along x.
  kaminarimon: { x: 10, z: -4.5, rotY: Math.PI / 2 },
  toriiGates: [
    // alley entrance, passage runs along x
    { x: 9.5, z: 22, rotY: Math.PI / 2, span: 5.2 },
  ],
  // stone lanterns (tōrō) flanking the shrine forecourt at the end of the Nakamise lane (z = -4.5)
  /** stone lanterns lighting the south-east garden path (Tokyo, south of the konbini plaza) */
  gardenLanterns: [
    { x: 39.0, z: 36.0 },
    { x: 39.0, z: 39.5 },
    { x: 34.4, z: 39.4 },
    { x: 30.3, z: 35.8 },
  ],
  /** snow garden + London riverside furniture + far-bank set pieces (props/Streetscape.tsx) */
  streetscape: {
    /** raked-gravel bed south-east of the konbini apron (centre, 3.4 x 2.2 m) */
    gravel: { x: 36.4, z: 37.0 },
    steppingStones: [
      { x: 33.9, z: 34.0 },
      { x: 35.0, z: 35.4 },
      { x: 35.9, z: 34.4 },
      { x: 37.6, z: 37.6 },
      { x: 38.0, z: 38.6 },
    ],
    gardenRocks: [
      { x: 38.0, z: 34.6, s: 0.8 },
    ],
    gardenShrubs: [
      { x: 39.6, z: 40.4, s: 0.8 },
    ],
    gardenBench: { x: 35.4, z: 38.4, rotY: Math.PI / 2 },
    /** stone water basin on the south edge of the garden lawn; kept east of the tea pavilion door / kotatsu pocket so it does not seal them off from the nav grid */
    gardenBasin: { x: 31.0, z: 39.6 },
    bikeRack: { x: 39.2, z: 30.6, rotY: Math.PI / 2 },
    gardenSnowman: { x: 39.3, z: 37.6 },
    benches: [
      { x: -23.0, z: -9.6, rotY: 0 },
      { x: -31.2, z: -9.6, rotY: 0 },
    ],
    newsStand: { x: -21.0, z: -9.0, rotY: 0 },
    bins: [
      { x: -25.6, z: -9.7 },
      { x: -29.0, z: -9.7 },
      { x: -10.0, z: -4.6 },
    ],
    busker: { x: -30.8, z: -7.6, rotY: 0 },
    snowPiles: [
      { x: -38.0, z: -9.4, s: 1.2 },
      { x: -24.4, z: -7.6, s: 0.9 },
      { x: -9.8, z: -6.3, s: 1 },
      { x: -37.8, z: -3.0, s: 0.8 },
    ],
    /** far bank: lamp row (z) with xs, small lit cottages and extra snowy pines (all north of WORLD, no colliders) */
    farLampZ: -22.6,
    farLampXs: [-52, -48, -44, -40, -36, -32, -4, 4, 40, 44, 48, 52],
    farCottages: [
      { x: -46, z: -26 },
      { x: -20, z: -24.6 },
      { x: -8.2, z: -25.2 },
      { x: 50, z: -27 },
    ],
    farPines: [
      { x: -50, z: -31, s: 1.3 },
      { x: -45, z: -34, s: 1.0 },
      { x: -40, z: -26, s: 1.1 },
      { x: 8.4, z: -33, s: 1.2 },
      { x: 8, z: -37.6, s: 1.0 },
      { x: 36.6, z: -26.4, s: 1.1 }, // clear of Mount Fuji's foot (r 8 round 46, -35)
    ],
  },
  stoneLanterns: [
    // flank the lane end symmetrically (lane centre z = -4.5)
    { x: 32.4, z: -6.9 },
    { x: 32.4, z: -2.1 },
    { x: 39.3, z: -5.7 },
    { x: 39.3, z: -3.3 },
    // pocket fillers: a pair flanking the star flyer path, on open grass east of the koi pond (props/PocketProps.tsx)
    { x: 35.0, z: 4.8 },
    { x: 37.5, z: 7.0 },
  ],
  // the shrine faces south onto the lane's end, so the default camera sees its front
  shrine: { x: 36.2, z: -7.2, rotY: 0 },
  kadomatsu: [
    { x: 8.0, z: 19.2 },
    { x: 8.0, z: 24.8 },
  ],
  // frozen koi pond with a little arched bridge (walkable)
  pond: { x: 22.5, z: 5, r: 2.1 },
  bambooGroves: [
    { x: 38.2, z: 3.7, r: 1.2 },
    { x: 38.5, z: 19, r: 1.3 },
    { x: 13.2, z: -9.6, r: 0.6 },
    { x: 24.0, z: -9.4, r: 0.45 },
    // pocket filler: a small stand west of the star flyer, off the lantern path
    { x: 30.8, z: 13.6, r: 0.7 },
  ],
  // pines wrapped in snow-ropes (yukitsuri)
  yukitsuriPines: [
    { x: 35.5, z: 1.5 },
    { x: 26.2, z: 2.0 },
    { x: 19.5, z: 36.5 },
  ],
  // Nakamise lane stalls (yatai): two rows facing the lane at z = -4.5 (the 2nd south-row stall, x 18.5, sells New Year fukubukuro lucky bags)
  yatai: [15, 18.5, 22, 25.5, 29].flatMap((x, i) => [
    { x, z: -7.9, rotY: 0, kind: (['takoyaki', 'yakitori', 'taiyaki', 'oden', 'mochi'] as const)[i % 5] ?? 'takoyaki' },
    { x, z: -1.1, rotY: Math.PI, kind: (['taiyaki', 'fukubukuro', 'oden', 'takoyaki', 'yakitori'] as const)[i % 5] ?? 'oden' },
  ]) as ReadonlyArray<{ x: number; z: number; rotY: number; kind: 'takoyaki' | 'yakitori' | 'taiyaki' | 'oden' | 'mochi' | 'fukubukuro' }>,
  // paper-lantern (chōchin) runs hung between wooden poles over the Nakamise lane (poles along lane edges)
  lanternRuns: [
    [{ x: 15.0, z: -6.2, y: 3.7 }, { x: 22.0, z: -2.8, y: 3.7 }],
    [{ x: 22.0, z: -2.8, y: 3.7 }, { x: 29.5, z: -6.2, y: 3.7 }],
  ],
  // izakaya alley (Omoide-yokocho style): two rows of small shopfronts facing the aisle at z = 22,
  // with a walk-in flagship izakaya spanning the middle of Row A (replacing x 18.2 and 22.4).
  // Single-storey with a signboard, ~3.8 m wide x 3.6 m deep, front at local +z. Row A faces +z, row B faces -z.
  flagshipIzakaya: { x: 20.3, z: 17.8, rotY: 0 },
  izakayas: [
    ...[14, 26.6, 30.8].map((x, i) => ({ x, z: 17.8, rotY: 0, variant: i })),
    ...[14, 18.2, 22.4, 26.6, 30.8].map((x, i) => ({ x, z: 26.2, rotY: Math.PI, variant: i + 2 })),
  ],
  // roofed tunnel of glowing arches (winter illumination): walk through along x at z = 10.5
  illuminationTunnel: { x0: 9, x1: 27, z: 10.5, width: 5, height: 3.6 },
  // vending machine banks (3 machines side by side, front faces local +z) and a convenience store
  vendingMachines: [
    { x: 9.5, z: 29.5, rotY: 0 },
    { x: 24.5, z: 32, rotY: 0 },
  ],
  konbini: { x: 33.0, z: 31.5, rotY: 0 },
  /** cut-away Tokyo tea pavilion (chashitsu) south-west of the konbini apron, 5 x 5 m; sliding shoji door faces +x (rotY PI/2) */
  teaPavilion: { x: 27.1, z: 38.0, rotY: Math.PI / 2 },
  // walk-in cocoa cabin with barrel tables (sells amazake and cocoa)
  cocoaHut: { x: 14.0, z: 3.0, rotY: 0 },
  standingTables: [
    { x: 18.4, z: 2.0 },
    { x: 17.2, z: 7.0 },
  ],
  // star-flyer swing tower ride (collider radius ~2.5 at the base, 9.5 m mast). Stands on the south-east green, clear of the Nakamise lane and koi pond:
  // its crown sits ~9 m up-screen of the base, so a lower mast and a base near z 13.5 keep the lane and the taiyaki queue in view.
  starFlyer: { x: 37.0, z: 13.5, height: 9.5 },
  // backdrops across the river, no colliders
  pagoda: { x: 14, z: -27 },
  tokyoTower: { x: 30, z: -31 },
  /** far-bank skyline backdrops (no colliders): London terrace, cathedral and Shard (west/centre), Mount Fuji (east) */
  farSkyline: {
    terrace: { x: -34, z: -28 },
    cathedral: { x: -14, z: -32 },
    shard: { x: -8.0, z: -37.8 },
    fuji: { x: 46, z: -35 },
  },
  /** low-poly boulders and faceted pines scattered on the far bank (north of the river); counts are tier-1 maxima, thinned by tier. */
  farBank: {
    rocks: 60,
    pines: 36,
    minX: -54,
    maxX: 54,
    minZ: -40.5,
    maxZ: -23.5,
    /** half-sizes of the backdrop footprints to keep clear, then the promenade with its hedges, the cottages and the big pines */
    keepOut: [
      { x: 14, z: -27, hx: 5.5, hz: 5.5 },
      { x: 30, z: -31, hx: 9, hz: 9 },
      { x: -29, z: -28, hx: 7, hz: 3 },
      { x: -14, z: -32, hx: 7, hz: 4 },
      { x: -8.0, z: -37.8, hx: 3, hz: 3 },
      { x: 46, z: -35, hx: 9, hz: 8 },
      { x: 0, z: -31.5, hx: 7, hz: 11 },
      { x: -46, z: -26, hx: 2.6, hz: 2.6 },
      { x: -20, z: -24.6, hx: 2.6, hz: 2.6 },
      { x: -8.2, z: -25.2, hx: 2.6, hz: 2.6 },
      { x: 50, z: -27, hx: 2.6, hz: 2.6 },
      { x: -50, z: -31, hx: 2.6, hz: 2.8 },
      { x: -45, z: -34, hx: 2, hz: 2 },
      { x: -40, z: -26, hx: 2, hz: 2 },
      { x: 8.4, z: -33, hx: 2, hz: 2 },
      { x: 8, z: -37.6, hx: 2, hz: 2 },
      { x: 36.6, z: -26.4, hx: 2, hz: 2 },
      { x: 41, z: -26.2, hx: 2.4, hz: 3 },
      { x: 47, z: -26.4, hx: 1.6, hz: 1.6 },
    ],
  },

  // ---- extras added by the map-design pass ----
  /** Senso-ji-style votive plaques and a prayer bell, front faces +z */
  emaWall: { x: 31.8, z: -6.2, width: 2.4, rotY: 0 },
  /** Marunouchi-style gold-lit trees along the tunnel exit */
  goldTrees: [...[12.5, 16, 19.5, 26, 29.5, 33].map((x) => ({ x, z: 14.8 })), { x: 31.3, z: -9.4 }],
  /** carol bandstand, far south-west plaza; radius ~2.8 */
  bandstand: { x: -19.2, z: 37.6, r: 2.8 },
  /** cosy Christmas cottage, far south-west: footprint x±width/2, z±depth/2 around the centre; door centred on the +z wall; keep a 3 m apron in front clear */
  christmasHouse: { x: -32.9, z: 32.6, width: 10, depth: 8, doorWidth: 1.8 },
  /** reindeer pen at the west edge, ~5x5 */
  reindeerPen: { x: -36.5, z: 23.0 },
  /** wayfinding signboards beside the kerb-gap piers; front faces +z, arrow points away from the hallway */
  signboards: [-1.4, 12.5, 19.0, 27.5].flatMap((z) => [
    { x: -6.1, z },
    { x: 6.1, z },
  ]),
  /** imagawayaki cart, south-east plaza; counter faces +x onto its spur (x 22) between the crate stall and the vending machines */
  imagawayakiCart: { x: 20.6, z: 33.6, rotY: Math.PI / 2 },
  /** rink warming lodge (enterable), 4.8 x 4.0 m, front faces +z */
  warmingHut: { x: -12.0, z: 13.6, rotY: 0 },
  /** glowing lantern posts that lead the way to the star flyer, plus a pair inside the hallway at the south-plaza kerb gaps (|x| 3.9, clear of the gaps and the axis) */
  pathLanterns: [
    { x: 28.0, z: 9.2 },
    { x: 28.0, z: 11.8 },
    { x: 30.0, z: 12.5 },
    { x: 31.9, z: 9.3 },
    { x: -3.9, z: 29.6 },
    { x: 3.9, z: 29.6 },
  ],
  /** snow-dusted pergola over the Nakamise lane entry; spans the lane (z) */
  pergola: { x: 13.0, z: -4.5, spanZ: 3.2 },
  /** snowman family beside the south-west plaza */
  snowmanFamily: { x: -23.2, z: 38.8 },

  // ---- Pastel Comfort additions ----
  /** temizuya (hand-washing basin) under a little roof, east of the Nakamise lane end; front faces +z */
  temizuya: { x: 35.8, z: -0.4, rotY: 0 },
  /** chestnut + mulled-wine brazier cart on the north side of the west carol lane (lane z 30.5); front faces +z */
  brazierCart: { x: -17.5, z: 28.4, rotY: 0 },
  /** field of snow lanterns (kamakura-style domes, glowing openings face +z), north of the izakaya east link */
  snowLanterns: [
    { x: 34.9, z: 18.9, s: 0.9 },
    { x: 35.9, z: 18.7, s: 0.7 },
    { x: 36.1, z: 19.6, s: 1.0 },
    { x: 35.2, z: 19.9, s: 0.75 },
    { x: 36.0, z: 20.3, s: 0.6 },
    { x: 34.8, z: 20.5, s: 0.55 },
    // behind the north yatai row, along the riverside walk (between the riverside lamps)
    { x: 17.6, z: -9.35, s: 0.75 },
    { x: 18.4, z: -9.3, s: 0.55 },
    { x: 29.9, z: -9.4, s: 0.7 },
  ],
  /** ashiyu foot-bath trough with a bench edge; front faces +z (stand at z + 1.6) */
  ashiyu: { x: 36.4, z: 24.5, rotY: 0 },
  /** red-brick crate stalls (mikan and winter greens), south of the east plaza lane; fronts face +z */
  crateStalls: [{ x: 17.8, z: 32.4, rotY: 0 }],

  // ---- winter-market extras ----
  /** London barrel organ cart on the wheel square, front (crank side) faces +z; stand at z + 1.4 */
  barrelOrgan: { x: -13.4, z: 2.9, rotY: 0 },
  /** Christmas fir lot by the west fence, south of the igloo (west of the chalets so they do not hide it): a rail of cut firs along local x, front faces +x (rotY PI/2); stand at x + 2.1 */
  treeLot: { x: -36.6, z: 16.2, rotY: Math.PI / 2 },
  /** omikuji fortune rack by the tunnel exit, west of the izakaya row so the camera sees it over nothing; front faces +z; stand at z + 1.5 */
  omikuji: { x: 7.6, z: 15.2, rotY: 0 },
  /** low kotatsu terrace south of the konbini apron; seats at (x - 1.6, z) and (x, z - 1.6), just off the cushions */
  kotatsu: { x: 32.5, z: 38.6 },
  /** mochitsuki (rice-cake pounding) corner on the green west of the star flyer, front faces +z; stand at z - 1.4 behind the mortar. */
  mochitsuki: { x: 33.0, z: 8.8, rotY: 0 },

  // ---- things to watch and do (fire pit, skate hire, chestnuts, kumade) ----
  /** Carol Green fire pit: stone ring (r) with embers, between the cottage's east wall (x -27.9) and the snowman-family spur.
   *  Deckchairs stand on its north / west side at `chairR`, facing the pit and so the camera; `chairs` are world angles
   *  (radians, 0 = +x, PI/2 = +z). Chairs 0 and 2 are seats for "toast a marshmallow"; the third stand spot is on the east. */
  firePit: { x: -24.4, z: 31.3, r: 1.0, chairR: 2.2, chairs: [-1.745, -2.618, 2.705] as const },
  /** skate-hire booth against the rink's east rail (south of the east gate), 2 m wide x 1.6 m deep, front faces +x (rotY PI/2); stand at x + 1.7 */
  skateHire: { x: -14.5, z: 8.3, rotY: Math.PI / 2 },
  /** hot-chestnut cart on the west riverside walk, between the double-decker's east end and the river lamp at x -9
   *  (further west the bus hides it from the default camera); front faces +z, buyers stand at its +x end where the drum is */
  chestnutCart: { x: -11.6, z: -10.1, rotY: 0 },
  /** kumade (lucky bamboo rake) year-end stall north of the koi-pond path (z 5), ~3 x 1.6 m, front faces +z; stand at z + 1.7.
   *  Kept east of x 31 so the star flyer's mast does not stand on the default camera's line to it. */
  kumadeStall: { x: 31.4, z: 2.9, rotY: 0 },
  /** joya-no-kane New Year's Eve temple bell (bonsho in a small timber belfry, ~1.9 x 1.2 m), on the riverside grass north of the shrine (back wall z -8.9),
   *  front faces +z; ringers stand east of it at (x + 1.5, z + 0.6), clear of the river lamp (33, -10.5) and the shrine geta vignette. */
  joyaBell: { x: 33, z: -11.3, rotY: 0 },

  // ---- winter gift corner (props/AdventStall.tsx, props/SnowGlobeMaker.tsx) ----
  /** advent-calendar and gift-wrap stall on the carol lane between the brazier cart (x -17.5) and the fire pit (-24.4, 31.3); 2.4 x 1.0 m, front faces +z; stand at z + 1.5 */
  adventStall: { x: -21.5, z: 27.8, rotY: 0 },
  /** snow-globe and ornament maker's bench inside the glass market hall's west bay (world x, z; clear of the seating nook at -5.9, 34.65 and the craft booths); the maker sits on the north side facing +z */
  snowGlobeMaker: { x: 0.0, z: 37.3 },

  /** Tokyo's Christmas cake stall (props/CakeStall.tsx) on the south plaza, 2.6 x 1.1 m, front faces +z: the keeper stands at z - 1.3,
   *  buyers at z + 1.3; its little tree stands to the west */
  cakeStall: { x: 17.2, z: 38.6, rotY: 0 },
  cakeTree: { x: 14.7, z: 38.7 },

  // ---- hidden vignettes (props/Vignettes.tsx): tiny scenes (< 1 m) on the sides the default camera does not look at,
  // a reward for zooming in and orbiting. rotY turns the scene's front (local +z) toward where it is seen from. ----
  vignettes: {
    /** a fox peeking out of the north (-z) side of the izakaya-alley bamboo grove (38.5, 19) */
    fox: { x: 38.4, z: 17.55, rotY: Math.PI + 0.35 },
    /** a half-built snowman with its carrot dropped in the snow, behind the igloo from the default view; faces south-west
     *  (a north-west front would only be seen past the Greenwich dome backdrop) */
    snowmanKit: { x: -37.5, z: 9.5, rotY: -Math.PI / 4 },
    /** a little tanuki statue behind the shrine, by the riverside walk (shrine back wall ~z -8.9, river lamp at 39, -10.5) */
    tanuki: { x: 37.4, z: -10.1, rotY: Math.PI },
    /** a dropped letter and a lost mitten behind the pillar box (-7.4, 13), on its north-west side */
    lostLetter: { x: -7.95, z: 12.55, rotY: -Math.PI * 0.75 },
    /** mice having a tea party under the east hallway bench at z 13.8 (index into hallwayBenches; it faces -x, so its back hides them from the default view) */
    teaParty: { bench: 4 },
    /** a snowy winter owl perched on the north (-z) stone ledge of the west bridge pier, hidden from the default view */
    winterOwl: { x: -8.0, y: 0.8, z: -17.86, rotY: Math.PI },
    /** steaming teacups on a tiny back windowsill of the (-19.5, 19.2) chalet, facing north */
    windowTeacups: { x: -19.5, y: 1.15, z: 18.2, rotY: Math.PI },
    /** a tiny secret snowman tucked behind the far-west north chalet (-30, 19.2), facing north */
    secretSnowman: { x: -30.2, z: 17.65, rotY: Math.PI },
    /** a pair of wooden geta sandals and a small floor lantern tucked behind the west-back edge of the shrine */
    shrineGeta: { x: 34.4, z: -10.0, rotY: Math.PI - 0.25 },
    /** cosy cat bowls and a folded umbrella tucked behind the east-most Row A izakaya (30.8, 17.8) */
    alleyCatCorner: { x: 31.3, z: 15.65, rotY: Math.PI },
    /** stacked river pebbles and a message-in-a-bottle on the north ledge of the east bridge pier, under the arch */
    riverBottle: { x: 7.8, y: 0.8, z: -17.86, rotY: Math.PI + 0.2 },
  },

  // ---- pocket fillers (props/PocketProps.tsx): small set pieces on formerly empty grass; fronts face +z ----
  pockets: {
    /** benches with a snowy seat; `cups` puts two steaming paper cups on the seat (the Tokyo hot-drink bench) */
    benches: [
      { x: -11.5, z: 38.6, rotY: 0, cups: false },
      { x: -8.8, z: 33.6, rotY: 0, cups: false },
      { x: 35.6, z: 22.3, rotY: 0, cups: true },
    ],
    /** snow-capped planters with a clipped evergreen */
    planters: [
      { x: -13.5, z: 38.6 },
      { x: -9.5, z: 38.6 },
      { x: -10.7, z: 33.6 },
      { x: -8.1, z: 1.6 },
      // the two ends of the south boulevard (x +-39.5), tucked on its north edge so the lane stays open
      { x: -39.4, z: 44.0 },
      { x: 39.4, z: 44.0 },
    ],
    /** two small snowmen (kids) west of the carousel green, behind the igloo's north side */
    snowKids: [
      { x: -36.5, z: 6.5, s: 0.62, scarf: 'tangerine', hat: 'bobble' },
      { x: -35.5, z: 6.9, s: 0.46, scarf: 'indigo', hat: 'none' },
    ] as ReadonlyArray<{ x: number; z: number; s: number; scarf: 'tangerine' | 'indigo' | 'gold'; hat: 'top' | 'bobble' | 'none' }>,
    /** a chestnut roasting drum on a stand with glowing coals, on the carol lane just south of the chalet row (open ground, clear of the gable roofs) */
    chestnutRoaster: { x: -26.2, z: 27.9, rotY: 0 },
    /** a snowman with a bobble hat on the east edge, north of the ashiyu */
    eastSnowman: { x: 38.8, z: 22.4, s: 0.8 },
  },

  // ---- corner lawn scenes (props/LawnScenes.tsx): themed set pieces on the base-board margin beyond the fence (not walkable);
  //      SW = London picnic / sledges / woodpile, SE = Tokyo jizo / bamboo path / tea bench. Fronts face +z. Trees keep out of them. ----
  lawnScenes: {
    picnic: { x: -48.5, z: 36.5 },
    sledges: { x: -46.0, z: 29.5 },
    woodpile: { x: -51.5, z: 31.5 },
    jizo: { x: 49.0, z: 36.0 },
    bambooPath: { x: 48.5, z: 30.5 },
    teaCorner: { x: 47.5, z: 41.0 },
  },

  // ---- shared ----
  // cream canopy tents, one per side, beside the market hall
  pavilions: [
    { x: -14.5, z: 35, rotY: 0 },
    { x: 14.5, z: 35, rotY: 0 },
  ],
  // baroque domed hall backdrop outside the walkable area (far west, not collidable)
  domedHall: { x: -46, z: 2, length: 20 },
  bareTrees: [
    { x: -9.4, z: 6.5 },
    { x: -9.2, z: 29.5 },
    { x: 9.6, z: 6 },
    { x: 8.2, z: 26.5 },
  ],
  // the open edges are lined with a low fence; extra trees sit just inside it
  perimeterTrees: [
    { x: -38.9, z: -2 },
    { x: -38.9, z: 16 },
    { x: -38.9, z: 37.5 },
    { x: -38.9, z: 39.5 },
    { x: -9, z: 40 },
    { x: 9, z: 40 },
    { x: 38.4, z: 40.5 },
    { x: 38.9, z: 28 },
    { x: 39.0, z: 1.5 },
    { x: 39.0, z: 8.0 },
  ],
  /**
   * Named areas for the HUD title. Rectangles in world x/z; the FIRST match wins, so list small areas
   * before the big ones around them. Anything left over falls back to its strip (see core/regions.ts).
   */
  regions: [
    // far south: the clearing with the great tree
    { id: 'tallinn', name: 'Tallinn Corner', strip: 'Grove', minX: -23, maxX: -12.5, minZ: 110.4, maxZ: 123 },
    { id: 'grove-tree', name: 'The Great Tree', strip: 'Grove', minX: -11, maxX: 11, minZ: 96, maxZ: 118 },
    { id: 'grove', name: 'Christmas Grove', strip: 'Grove', minX: -57, maxX: 57, minZ: 90.5, maxZ: 131 },
    // south: the boulevard, the main street and the two sections beyond the old fence
    { id: 'south-promenade', name: 'South Promenade', strip: 'Hallway', minX: -41, maxX: 41, minZ: 42, maxZ: 47.3 },
    { id: 'south-street', name: 'South Promenade', strip: 'Hallway', minX: -5.3, maxX: 5.3, minZ: 47.3, maxZ: 90.5 },
    { id: 'tyn-church', name: 'Tyn Church', strip: 'Prague', minX: -41, maxX: -20, minZ: 47.3, maxZ: 58 },
    { id: 'old-town-hall', name: 'Old Town Hall & Astronomical Clock', strip: 'Prague', minX: -20, maxX: -5.3, minZ: 47.3, maxZ: 58 },
    { id: 'old-town-square', name: 'Old Town Square', strip: 'Prague', minX: -41, maxX: -5.3, minZ: 58, maxZ: 86 },
    { id: 'prague-houses', name: 'Prague Burgher Houses', strip: 'Prague', minX: -41, maxX: -5.3, minZ: 86, maxZ: 92 },
    { id: 'prague', name: 'Prague Old Town Square', strip: 'Prague', minX: -41, maxX: -5.3, minZ: 42, maxZ: 92 },
    { id: 'riesenrad', name: 'Wiener Riesenrad', strip: 'Vienna', minX: 33, maxX: 41, minZ: 76, maxZ: 92 },
    { id: 'rathaus', name: 'Vienna City Hall (Rathaus)', strip: 'Vienna', minX: 24, maxX: 41, minZ: 47.3, maxZ: 56.6 },
    { id: 'ringstrasse-houses', name: 'Ringstrasse Townhouses', strip: 'Vienna', minX: 5.3, maxX: 19.5, minZ: 47.3, maxZ: 54 },
    { id: 'kinderchor', name: 'Vienna Children\'s Choir Stage', strip: 'Vienna', minX: 5.3, maxX: 16, minZ: 62, maxZ: 72 },
    { id: 'rathauspark', name: 'Rathauspark Skating Trail', strip: 'Vienna', minX: 16, maxX: 36, minZ: 62, maxZ: 80 },
    { id: 'christkindlmarkt', name: 'Rathausplatz Christkindlmarkt', strip: 'Vienna', minX: 5.3, maxX: 41, minZ: 54, maxZ: 86 },
    { id: 'vienna-houses', name: 'Ringstrasse Townhouses', strip: 'Vienna', minX: 5.3, maxX: 41, minZ: 86, maxZ: 92 },
    { id: 'vienna', name: 'Vienna Rathausplatz', strip: 'Vienna', minX: 5.3, maxX: 41, minZ: 42, maxZ: 92 },
    // the river strip between the north and the middle sections
    { id: 'footbridge', name: 'Tower Bridge', strip: 'Riverside', minX: -12, maxX: 12, minZ: -20.6, maxZ: -12.3 },
    { id: 'river-promenade', name: 'North Promenade', strip: 'Riverside', minX: -5.3, maxX: 5.3, minZ: -42.4, maxZ: -20.6 },
    { id: 'river-west', name: 'Cathedral Bank', strip: 'Riverside', minX: -57, maxX: 0, minZ: -42.4, maxZ: -12.3 },
    { id: 'river-east', name: 'Pagoda Bank', strip: 'Riverside', minX: 0, maxX: 57, minZ: -42.4, maxZ: -12.3 },
    // north: the main street and the two sections beyond the far bank
    { id: 'north-promenade', name: 'North Promenade', strip: 'Hallway', minX: -5.3, maxX: 5.3, minZ: -88, maxZ: -12 },
    { id: 'cathedral-square', name: 'Cathedral Forecourt', strip: 'Strasbourg', minX: -41, maxX: -5.3, minZ: -88, maxZ: -70 },
    { id: 'petite-france', name: 'Petite France', strip: 'Strasbourg', minX: -41, maxX: -31, minZ: -70, maxZ: -42 },
    { id: 'christmas-square', name: 'Christmas Square', strip: 'Strasbourg', minX: -31, maxX: -5.3, minZ: -70, maxZ: -50 },
    { id: 'strasbourg', name: 'Strasbourg Winter Market', strip: 'Strasbourg', minX: -41, maxX: -5.3, minZ: -88, maxZ: -42 },
    { id: 'kaiserburg', name: 'Kaiserburg', strip: 'Nuremberg', minX: 28, maxX: 41, minZ: -88, maxZ: -75 },
    { id: 'frauenkirche', name: 'Frauenkirche Forecourt', strip: 'Nuremberg', minX: 5.3, maxX: 28, minZ: -88, maxZ: -70 },
    { id: 'hauptmarkt', name: 'Hauptmarkt', strip: 'Nuremberg', minX: 12, maxX: 33, minZ: -70, maxZ: -52 },
    { id: 'nuremberg-stalls', name: 'Christkindlesmarkt Stalls', strip: 'Nuremberg', minX: 5.3, maxX: 33, minZ: -52, maxZ: -42 },
    { id: 'nuremberg-quay', name: 'Nuremberg Old Houses', strip: 'Nuremberg', minX: 33, maxX: 41, minZ: -75, maxZ: -42 },
    { id: 'nuremberg', name: 'Nuremberg Christkindlesmarkt', strip: 'Nuremberg', minX: 5.3, maxX: 41, minZ: -88, maxZ: -42 },
    // centre: hallway (|x| < 5); the glass hall comes first because it is wider than the hallway
    { id: 'market-hall', name: 'Glass Market Hall', strip: 'Hallway', minX: -7, maxX: 7, minZ: 33, maxZ: 42 },
    { id: 'tree-plaza', name: 'Grand Tree Plaza', strip: 'Hallway', minX: -5, maxX: 5, minZ: -12, maxZ: 2.5 },
    { id: 'statue-walk', name: 'Statue Walk', strip: 'Hallway', minX: -5, maxX: 5, minZ: 2.5, maxZ: 13.5 },
    { id: 'light-avenue', name: 'Light Tree Avenue', strip: 'Hallway', minX: -5, maxX: 5, minZ: 13.5, maxZ: 27 },
    { id: 'hall-plaza', name: 'Market Hall Plaza', strip: 'Hallway', minX: -5, maxX: 5, minZ: 27, maxZ: 33 },
    // west: London
    { id: 'clock-tower', name: 'Elizabeth Tower Corner', strip: 'London', minX: -41, maxX: -29, minZ: -12, maxZ: 0 },
    { id: 'westminster-street', name: 'Westminster Street', strip: 'London', minX: -29, maxX: -5, minZ: -12, maxZ: 0 },
    { id: 'carousel-green', name: 'Carousel Green', strip: 'London', minX: -41, maxX: -29, minZ: 0, maxZ: 7.5 },
    { id: 'london-eye', name: 'London Eye Square', strip: 'London', minX: -29, maxX: -5, minZ: 0, maxZ: 7.5 },
    { id: 'ice-rink', name: 'Skating Rink', strip: 'London', minX: -41, maxX: -5, minZ: 7.5, maxZ: 17.5 },
    { id: 'chalet-street', name: 'Winter Wonderland Chalets', strip: 'London', minX: -41, maxX: -5, minZ: 17.5, maxZ: 27.5 },
    { id: 'carol-green', name: 'Carol Green', strip: 'London', minX: -41, maxX: -5, minZ: 27.5, maxZ: 42 },
    // east: Tokyo
    { id: 'kaminarimon', name: 'Kaminarimon Gate', strip: 'Tokyo', minX: 5, maxX: 13.5, minZ: -12, maxZ: 0.5 },
    { id: 'nakamise', name: 'Nakamise Street', strip: 'Tokyo', minX: 13.5, maxX: 31, minZ: -12, maxZ: 0.5 },
    { id: 'shrine', name: 'Shrine Grounds', strip: 'Tokyo', minX: 31, maxX: 41, minZ: -12, maxZ: 0.5 },
    { id: 'star-flyer', name: 'Star Flyer Green', strip: 'Tokyo', minX: 31, maxX: 41, minZ: 0.5, maxZ: 16.5 },
    { id: 'koi-pond', name: 'Koi Pond & Cocoa Hut', strip: 'Tokyo', minX: 5, maxX: 31, minZ: 0.5, maxZ: 8.2 },
    { id: 'illumination', name: 'Illumination Tunnel', strip: 'Tokyo', minX: 5, maxX: 31, minZ: 8.2, maxZ: 13.5 },
    { id: 'izakaya-alley', name: 'Izakaya Alley', strip: 'Tokyo', minX: 5, maxX: 41, minZ: 13.5, maxZ: 28 },
    { id: 'konbini-plaza', name: 'Konbini Plaza', strip: 'Tokyo', minX: 5, maxX: 41, minZ: 28, maxZ: 42 },
  ] as ReadonlyArray<{ id: string; name: string; strip: 'Hallway' | 'Riverside' | 'London' | 'Tokyo' | 'Strasbourg' | 'Nuremberg' | 'Prague' | 'Vienna' | 'Grove'; minX: number; maxX: number; minZ: number; maxZ: number }>,
  /** Where the camera looks when the page opens and after Home. */
  cameraStart: { x: 0, z: 10 },
} as const
