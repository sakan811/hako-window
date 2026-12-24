import type { InteriorId } from './interiors'
import { LAYOUT } from './layout'
import type { SectionId } from './sections'

/**
 * The guided tour's itinerary: every district, every named area in it (`LAYOUT.regions`) and every room you can go into
 * (`INTERIORS`), in walking order. core/tour.ts plays it. `.claude/skills/playtest/tour.mjs` fails when an area or a room has no stop,
 * so add one here with each new place.
 */
export interface TourStop {
  id: string
  /** The district it is in; '' for the whole case. */
  section: SectionId | ''
  /** Go inside this building. */
  room?: InteriorId
  /** What the camera looks at, on the ground. Unused by rooms and the whole case, which have their own framing. */
  x: number
  z: number
  /** Metres of ground the view is wide enough for: the zoom comes from this and the screen (core/tour.ts). */
  fit: number
  /** Metres up from (x, z) that belong in the middle of the picture, for tall things. */
  up?: number
  /** Look at (x, z) itself, whatever `up` and the card ask for: the London Eye turns see-through once the view passes behind it. */
  foot?: boolean
  yaw?: number
  title: string
  text: string
}

type Extra = { up?: number; foot?: boolean; yaw?: number }
type At = { readonly x: number; readonly z: number }

const L = LAYOUT
const { strasbourg: sb, nuremberg: nb, prague: pg, vienna: vn, grove: gv } = L

/** Stops of one district: `wide` opens it, `look` goes to a spot, `inside` into a room. */
function district(section: SectionId) {
  return {
    look: (id: string, at: At, fit: number, title: string, text: string, extra: Extra = {}): TourStop => ({ id, section, x: at.x, z: at.z, fit, title, text, ...extra }),
    inside: (room: InteriorId, title: string, text: string): TourStop => ({ id: `in-${room}`, section, room, x: 0, z: 0, fit: 0, title, text }),
  }
}

const hall = district('hall')
const london = district('london')
const river = district('river')
const strasbourg = district('strasbourg')
const nuremberg = district('nuremberg')
const tokyo = district('tokyo')
const vienna = district('vienna')
const prague = district('prague')
const grove = district('grove')

const whole = (id: string, title: string, text: string): TourStop => ({ id, section: '', x: 0, z: 0, fit: 0, title, text })

