// Where the screenshot tour stops (playtest.mjs). Add one when you add a landmark, and an `-inside` stop, listed in ROOMS too, for a walk-in building.
// A stop without a zoom of its own takes --zoom (default 38).
/** Zoom for interior stops (rooms are rabbit holes now: the stop goes into the building first, see ROOMS). */
const INSIDE = 78
/** Stop name -> building id (core/interiors.ts): these stops call __hako.enter(id) and wait for the room before looking. */
export const ROOMS = {
  'pub-inside': 'pub', 'pub-inside-orbit': 'pub', 'konbini-inside': 'konbini', 'konbini-inside-orbit': 'konbini',
  'xmas-cottage-inside': 'christmasHouse', 'xmas-cottage-inside-orbit': 'christmasHouse', 'warming-hut-inside': 'warmingHut', 'warming-hut-inside-orbit': 'warmingHut',
  'izakaya-inside': 'flagshipIzakaya', 'izakaya-inside-orbit': 'flagshipIzakaya', 'tea-pavilion-inside': 'teaPavilion', 'tea-pavilion-inside-orbit': 'teaPavilion',
  'double-decker-inside': 'doubleDecker', 'double-decker-inside-orbit': 'doubleDecker',
  'shrine-inside': 'shrine', 'shrine-inside-orbit': 'shrine',
  'cocoa-hut-inside': 'cocoaHut', 'market-hall-inside': 'marketHall', 'strasbourg-cathedral-inside': 'strasbourgCathedral',
  'nuremberg-frauenkirche-inside': 'nurembergFrauenkirche', 'prague-town-hall-inside': 'pragueTownHall', 'vienna-rathaus-inside': 'viennaRathaus',
}
const Q = Math.PI / 2
// name: [x, z, zoom?, yaw?] -> __hako.look(x, z, zoom, yaw). The camera centres on (x, z).
export const STOPS = {
  'chestnut-roaster': [-32.6, 15.6, 14], 'taiyaki-queue': [23.8, -5.2, 14], 'tokyo-bench': [35.5, 16.2, 14], 'snow-kids': [-36, 6.7, 14],
  'advent-stall': [-21.5, 28, 14], 'snow-globe-maker': [-4.6, 37.4, 12],
  // Strasbourg (north-west): the giant tree square, the cathedral and its spire, Petite France and the stork, the crib, the oven cart, the main street
  'strasbourg-square': [-20, -58, 26], 'strasbourg-cathedral': [-27.5, -78, 24], 'petite-france': [-35, -56, 28], 'strasbourg-crib': [-37, -75, 60],
  'strasbourg-oven-cart': [-12.5, -76, 60], 'north-main-street': [0, -58, 30], 'strasbourg-from-se': [-22, -62, 14],
  'strasbourg-from-nw': [-22, -62, 24, Math.PI],
  // Nuremberg (north-east): the Hauptmarkt and its fountain, the Frauenkirche and its balcony, the castle, the striped stalls, the grill, the quay houses
  'nuremberg-hauptmarkt': [21, -62, 26], 'nuremberg-fountain': [21, -60, 40], 'nuremberg-frauenkirche': [21, -79, 22], 'nuremberg-christkind': [21, -76, 55],
  'nuremberg-kaiserburg': [35, -80, 26], 'nuremberg-stalls': [19, -47, 30], 'nuremberg-grill': [29, -76.5, 60], 'nuremberg-quay': [36, -58, 28],
  'nuremberg-from-se': [24, -62, 14], 'nuremberg-from-nw': [24, -62, 24, Math.PI],
  // South: the boulevard behind the old fence, the main street, and Prague (south-west): the square, the Astronomical Clock, the Tyn church, the monument, the tree, the crib and pen, the stalls, the houses
  'south-boulevard': [-10, 45, 30], 'south-main-street': [0, 66, 30], 'prague-square': [-22, 68, 28], 'prague-clock': [-16, 54, 22], 'prague-tyn': [-29, 53, 22],
  'prague-hus': [-21.5, 67.6, 40], 'prague-tree': [-13.5, 67.6, 30], 'prague-crib-pen': [-33, 67, 50], 'prague-stalls': [-21, 60, 40], 'prague-houses': [-37, 70, 30],
  'prague-from-se': [-22, 68, 14], 'prague-from-nw': [-22, 68, 24, Math.PI],
  // Vienna (south-east): the Rathaus, the Rathauspark trail and tree, the choir stage, the huts, the carousel, the Riesenrad, the crib, the townhouses
  'vienna-square': [23, 68, 28], 'vienna-rathaus': [32, 54, 24], 'vienna-trail': [25.5, 71, 30], 'vienna-choir': [11, 67, 50], 'vienna-stalls': [20, 60, 40],
  'vienna-carousel': [13.4, 76, 40], 'vienna-riesenrad': [37.5, 83.6, 24], 'vienna-crib': [7.8, 75.6, 55], 'vienna-houses': [30, 80, 30],
  // the Christmas Grove: the whole tree, its foot with the train and presents, the singers, the huts, the arch, the fires
  'grove-tree': [-5, 102, 20], 'grove-foot': [1, 109, 58], 'grove-carols': [-14, 107, 55], 'grove-huts': [-9, 96, 45], 'grove-arch': [0, 93, 45],
  'grove-fire': [14, 117, 55], 'grove-tallinn': [-17.5, 115.5, 48], 'grove-letterbox': [17.5, 105, 55], 'grove-from-nw': [0, 103, 20, Math.PI],
  'vienna-from-se': [23, 68, 14], 'vienna-from-nw': [23, 68, 24, Math.PI],
  start: [0, 10], 'big-tree': [0, -3], 'hall-statue': [0, 7], 'light-tree': [0, 18], 'market-hall': [0, 33],
  'hall-south-end': [0, 40], 'hall-bench-w': [-3.2, 13.8], 'joya-bell': [33, -11.3, 60], 'hagoita-stall': [31.4, 2.9, 60],
  'river-w': [-32, -20, 18], 'river-e': [34, -22, 18], 'tower-bridge': [0, -17, 28], 'river-promenade': [0, -31, 28], 'river-from-nw': [0, -24, 10, Math.PI], 'elizabeth-tower': [-33, -4],
  pub: [-27, -1], 'double-decker': [-15, -4], cabs: [-12, 0], 'phone-boxes': [-7, -7], 'london-eye': [-20, 4],
  carousel: [-31, 5], 'ice-rink': [-23, 12], igloo: [-33, 14], 'warming-hut': [-12, 16.5],
  'chalet-street': [-20, 22], 'festive-arch': [-8, 22], 'xmas-cottage': [-32.9, 38], bandstand: [-19, 35],
  'snowman-family': [-23, 36], 'reindeer-pen': [-35, 24], 'sw-plaza': [-9, 31],
  kaminarimon: [10, -4.5], nakamise: [22, -4.5], shrine: [36, -3], 'ema-wall': [31.5, -3.5],
  'cocoa-hut': [16, 4], 'koi-pond': [22.5, 8], 'star-flyer': [34, 13], tunnel: [18, 10.5], 'gold-trees': [22, 16],
  izakaya: [22, 22], torii: [9.5, 22], vending: [10, 31.5], konbini: [33, 34], imagawayaki: [23, 35],
  'fire-pit': [-24.4, 31.8, 70], 'skate-hire': [-13.5, 8.8, 70], 'chestnut-cart': [-11.2, -9.6, 70], kumade: [31.4, 3.8, 70],
  'e-edge': [37, 20], 'w-edge': [-37, 5], 'se-corner': [37, 38], 'sw-corner': [-37, 38],
  // orbited views: the backs of things, which the default south-east view never shows
  'hallway-from-sw': [0, 10, undefined, Q], 'london-from-nw': [-20, 10, undefined, Math.PI], 'tokyo-from-ne': [20, 10, undefined, -Q],
  'nakamise-from-n': [22, -4.5, undefined, Math.PI * 0.75],
  // zoomed out to the whole display case on its table
  'case-overview': [0, 2.5, 8], 'case-overview-orbit': [0, 2.5, 8, Math.PI * 0.75],
  // inside the walk-in buildings (rabbit holes, core/rabbit.ts): only that room is drawn, camera-facing walls and roof cut away
  'pub-inside': [-27, -4.2, INSIDE], 'pub-inside-orbit': [-27, -4.2, INSIDE, Math.PI], 'konbini-inside': [33, 31.5, INSIDE],
  'konbini-inside-orbit': [33, 31.5, INSIDE, Q], 'xmas-cottage-inside': [-32.9, 32.6, INSIDE], 'xmas-cottage-inside-orbit': [-32.9, 32.6, INSIDE, -Q],
  'warming-hut-inside': [-12.0, 13.6, INSIDE], 'warming-hut-inside-orbit': [-12.0, 13.6, INSIDE, Q],
  'izakaya-inside': [20.3, 17.8, INSIDE], 'izakaya-inside-orbit': [20.3, 17.8, INSIDE, -Q],
  'tea-pavilion-inside': [27.1, 38.0, INSIDE], 'tea-pavilion-inside-orbit': [27.1, 38.0, INSIDE, Q],
  'double-decker-inside': [-15, -7.2, INSIDE], 'double-decker-inside-orbit': [-15, -7.2, INSIDE, Math.PI],
  'shrine-inside': [36.2, -7.2, INSIDE], 'shrine-inside-orbit': [36.2, -7.2, INSIDE, -Q],
  'cocoa-hut-inside': [14, 3, INSIDE], 'market-hall-inside': [0, 36.5, 50], 'strasbourg-cathedral-inside': [-27.5, -81.5, 54],
  'nuremberg-frauenkirche-inside': [21, -82.2, 56], 'prague-town-hall-inside': [-13.5, 52.5, 56], 'vienna-rathaus-inside': [32, 52.5, 52],
  // hidden vignettes (props/Vignettes.tsx), zoomed in and orbited to face each scene's front (yaw = front angle - PI/4)
  'vignette-fox': [38.4, 17.55, 90, Math.PI * 0.75 + 0.35], 'vignette-snowman-kit': [-37.5, 9.5, 90, -Q],
  'vignette-tanuki': [37.4, -10.1, 90, Math.PI * 0.75], 'vignette-lost-letter': [-7.95, 12.55, 90, -Math.PI],
  'vignette-tea-party': [4.0, 13.8, 90, -Math.PI * 0.75],
}
