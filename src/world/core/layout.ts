// Map layout: the single source of truth for where things go.
// Coordinates are world units on the XZ plane (Y up). 1 unit ≈ 1 meter.
// The camera looks from the south-east (+x, +y, +z) toward the origin, so
// -Z is "far / up the screen" and +Z is "near / bottom of the screen".
//
//                 river (z -13..-20), bridge spans along X at z = -16
//   ┌───────────────────────────────────────────────────────────┐ z = -11 embankment railing
//   │  lamp   lamp   lamp   lamp   lamp   lamp   (riverside walk)│
//   │                                                           │
//   │ MARKET ROW (west)     BIG TREE PLAZA       FAIR (east)    │
//   │ chalets x≈-12          tree at (0,-3)    ferris wheel     │
//   │ z -6..8, facing +x                       at (12,-5)       │
//   │                                          carousel (11,5)  │
//   │                                                           │
//   │ snowman   COVERED MARKET HALL (south) center (0, 12)      │
//   │ (-11.5,12) sleigh, giant bells, small trees  cocoa hut    │
//   │                                   (10.5,12) + tables      │
//   └───────────────────────────────────────────────────────────┘ z = 17
//          x = -27                                      x = 27
//
// Expanded south/east/west. New areas: ice rink + igloo (south-west), market street
// (two chalet rows, south-east) with festive arch, star flyer ride (east), south plaza
// with spiral light tree, statue and pavilions, domed hall backdrop (far west).

export const LAYOUT = {
  river: { z: -16.5, width: 8, length: 80 },
  embankmentZ: -12,
  bridge: { z: -16.5, towerXs: [-8, 8] as const },
  riversideLamps: [-21, -15, -9, -3, 3, 9, 15, 21].map((x) => ({ x, z: -10.5 })),
  // two pairs of lamps lining the path from the plaza down to the market hall
  pathLamps: [
    { x: -1.5, z: 4.5 },
    { x: 1.5, z: 4.5 },
    { x: -1.5, z: 8.5 },
    { x: 1.5, z: 8.5 },
  ],
  // strings of festoon bulbs hung between lamp posts: [from, to]
  festoons: [
    [{ x: -1.5, z: 4.5 }, { x: 1.5, z: 8.5 }],
    [{ x: 1.5, z: 4.5 }, { x: -1.5, z: 8.5 }],
    [{ x: -1.5, z: 4.5 }, { x: 1.5, z: 4.5 }],
    [{ x: -21, z: -10.5 }, { x: -15, z: -10.5 }],
    [{ x: -15, z: -10.5 }, { x: -9, z: -10.5 }],
    [{ x: -9, z: -10.5 }, { x: -3, z: -10.5 }],
    [{ x: -3, z: -10.5 }, { x: 3, z: -10.5 }],
    [{ x: 3, z: -10.5 }, { x: 9, z: -10.5 }],
    [{ x: 9, z: -10.5 }, { x: 15, z: -10.5 }],
    [{ x: 15, z: -10.5 }, { x: 21, z: -10.5 }],
  ],
  bigTree: { x: 0, z: -3 },
  plazaRadius: 6,
  marketStalls: [
    { x: -13, z: -6, rotY: Math.PI / 2 },
    { x: -13, z: -1.5, rotY: Math.PI / 2 },
    { x: -13, z: 3, rotY: Math.PI / 2 },
    { x: -7.5, z: 7, rotY: 0 },
    // market street, row A (z = 20, faces +z / toward the camera)
    { x: 13, z: 20, rotY: 0 },
    { x: 16.5, z: 20, rotY: 0 },
    { x: 20, z: 20, rotY: 0 },
    { x: 23.5, z: 20, rotY: 0 },
    // market street, row B (z = 26, faces -z, toward row A)
    { x: 13, z: 26, rotY: Math.PI },
    { x: 16.5, z: 26, rotY: Math.PI },
    { x: 20, z: 26, rotY: Math.PI },
    { x: 23.5, z: 26, rotY: Math.PI },
  ],
  ferrisWheel: { x: 12.5, z: -6 },
  carousel: { x: 11, z: 5 },
  fairStalls: [
    { x: 15, z: 0, rotY: -Math.PI / 2 },
    { x: 6, z: 9, rotY: 0 },
    { x: 24, z: 12, rotY: -Math.PI / 2 },
  ],
  marketHall: { x: 0, z: 13.5, width: 14, depth: 6 },
  sleigh: { x: -2.5, z: 12.5 },
  // hexagonal hot-cocoa kiosk with standing barrel tables (south-east corner)
  cocoaHut: { x: 10.5, z: 12, rotY: Math.PI / 4 },
  standingTables: [
    { x: 13.2, z: 10.6 },
    { x: 12.6, z: 14.4 },
  ],
  // benches on the plaza rim, facing the big tree (angles in degrees, x = cos, z = sin)
  plazaBenches: [120, 200].map((deg) => {
    const a = (deg * Math.PI) / 180
    const r = 7.4
    return { x: Math.cos(a) * r, z: -3 + Math.sin(a) * r, rotY: Math.atan2(-Math.cos(a), -Math.sin(a)) }
  }),
  snowman: { x: -11.5, z: 12.5 },
  bells: [
    { x: 3, z: 12, y: 4.2 },
    { x: 5, z: 13, y: 4.6 },
  ],
  hallTrees: [-6, -4.5, 4.5, 6].map((x) => ({ x, z: 14 })),
  bareTrees: [
    { x: -16, z: -8 },
    { x: -16, z: 11 },
    { x: 16, z: 12 },
    { x: -9, z: -9 },
  ],
  // ---- expansion ----
  // fenced ice rink (centre, size along x / z) with a glowing igloo beside it
  iceRink: { x: -18, z: 20, width: 12, depth: 8 },
  igloo: { x: -23.5, z: 11, r: 1.9 },
  // star-flyer swing tower ride (collider radius ~2.5 at the base)
  starFlyer: { x: 22, z: 4, height: 12 },
  // festive garland arch over the entrance to market street (spans along z)
  festiveArch: { x: 10, z: 23, span: 6, height: 4.2 },
  // tall spiral-lit cone tree in the south plaza
  lightTree: { x: 0, z: 24, height: 9 },
  // statue on a plinth, and cream pavilion tents
  statue: { x: -8, z: 22 },
  pavilions: [
    { x: -6, z: 27, rotY: 0 },
    { x: 6, z: 27, rotY: 0 },
  ],
  // baroque domed hall backdrop outside the walkable area (far west, not collidable)
  domedHall: { x: -33, z: 2 },
  // south and east edges are lined with a low fence; extra trees sit just inside it
  perimeterTrees: [
    { x: -25, z: 4 },
    { x: -25, z: -6 },
    { x: 25.5, z: -9 },
    { x: 26, z: 9 },
    { x: -9, z: 28 },
    { x: 9, z: 28.5 },
    { x: -26, z: 26 },
    { x: 26, z: 28 },
  ],
  southBenches: [
    { x: -7.5, z: 18.5, rotY: Math.PI },
    { x: 3.5, z: 21, rotY: Math.PI },
  ],
  playerSpawn: { x: 0, z: 6 },
} as const
