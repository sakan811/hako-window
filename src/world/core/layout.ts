// Map layout: the single source of truth for where things go.
// Coordinates are world units on the XZ plane (Y up). 1 unit ≈ 1 meter.
// The camera looks from the south-east (+x, +y, +z) toward the origin, so
// -Z is "far / up the screen" and +Z is "near / bottom of the screen".
//
// The map is three long strips side by side. The CENTRE is a hallway: a straight 10 m
// promenade from the river to the covered market hall, walled by low snowy hedges that
// open onto side lanes. WEST is a British Christmas market, EAST is a Japanese winter market.
//
//        x = -27                  -5        0        5                  27
//   z -11 ┌─ river walk ───────────────────────────────────────────────────┐
//         │ pub   bus café  phones│  ░  big tree  ░ │torii→ sandō, shrine   │
//         │        ferris wheel   │  ░  (0,-3)    ░ │lanterns, snow pines   │
//         │ carousel              │  ░  statue    ░ │                       │
//         │   ice rink + igloo    │  ░ (0,5.5)    ░ │cocoa hut, star flyer  │
//         │ chalet street ← arch  │  ░ light tree ░ │→ torii, yatai street  │
//   z 21.5│ snowman, pavilion     │  ░░ MARKET HALL ░ │ pavilion, pines     │
//         └──────────────────────────────────────────────────────────────────┘ z 29
//   backdrop: Greenwich dome (far west), Tower Bridge (north), pagoda across the river (north-east)
//
// Anything with a collider registers it itself (see core/useCollider.ts).

const HW = 4.4 // hallway lamp rows sit at x = ±HW
const HALL_LAMP_ZS = [-8.5, -3, 3, 8.5, 14, 19.5] as const
// Cross strings skip z = -3 and z = 14: the big tree and light tree stand on those lines.
const CROSS_FESTOON_ZS = [-8.5, 3, 8.5, 19.5] as const

const hallwayLamps = HALL_LAMP_ZS.flatMap((z) => [
  { x: -HW, z },
  { x: HW, z },
])

const riversideLamps = [-21, -15, -9, -3, 3, 9, 15, 21].map((x) => ({ x, z: -10.5 }))

const hallwayFestoons = [
  // along each lamp row
  ...[-HW, HW].flatMap((x) =>
    HALL_LAMP_ZS.slice(1).map((z, i) => [{ x, z: HALL_LAMP_ZS[i] ?? z }, { x, z }] as const),
  ),
  // across the hallway
  ...CROSS_FESTOON_ZS.map((z) => [{ x: -HW, z }, { x: HW, z }] as const),
]

const riversideFestoons = riversideLamps.slice(1).map((l, i) => [{ x: riversideLamps[i]?.x ?? l.x, z: l.z }, { x: l.x, z: l.z }] as const)