export const TOUR_STOPS: readonly TourStop[] = [
  whole('welcome', 'Fuyu Market', 'A winter market in a glass case: nine small districts, one river and some two hundred and fifty people. Let us walk all the way round.'),

  hall.look('hall', { x: 0, z: 14 }, 46, 'The Promenade', 'The market starts here, between two hedges. London lies to the west and Tokyo to the east.'),
  hall.look('tree-plaza', L.bigTree, 20, 'Grand Tree Plaza', 'Neighbours meet under the big tree before they decide where to eat.', { up: 3 }),
  hall.look('statue-walk', L.statue, 14, 'Statue Walk', 'A stone figure in a long coat holds a lantern for whoever is walking home late.', { up: 1 }),
  hall.look('light-avenue', L.lightTree, 18, 'Light Tree Avenue', 'A cone of green wound from top to bottom in warm fairy lights.', { up: 3 }),
  hall.look('hall-plaza', { x: 0, z: 30 }, 16, 'Market Hall Plaza', 'The open space before the glass hall. On some evenings people let sky lanterns go from here.'),
  hall.inside('marketHall', 'Inside the Market Hall', "Glass overhead, two bells to ring, Santa's sleigh and a bench where snow globes are made."),

  london.look('london', { x: -23, z: 14 }, 64, 'London', 'Chalets, an ice rink and a big wheel, with a red bus parked by the river.'),
  london.look('clock-tower', L.elizabethTower, 32, 'Elizabeth Tower Corner', 'The clock tower keeps the time for the whole west side.', { up: 8 }),
  london.inside('pub', 'Inside the Pub', 'Counter, fireplace and regulars. The kitchen and the cellar are next door, with a basket for the pub cat.'),
  london.look('westminster-street', { x: -18, z: -5 }, 22, 'Westminster Street', 'Black cabs wait at the kerb, and the red phone boxes stand by the promenade.'),
  london.inside('doubleDecker', 'Inside the Double-decker Café', 'Hot drinks downstairs through the hatch, and a tea lounge on the upper deck.'),
  london.look('london-eye', { x: -8.5, z: 0.5 }, 30, 'London Eye Square', 'The wheel turns slowly on purpose, so there is time to look down at everyone.', { foot: true }),
  london.look('carousel-green', L.carousel, 16, 'Carousel Green', 'Round and round, with room for grown-ups too.', { up: 1 }),
  london.look('ice-rink', L.iceRink, 24, 'Skating Rink', 'Skates are for hire at the booth on the side. Falling over is free.'),
  london.inside('warmingHut', 'Inside the Warming Hut', 'A potbelly stove, a skate rack and a bench, right beside the ice. The woodshed is through the back.'),
  london.look('chalet-street', { x: -20, z: 22 }, 28, 'Winter Wonderland Chalets', 'Two rows of wooden chalets face each other under strings of bunting.'),
  london.look('carol-green', { x: -20, z: 34.5 }, 28, 'Carol Green', 'A bandstand for the carols, a fire pit for cold hands and a family of snowmen.'),
  london.inside('christmasHouse', 'Inside the Christmas Cottage', 'A fireplace in the front room, and a toy workshop next door that nobody is meant to mention.'),

  river.look('river', { x: 0, z: -24 }, 96, 'The Riverside', 'One river runs from edge to edge of the case, with small landmarks standing on its far bank.'),
  river.look('footbridge', { x: 0, z: -16.5 }, 28, 'Tower Bridge', 'The only way over the water on foot. The lantern barge drifts by underneath, among the ice floes.', { up: 3 }),
  river.look('river-west', { x: -14, z: -31 }, 40, 'Cathedral Bank', 'A London terrace, a domed cathedral and a glass spire lit from within.', { up: 5 }),
  river.look('river-east', { x: 22, z: -30 }, 46, 'Pagoda Bank', 'A pagoda, Tokyo Tower and, at the very edge, a small Mount Fuji.', { up: 6 }),
  river.look('river-promenade', { x: 0, z: -34 }, 24, 'North Promenade', 'Two benches facing the lane, and the road north to Strasbourg and Nuremberg.'),

  strasbourg.look('strasbourg', { x: -21, z: -64 }, 58, 'Strasbourg', 'Pink stone, timbered houses and a ring of chalets round one very tall tree.'),
  strasbourg.look('christmas-square', sb.tree, 32, 'Christmas Square', 'Twelve chalets stand in a ring: bredele, mulled wine, pretzels, gingerbread and glass baubles.', { up: 5 }),
  strasbourg.look('petite-france', { x: -36, z: -56 }, 26, 'Petite France', 'Half-timbered houses lean over a frozen canal. Look for the stork’s nest on one of the chimneys.', { up: 2 }),
  strasbourg.look('cathedral-square', { x: -24, z: -77 }, 34, 'Cathedral Forecourt', 'One spire, never two. It reaches almost to the glass.', { up: 9 }),
  strasbourg.inside('strasbourgCathedral', 'Inside Strasbourg Cathedral', 'The rose window glows over the pews and a rack of votive candles. The organ is in the side chapel.'),

  nuremberg.look('nuremberg', { x: 21, z: -64 }, 58, 'Nuremberg', 'Red and white stripes as far as you can see, under the castle.'),
  nuremberg.look('nuremberg-stalls', { x: 18, z: -48 }, 28, 'Christkindlesmarkt Stalls', 'Lebkuchen, little grilled sausages and small people made out of prunes.'),
  nuremberg.look('hauptmarkt', nb.fountain, 22, 'Hauptmarkt', 'The gilded fountain has a ring in its fence. Turn it and make a wish.', { up: 3.5 }),
  nuremberg.look('frauenkirche', { x: 21, z: -77 }, 26, 'Frauenkirche Forecourt', 'The Christkind greets the square from the balcony above the door.', { up: 4 }),
  nuremberg.inside('nurembergFrauenkirche', 'Inside the Frauenkirche', 'Tall windows and candlelight in the nave. Next door, the gears that drive the clock figures.'),
  nuremberg.look('kaiserburg', nb.kaiserburg, 26, 'Kaiserburg', 'The castle keeps watch over the market from the back of the case.', { up: 4 }),
  nuremberg.look('nuremberg-quay', { x: 36, z: -58 }, 26, 'The Old Houses', 'A quiet row behind the stalls, with the windows lit.', { up: 2 }),

  tokyo.look('tokyo', { x: 23, z: 14 }, 60, 'Tokyo', 'Paper lanterns and steam, from the great red gate to the convenience store.'),
  tokyo.look('kaminarimon', L.kaminarimon, 20, 'Kaminarimon Gate', 'The gate with the giant red lantern. Everyone walks through it a little slower.', { up: 3 }),
  tokyo.look('nakamise', { x: 22, z: -4.5 }, 26, 'Nakamise Street', 'Two rows of stalls under paper lanterns: takoyaki, taiyaki, yakitori and lucky bags.'),
  tokyo.look('shrine', { x: 35.5, z: -5.5 }, 18, 'Shrine Grounds', 'Rinse your hands, bow twice and ring for the new year. There is a bell to strike at the back.', { up: 1 }),
  tokyo.inside('shrine', 'Inside the Shrine', 'An altar, a bronze mirror and a drum. The office beside it sells charms and fortunes.'),
  tokyo.look('koi-pond', L.pond, 18, 'Koi Pond', 'The pond is frozen, but the koi still swim about under the ice.'),
  tokyo.inside('cocoaHut', 'Inside the Cocoa Cabin', 'A steaming pot on the counter and a stove by the bench. The kitchen is round the side.'),
  tokyo.look('illumination', { x: 18, z: 10.5 }, 24, 'Illumination Tunnel', 'Eighteen metres of little lights. Walk through it at least twice.', { up: 1 }),
  tokyo.look('star-flyer', L.starFlyer, 24, 'Star Flyer Green', 'Chairs on chains sweep out over the grass, next to the mochi pounders.', { up: 4 }),
  tokyo.look('izakaya-alley', { x: 22.4, z: 22 }, 26, 'Izakaya Alley', 'Small counters face each other across the lane. Pull up a stool, somebody will move over.'),
  tokyo.inside('flagshipIzakaya', 'Inside the Izakaya', 'Yakitori over charcoal at the counter, and a tatami room for whoever stays longer.'),
  tokyo.look('konbini-plaza', { x: 28, z: 33.5 }, 28, 'Konbini Plaza', 'The brightest corner of the market. The heated table outside is always taken.'),
  tokyo.inside('konbini', 'Inside the Konbini', 'Everything you forgot to buy, in a few neat rows, and a stockroom full of cartons.'),
  tokyo.inside('teaPavilion', 'Inside the Tea Pavilion', 'Tatami, glowing paper screens and a kettle on the coals. The quietest room in the case.'),

  vienna.look('south-promenade', { x: 12, z: 46 }, 36, 'South Promenade', 'Behind the glass hall the road goes on: Prague to the west, Vienna to the east.'),
  vienna.look('vienna', { x: 21, z: 67 }, 58, 'Vienna', 'Punch, waltzes and a skating trail through the park.'),
  vienna.look('ringstrasse', { x: 13, z: 51.5 }, 22, 'Ringstrasse Townhouses', 'Tall pale houses with their lamps lit, on the way in from the promenade.', { up: 3 }),
  vienna.look('rathaus', vn.rathaus, 30, 'Vienna City Hall', 'Three towers, a wall of lit arches and a small gilded knight on the very top.', { up: 9 }),
  vienna.inside('viennaRathaus', 'Inside the Rathaus', 'A ballroom under pointed arches, and a coffee house in the foyer with cake on the tables.'),
  vienna.look('christkindlmarkt', { x: 16, z: 58.5 }, 26, 'Rathausplatz Christkindlmarkt', 'Punch, sausages, roast chestnuts and nativity figures, hut after hut.'),
  vienna.look('kinderchor', vn.choir, 16, "Children's Choir Stage", 'Five small singers, one patient conductor.'),
  vienna.look('rathauspark', vn.trail, 28, 'Rathauspark Skating Trail', 'The ice winds round the park tree instead of going nowhere in a rink.', { up: 2 }),
  vienna.look('riesenrad', { x: 37, z: 83 }, 28, 'Wiener Riesenrad', 'The old giant wheel, with cabins big enough for a dinner party.', { up: 7 }),
  vienna.look('vienna-south', { x: 20, z: 87 }, 26, 'The South Row', 'More townhouses close the square. From here you can already see the tip of the great tree.', { up: 2 }),

  prague.look('prague', { x: -21, z: 67 }, 58, 'Prague', 'Towers at the back, stalls in front and trdelník turning on every corner.'),
  prague.look('tyn-church', pg.tynChurch, 30, 'Týn Church', 'Two dark spires, a favourite roost of the local starlings.', { up: 10 }),
  prague.look('old-town-hall', { x: -14, z: 54 }, 28, 'Old Town Hall', 'The Astronomical Clock tells the hour, and a crowd usually turns up to check.', { up: 8 }),
  prague.inside('pragueTownHall', 'Inside the Old Town Hall', 'An oak council hall, and behind it the gears of the Astronomical Clock.'),
  prague.look('old-town-square', { x: -19, z: 67.6 }, 32, 'Old Town Square', 'The Jan Hus monument in the middle, a twelve-metre spruce beside it, and sheep in a pen by the crib.', { up: 2 }),
  prague.look('prague-houses', { x: -20, z: 87 }, 26, 'The Burgher Houses', 'Pastel fronts in a row, like a box of sweets.', { up: 2 }),

  grove.look('grove', { x: 0, z: 93 }, 26, 'Christmas Grove', 'Under the pine arch and into the wood, where it is suddenly quiet.', { up: 2 }),
  grove.look('grove-tree', gv, 44, 'The Great Tree', 'Twenty metres of baubles, bells and candles, with a toy train running round its foot.', { up: 8 }),
  grove.look('tallinn', { x: -17.6, z: 115.6 }, 20, 'Tallinn Corner', 'The old pharmacy from the Town Hall Square, with marzipan by the door and a small tree of its own.', { up: 2.5 }),

  whole('farewell', 'That was Fuyu Market', 'Every street and every room. The market carries on, so stay as long as you like: pick a district, or follow someone home.'),
]
