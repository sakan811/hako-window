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
//   │          COVERED MARKET HALL (south) center (0, 12)       │
//   │          sleigh, giant bells, small trees                 │
//   └───────────────────────────────────────────────────────────┘ z = 17
//          x = -17                                      x = 17

export const LAYOUT = {
  river: { z: -16.5, width: 8, length: 80 },
  embankmentZ: -12,
  bridge: { z: -16.5, towerXs: [-8, 8] as const },
  riversideLamps: [-15, -9, -3, 3, 9, 15].map((x) => ({ x, z: -10.5 })),
  bigTree: { x: 0, z: -3 },
  plazaRadius: 6,
  marketStalls: [
    { x: -13, z: -6, rotY: Math.PI / 2 },
    { x: -13, z: -1.5, rotY: Math.PI / 2 },
    { x: -13, z: 3, rotY: Math.PI / 2 },
    { x: -7.5, z: 7, rotY: 0 },
  ],
  ferrisWheel: { x: 12.5, z: -6 },
  carousel: { x: 11, z: 5 },
  fairStalls: [
    { x: 15, z: 0, rotY: -Math.PI / 2 },
    { x: 6, z: 9, rotY: 0 },
  ],
  marketHall: { x: 0, z: 13.5, width: 14, depth: 6 },
  sleigh: { x: -2.5, z: 12.5 },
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
  playerSpawn: { x: 0, z: 6 },
} as const