export const LAYOUT = {
  river: { z: -16.5, width: 8, length: 80 },
  embankmentZ: -12,
  bridge: { z: -16.5, towerXs: [-8, 8] as const },

  // ---- centre: the hallway ----
  hallway: {
    halfWidth: 5,
    minZ: -10.5,
    maxZ: 21.5,
    /** x of the hedge kerb on each side (mirrored) */
    kerbX: 5.3,
    /** z ranges where the kerb is open onto a side lane: [from, to] */
    gaps: [
      [-8.5, -2.5], // lanes to the pub / bus (west) and the torii sandō (east)
      [2.5, 11], // lanes to the carousel and rink (west), cocoa hut and star flyer (east)
      [15.2, 20.8], // the chalet street (west) and the yatai street (east)
    ] as const,
  },
  riversideLamps,
  hallwayLamps,
  festoons: [...riversideFestoons, ...hallwayFestoons],
  bigTree: { x: 0, z: -3 },
  plazaRadius: 5,
  statue: { x: 0, z: 5.5 },
  lightTree: { x: 0, z: 14.5, height: 9 },
  // benches line both kerbs, facing across the hallway (rotY π/2 faces +x, -π/2 faces -x)
  hallwayBenches: [5.8, 11.3, 16.8].flatMap((z) => [
    { x: -4.0, z, rotY: Math.PI / 2 },
    { x: 4.0, z, rotY: -Math.PI / 2 },
  ]),
  // covered glass market hall closes the south end (open front faces north)
  marketHall: { x: 0, z: 24.5, width: 14, depth: 6 },
  sleigh: { x: -2.5, z: 23.5 },
  bells: [
    { x: 3, z: 23, y: 4.2 },
    { x: 5, z: 24, y: 4.6 },
  ],
  hallTrees: [-6, -4.5, 4.5, 6].map((x) => ({ x, z: 25 })),
  flowerbeds: [
    { x: -2.6, z: 8.8 },
    { x: 2.6, z: 8.8 },
    { x: -18.5, z: 25.3 },
    { x: 18.5, z: 25.3 },
  ],

  // ---- west: British Christmas market ----
  // Alpine-style chalets in a street: two rows facing each other across an aisle at z = 18.
  // Entrance arch spans z, so the street runs along x.
  marketStalls: [-12.5, -16, -19.5, -23].flatMap((x) => [
    { x, z: 15.7, rotY: 0 },
    { x, z: 20.3, rotY: Math.PI },
  ]),
  festiveArch: { x: -7.2, z: 18, span: 6, height: 4.2 },
  // fair-style striped stalls with their backs to the hallway (rotY -π/2 faces -x)
  fairStalls: [
    { x: -8.2, z: 0.2, rotY: -Math.PI / 2 },
    { x: -8.2, z: 13, rotY: -Math.PI / 2 },
  ],
  pub: { x: -23.5, z: -7.2, rotY: Math.PI / 2 },
  doubleDecker: { x: -14.5, z: -8.4, rotY: 0 },
  phoneBoxes: [
    { x: -7.6, z: -9.5, rotY: Math.PI / 2 },
    { x: -7.6, z: -8.1, rotY: Math.PI / 2 },
  ],
  pillarBoxes: [{ x: -7.4, z: 8.6 }],
  ferrisWheel: { x: -14, z: -1.2 },
  carousel: { x: -22, z: 0.6 },
  iceRink: { x: -16.5, z: 10, width: 12, depth: 8 },
  igloo: { x: -25, z: 10, r: 1.9 },
  snowman: { x: -21.5, z: 25.5 },
  // Union-flag-coloured pennant strings: [from, to], each end { x, z, y } (post top height)
  bunting: [
    [{ x: -7.2, z: 15, y: 4.1 }, { x: -14.25, z: 18, y: 2.75 }],
    [{ x: -7.2, z: 21, y: 4.1 }, { x: -14.25, z: 18, y: 2.75 }],
    [{ x: -14.25, z: 18, y: 2.75 }, { x: -21.25, z: 18, y: 2.75 }],
    [{ x: -21.25, z: 18, y: 2.75 }, { x: -26.5, z: 18, y: 2.2 }],
  ],
  // extra Victorian lamps in the chalet street (the hallway and river lamps are listed above)
  streetLamps: [
    { x: -14.25, z: 18, light: true },
    { x: -21.25, z: 18, light: false },
  ],

  // ---- east: Japanese winter market ----
  toriiGates: [
    // sandō entrance, passage runs along x
    { x: 8.6, z: -3.8, rotY: Math.PI / 2, span: 5.2 },
    // yatai street entrance
    { x: 8.2, z: 18, rotY: Math.PI / 2, span: 5.2 },
  ],
  // stone lanterns (tōrō) lining the sandō lane (z = -3.8) either side of the shrine forecourt
  stoneLanterns: [11.5, 14.2, 20.8, 23.5].flatMap((x) => [
    { x, z: -5.8 },
    { x, z: -1.8 },
  ]),
  // the shrine faces south, onto the sandō, so the default camera sees its front
  shrine: { x: 17.5, z: -8.6, rotY: 0 },
  kadomatsu: [
    { x: 9.7, z: -6.6 },
    { x: 9.7, z: -1.0 },
    { x: 9.4, z: 15.1 },
    { x: 9.4, z: 20.9 },
  ],
  // frozen koi pond with a little arched bridge (walkable)
  pond: { x: 15.5, z: 2.8, r: 2.1 },
  bambooGroves: [
    { x: 25.6, z: 1.6, r: 1.2 },
    { x: 25.8, z: 22.6, r: 1.3 },
    { x: 10.6, z: -9.4, r: 0.9 },
  ],
  // pines wrapped in snow-ropes (yukitsuri)
  yukitsuriPines: [
    { x: 12.3, z: -8.9 },
    { x: 22.9, z: -8.9 },
    { x: 11.8, z: 0.3 },
    { x: 21.8, z: 0.2 },
  ],
  // food stalls (yatai): street rows face the aisle at z = 18, two more back onto the hallway
  yatai: [
    ...[12.5, 16, 19.5, 23].flatMap((x, i) => [
      { x, z: 15.7, rotY: 0, kind: i % 2 === 0 ? 'takoyaki' : 'yakitori' },
      { x, z: 20.3, rotY: Math.PI, kind: i % 2 === 0 ? 'taiyaki' : 'oden' },
    ]),
    { x: 8.2, z: 0.2, rotY: Math.PI / 2, kind: 'oden' },
    { x: 8.2, z: 13, rotY: Math.PI / 2, kind: 'mochi' },
  ] as ReadonlyArray<{ x: number; z: number; rotY: number; kind: 'takoyaki' | 'yakitori' | 'taiyaki' | 'oden' | 'mochi' }>,
  // paper-lantern (chōchin) runs hung between wooden poles over the yatai aisle
  lanternRuns: [
    [{ x: 11, z: 18, y: 3.5 }, { x: 17.75, z: 18, y: 3.5 }],
    [{ x: 17.75, z: 18, y: 3.5 }, { x: 24.4, z: 18, y: 3.5 }],
  ],
  // hexagonal kiosk with barrel tables (sells amazake and cocoa)
  cocoaHut: { x: 12, z: 9.6, rotY: Math.PI / 4 },
  standingTables: [
    { x: 14.6, z: 8.2 },
    { x: 14.2, z: 11.9 },
  ],
  // star-flyer swing tower ride (collider radius ~2.5 at the base)
  starFlyer: { x: 21.5, z: 6.5, height: 12 },
  // five-storey pagoda across the river, backdrop only (no collider)
  pagoda: { x: 17, z: -26 },

  // ---- shared ----
  // cream canopy tents, one per side, beside the market hall
  pavilions: [
    { x: -12.5, z: 25.5, rotY: 0 },
    { x: 12.5, z: 25.5, rotY: 0 },
  ],
  // baroque domed hall backdrop outside the walkable area (far west, not collidable)
  domedHall: { x: -33, z: 2 },
  bareTrees: [
    { x: -9.4, z: 6.8 },
    { x: -9.2, z: 22.8 },
    { x: 10, z: 3.6 },
    { x: 9.2, z: 22.8 },
  ],
  // the open edges are lined with a low fence; extra trees sit just inside it
  perimeterTrees: [
    { x: -26.3, z: -1.8 },
    { x: -26.2, z: 14.8 },
    { x: -26, z: 27 },
    { x: -8.7, z: 28.6 },
    { x: 8.7, z: 28.6 },
    { x: 26, z: 28 },
    { x: 26.3, z: 13.2 },
    { x: 26.2, z: -1.2 },
  ],
  playerSpawn: { x: 0, z: 10 },
} as const
