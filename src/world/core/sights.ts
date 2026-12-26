import { chime, requestCarol, softTone } from '../../audio/ambience'
import { cue, dropScene, lookUp, requestScene, stopLooking, type LookUp, type Scene } from '../sim/cues'
import { sim } from '../sim/core'
import { dayClock, dayHours, dayPhaseAt, dayPosOfHours, DAY_PHASES, setDayHour } from './daycycle'
import { fireBeat, type BeatId } from './events'
import { insideFootprint, interiorDef, type InteriorId } from './interiors'
import { LAYOUT } from './layout'
import { marketPhase, marketTime, PHASE_SECONDS, skipMarketTo } from './phase'
import { motion } from './motion'
import { beginNewYearNight, hoursIntoNewYear, isNewYear, isNewYearNight } from './newYear'
import { strikeBonsho } from '../props/bonshoState'
import { followPerson, OVERVIEW_CENTER_X, OVERVIEW_CENTER_Z, overviewFit, rabbit, ROOM_EDGE, showSpot } from './rabbit'
import { SECTIONS, sectionAt, sectionDef, sectionForInterior, showsIn, type SectionId } from './sections'
import { useSettings } from './settings'
import { useWorld, type ViewSpot } from './store'

/**
 * Sights: the events worth looking at, spread over the whole day. The visitor picks one in the guide's Events
 * tab (`playSight`: the clock, the camera and the event all go there), and the market starts one that suits the hour by
 * itself every minute or so (`tickSights`, unless switched off), with a whisper that says where to look.
 * fx/Sights.tsx draws the ones with a `sky` part; the townspeople play the ones with a `scene` (sim/director.ts).
 */
export type SkyId = 'airship' | 'balloons' | 'rainbow' | 'cranes' | 'starlings' | 'stars' | 'riverLights'

export interface Sight {
  id: string
  name: string
  blurb: string
  /** The whisper when it starts. */
  hint: string
  /** Clock hours it can be seen, from..to (may run past midnight), and the hour the day jumps to when picked outside them. */
  hours: readonly [from: number, to: number]
  hour: number
  /** Seconds it lasts. */
  secs: number
  /** Exactly one of these. */
  sky?: SkyId
  /** What the people below make of it, for one overhead. */
  look?: LookUp
  scene?: Scene
  beat?: BeatId
  /** A chord as it starts, for a scene. */
  tune?: readonly number[]
  /** A tune for the music box as it starts (audio/carols.ts), instead of a chord. */
  carol?: string
  /** Seconds between two strokes of the temple bell while it lasts. */
  strike?: number
  /** Part of New Year: it comes up by itself only then, but can be picked on any day. */
  newYear?: true
  /** Where it happens; without one, over whatever layer is on screen. */
  place?: ViewSpot
}

const { marketHall, hallway, river, grove, strasbourg, nuremberg, prague, vienna, mochitsuki, tallinn, starCorner, elizabethTower, joyaBell, shrine } = LAYOUT
/** Open ground for a crowd: in front of the clock tower, beside the temple bell, and before the shrine. */
const TOWER_CROWD = { x: elizabethTower.x - 3, z: elizabethTower.z + 4.3, r: 1.8, look: elizabethTower }
const BELL_QUEUE = { x: joyaBell.x + 2.2, z: joyaBell.z + 0.3, r: 1.8, look: joyaBell, reach: 48 }
const SHRINE_FRONT = { x: shrine.x - 3.8, z: shrine.z + 2.7, r: 1.3, look: shrine, reach: 48 }
/** West of the park tree, which would hide the dancers. */
const FIRST_WALTZ = { x: vienna.tree.x - 7, z: vienna.rathaus.z + 9.5 }
const ORLOJ_VIEW: ViewSpot = { x: prague.lane.x + 2, z: prague.lane.maxZ - 2.5, zoom: 38, yaw: -Math.PI / 4 }
const ORLOJ_RING = { x: prague.lane.x + 1, z: prague.lane.maxZ, r: 1.8, look: { x: prague.townHall.x - 2.5, z: prague.townHall.z + 3 } }
/** Up one side of the promenade and back down the other. */
const PROMENADE_ROUND = {
  from: { x: 2.2, z: hallway.maxZ - 8 },
  stops: [{ x: 2.6, z: 6 }, { x: 2.6, z: hallway.minZ + 3.5 }, { x: -2.6, z: hallway.minZ + 3.5 }, { x: -2.6, z: 6 }, { x: -2.2, z: hallway.maxZ - 8 }],
}
const CHOIR = vienna.choir
/** Inside a building (core/interiors.ts). */
function room(id: InteriorId): ViewSpot {
  const { x, z } = interiorDef(id)!
  return { room: id, x, z }
}

/** The ones over every layer, then the districts north to south, each with something for the day, the evening and indoors. The beats have their own timetable (core/events.ts), so only the others come up at random. */
export const SIGHTS: readonly Sight[] = [
  // ---- overhead, on whatever layer is on screen ----
  { id: 'balloons', name: 'Hot-air balloons', blurb: 'Five little balloons drift over the roofs', hint: 'Look up: hot-air balloons are drifting over the roofs.', hours: [5.5, 10], hour: 7, secs: 45, sky: 'balloons', look: { status: 'watching the balloons', line: "Five of them! Wave, they might wave back.", emotes: ['lookup', 'wave', 'lookup'] } },
  { id: 'rainbow', name: 'Winter rainbow', blurb: 'Ice crystals glitter under a pale arc', hint: 'Ice crystals in the sun, and a rainbow over the roofs.', hours: [9, 15], hour: 12, secs: 34, sky: 'rainbow', look: { status: 'looking at the rainbow', line: "A rainbow, in this cold. Would you believe it.", emotes: ['lookup', 'lookup', 'clap'] } },
  { id: 'cranes', name: 'Paper cranes', blurb: 'A flock of folded cranes comes by', hint: 'Look up: a flock of paper cranes is passing.', hours: [10, 16.5], hour: 13, secs: 32, sky: 'cranes', look: { status: 'watching the paper cranes', line: "Paper cranes. Somebody folded every single one.", emotes: ['lookup', 'lookup', 'clap'] } },
  { id: 'airship', name: 'Paper airship', blurb: 'It tows a long string of pennants', hint: 'Look up: a paper airship is passing with its pennants.', hours: [10, 17], hour: 14, secs: 40, sky: 'airship', look: { status: 'watching the airship go by', line: "An airship! Look at the length of those flags.", emotes: ['lookup', 'wave', 'lookup'] } },
  { id: 'starlings', name: 'Starlings', blurb: 'A great swirl of birds before dusk', hint: 'The starlings are dancing over the roofs before dusk.', hours: [15, 18], hour: 16.5, secs: 36, sky: 'starlings', look: { status: 'watching the starlings', line: "There they go. Never once bumped into each other.", emotes: ['lookup'] } },
  { id: 'sleigh', name: "Santa's sleigh", blurb: 'Reindeer, bells and gold sparks', hint: '', hours: [17.5, 31.5], hour: 22, secs: 18, beat: 'sleigh' },
  { id: 'stars', name: 'Shooting stars', blurb: 'Make a wish, there are several', hint: 'Shooting stars! Make a wish.', hours: [19.5, 29.5], hour: 23, secs: 26, sky: 'stars', look: { status: 'making a wish', line: "There, a shooting star! Quick, a wish.", emotes: ['lookup', 'pray', 'lookup'] } },

  // ---- Strasbourg ----
  { id: 'organ', name: 'Morning organ', blurb: 'The cathedral fills with sound', hint: 'The great organ is playing in Strasbourg Cathedral.', hours: [7.5, 13], hour: 9, secs: 30, tune: [261.6, 329.6, 392, 523.3], place: room('strasbourgCathedral'),
    scene: { kind: 'gather', status: 'listening to the great organ', line: 'Hush now. The great organ.', emotes: ['lookup', 'pray', 'listen'], secs: 28, burst: 'note' } },
  { id: 'ring-dance', name: 'Ring dance', blurb: 'Hand in hand round the great tree', hint: 'They are dancing round the great tree in Strasbourg.', hours: [16, 23.5], hour: 18, secs: 40, tune: [587.3, 740, 880], place: { x: strasbourg.tree.x, z: strasbourg.tree.z, zoom: 34 },
    scene: { kind: 'gather', status: 'dancing round the great tree', line: 'Everyone round the tree, and off we go!', emotes: ['dance', 'dance', 'clap', 'laugh'], secs: 30, burst: 'note', ring: { x: strasbourg.tree.x, z: strasbourg.tree.z, r: 4 } } },
  // ---- Nuremberg ----
  { id: 'christkind', name: 'The Christkind speaks', blurb: 'A greeting for the whole square', hint: 'The Christkind is greeting the square in Nuremberg.', hours: [10, 20], hour: 17, secs: 40, tune: [784, 987.8, 1174.7], place: { x: 21, z: -74, zoom: 44 },
    scene: { kind: 'gather', status: "at the Christkind's greeting", line: 'You men and women who were children once yourselves, welcome!', emotes: ['wave', 'clap', 'lookup', 'cheer'], secs: 30, burst: 'sparkle', lead: 'christkind', ring: { x: 21, z: -74.6, r: 3.2 } } },
  { id: 'candles', name: 'Evening song', blurb: 'Two voices in the Frauenkirche', hint: 'Someone is singing in the Frauenkirche.', hours: [17, 24], hour: 20, secs: 30, tune: [392, 493.9, 587.3], place: room('nurembergFrauenkirche'),
    scene: { kind: 'gather', status: 'singing by candlelight', line: '♪ Lo, how a rose e\'er blooming ♪', emotes: ['sing', 'sing', 'pray'], secs: 28, burst: 'note' } },
  { id: 'lantern-walk', name: "Children's lantern walk", blurb: 'Little lights round and round the golden fountain', hint: 'The children are setting off with their lanterns in Nuremberg.', hours: [16, 21], hour: 17.5, secs: 85, tune: [523.3, 659.3, 784], place: { x: nuremberg.fountain.x, z: nuremberg.fountain.z, zoom: 44 },
    scene: { kind: 'procession', id: 'lanternWalk', gathering: 'lighting a lantern for the walk', status: 'on the lantern walk', line: 'Has everyone got a light? Then follow me!', calls: ['♪ I go with my little lantern ♪', '♪ and my lantern goes with me ♪', '♪ up above the stars are shining ♪', '♪ and down here so are we ♪'], emote: 'sing', item: 'lantern', max: 8, kids: true,
      from: { x: 14, z: -60 }, stops: [[17, -56], [21, -54.5], [25, -56], [26.5, -60], [25, -64], [21, -65.5], [17, -64], [15.5, -60], [17, -56], [21, -54.5]].map(([x, z]) => ({ x: x!, z: z! })) } },
  // ---- Riverside ----
  { id: 'river-lights', name: 'River lanterns', blurb: 'Candles in paper boxes float downstream', hint: 'Paper lanterns are floating down the river.', hours: [17.5, 29.5], hour: 20, secs: 60, sky: 'riverLights', look: { status: 'watching the river lanterns', line: "Look how they keep together all the way down.", emotes: ['lookup', 'listen'] }, place: { x: 6, z: river.z, zoom: 24 } },
  { id: 'stargazing', name: 'Stargazing', blurb: 'Taking turns at the telescope', hint: 'They are taking turns at the telescope on the North Promenade.', hours: [20, 29.5], hour: 22.5, secs: 45, tune: [659.3, 987.8, 1318.5], place: { x: starCorner.x, z: starCorner.z, zoom: 52 },
    scene: { kind: 'gather', status: 'stargazing on the promenade', line: 'There, just over the tower. Let your eyes get used to the dark.', emotes: ['lookup', 'point', 'lookup', 'listen'], secs: 34, burst: 'sparkle', ring: { x: starCorner.x, z: starCorner.z, r: 2.4 } } },
  { id: 'fireworks', name: 'Fireworks', blurb: 'Soft bursts above the river', hint: '', hours: [18, 28], hour: 21, secs: 12, beat: 'fireworks', place: { x: 0, z: river.z, zoom: 16 } },
  // ---- London ----
  { id: 'baking', name: 'Gingerbread morning', blurb: 'First tray out in the cottage', hint: 'The first gingerbread is coming out of the oven in the Christmas Cottage.', hours: [6, 12], hour: 8, secs: 30, place: room('christmasHouse'),
    scene: { kind: 'gather', status: 'tasting the first gingerbread', line: 'Careful, the tray is hot!', emotes: ['eat', 'cook', 'laugh', 'clap'], secs: 28, item: 'snack', burst: 'steam' } },
  { id: 'santa', name: "Santa's round", blurb: 'He rings his way along the chalets', hint: 'Santa is ringing his way along the London chalets.', hours: [10, 21], hour: 14, secs: 60, scene: { kind: 'santa' }, place: { x: -20, z: 22, zoom: 44 } },
  { id: 'singalong', name: 'Pub singalong', blurb: 'The whole bar knows the words', hint: 'The whole pub is singing.', hours: [17, 25], hour: 20.5, secs: 32, tune: [440, 554.4, 659.3], place: room('pub'),
    scene: { kind: 'gather', status: 'singing along in the pub', line: '♪ Here we come a-wassailing among the leaves so green ♪', emotes: ['sing', 'sip', 'sing', 'cheer'], secs: 30, item: 'cup', burst: 'note' } },
  { id: 'stories', name: 'Stories by the stove', blurb: 'Night owls in the warming hut', hint: 'Someone is telling a story by the stove in the Warming Hut.', hours: [21, 30], hour: 23.5, secs: 30, place: room('warmingHut'),
    scene: { kind: 'gather', status: 'trading stories by the stove', line: 'So there I was, up to my knees in snow, and the bell rang by itself.', emotes: ['talk', 'listen', 'warm', 'laugh'], secs: 28, burst: 'steam' } },
  // ---- the hallway ----
  { id: 'bells', name: 'Hall bells', blurb: 'The market hall rings out', hint: '', hours: [7, 22], hour: 9, secs: 8, beat: 'hall-bell', place: { x: 4, z: 35.5, zoom: 64 } },
  { id: 'parade', name: 'Lantern parade', blurb: 'Neighbours carry lanterns down the promenade', hint: 'A lantern parade is gathering on the promenade.', hours: [17, 24], hour: 19, secs: 90, 
    scene: { kind: 'procession', id: 'lanternParade', gathering: 'gathering for the lantern parade', status: 'walking in the lantern parade', line: 'Lanterns up, everyone. Off we go!', emote: 'sing', item: 'lantern', max: 7, ...PROMENADE_ROUND }, place: { x: 1.5, z: hallway.maxZ - 7, zoom: 44 } },
  { id: 'sky-lanterns', name: 'Sky lanterns', blurb: 'Let go together from the hall plaza', hint: '', hours: [18, 28], hour: 21.5, secs: 40, beat: 'lantern-release', place: { x: marketHall.x, z: marketHall.z - marketHall.depth / 2 - 4, zoom: 32 } },
  // ---- Tokyo ----
  { id: 'prayer', name: 'First prayer', blurb: 'Dawn at the shrine', hint: 'The first prayer of the day is said at the shrine.', hours: [4, 9], hour: 6, secs: 28, tune: [220, 329.6], place: room('shrine'),
    scene: { kind: 'gather', status: 'saying the first prayer of the day', line: 'May the day be kind to everyone at the market.', emotes: ['pray', 'bow', 'pray'], secs: 26, burst: 'sparkle' } },
  { id: 'mochi', name: 'Mochi pounding', blurb: 'A crowd claps the mallet along', hint: 'They are pounding mochi in Tokyo, and everyone claps along.', hours: [9, 17], hour: 11, secs: 40, tune: [659.3, 784], place: { x: mochitsuki.x, z: mochitsuki.z, zoom: 48, yaw: Math.PI },
    scene: { kind: 'gather', status: 'clapping along to the mochi pounding', line: 'Yoisho! And again, yoisho!', emotes: ['clap', 'cheer', 'clap', 'laugh'], secs: 30, burst: 'steam', ring: { x: mochitsuki.x, z: mochitsuki.z, r: 2.6 } } },
  { id: 'tea', name: 'Tea ceremony', blurb: 'A quiet bowl in the pavilion', hint: 'Tea is being served in the Tea Pavilion.', hours: [9, 18], hour: 15, secs: 30, tune: [440, 523.3], place: room('teaPavilion'),
    scene: { kind: 'gather', status: 'sharing a bowl of tea', line: 'Please, turn the bowl twice, then drink.', emotes: ['sip', 'bow', 'sip', 'listen'], secs: 28, item: 'cup', burst: 'steam' } },
  { id: 'kanpai', name: 'Kanpai!', blurb: 'A toast in the izakaya', hint: 'Glasses are going up in the izakaya. Kanpai!', hours: [17, 26], hour: 19.5, secs: 30, tune: [784, 1046.5], place: room('flagshipIzakaya'),
    scene: { kind: 'gather', status: 'raising a glass in the izakaya', line: 'To the snow, and to whoever has to shovel it. Kanpai!', emotes: ['cheer', 'sip', 'laugh', 'sip'], secs: 28, item: 'cup', burst: 'heart' } },
  { id: 'fire-watch', name: 'Night watch', blurb: 'Clappers and a call down the alley', hint: 'The night watch is going round the izakaya alley with its clappers.', hours: [21, 29], hour: 23, secs: 70, tune: [1318.5, 1318.5], place: { x: 21, z: 21.5, zoom: 50, yaw: Math.PI / 4 },
    scene: { kind: 'procession', id: 'fireWatch', gathering: 'turning out for the night watch', status: 'on the night watch', line: 'Clack, clack. Night watch, coming through!', calls: ['Hi no yojin! Mind your fires!', 'One match can start a blaze!', 'Hi no yojin! Lamps out, stoves low!'], emote: 'clap', item: 'lantern', max: 4,
      from: { x: 13.6, z: 22.4 }, stops: [{ x: 29.4, z: 22.4 }, { x: 13.6, z: 22.4 }] } },
  // ---- Prague ----
  { id: 'clock', name: 'The clock strikes', blurb: 'A crowd looks up at the Orloj', hint: 'The Astronomical Clock is about to strike in Prague.', hours: [8, 23], hour: 12, secs: 40, tune: [329.6, 415.3, 493.9], place: ORLOJ_VIEW,
    scene: { kind: 'gather', status: 'watching the Astronomical Clock strike', line: 'Look, look, the little doors are opening!', emotes: ['lookup', 'point', 'clap', 'lookup'], secs: 28, burst: 'sparkle', ring: ORLOJ_RING } },
  { id: 'clockwork', name: 'Behind the clock', blurb: 'A tour of the Old Town Hall', hint: 'The clerk is showing someone round the Old Town Hall.', hours: [9, 18], hour: 10, secs: 28, place: room('pragueTownHall'),
    scene: { kind: 'gather', status: 'on a tour of the Old Town Hall', line: 'Six hundred years, and it is still only a little late.', emotes: ['point', 'lookup', 'talk', 'listen'], secs: 26 } },
  // ---- Vienna ----
  { id: 'choir', name: 'Choir practice', blurb: 'The children try out a new carol', hint: "The Children's Choir is practising in Vienna.", hours: [9, 14], hour: 11, secs: 40, tune: [523.3, 587.3, 659.3], place: { x: CHOIR.x + 3, z: CHOIR.z, zoom: 48 },
    scene: { kind: 'gather', status: 'listening to the choir practise', line: 'From the top, please, and this time all together.', emotes: ['listen', 'listen', 'clap', 'sing'], secs: 30, burst: 'note', ring: { x: CHOIR.x + 4, z: CHOIR.z, r: 1.6, look: CHOIR } } },
  { id: 'ball', name: 'Waltz lesson', blurb: 'One, two, three in the Rathaus', hint: 'There is a waltz lesson in the Rathaus.', hours: [13, 19], hour: 16, secs: 30, tune: [523.3, 659.3, 784], place: room('viennaRathaus'),
    scene: { kind: 'gather', status: 'learning to waltz', line: 'One, two, three, and mind the feet!', emotes: ['dance', 'dance', 'laugh', 'bow'], secs: 28, burst: 'note' } },
  { id: 'waltz', name: 'Open-air waltz', blurb: 'Dancing on the Rathausplatz', hint: 'They are waltzing in the snow in Vienna.', hours: [18, 25], hour: 21, secs: 40, tune: [587.3, 740, 880], place: { x: vienna.tree.x, z: vienna.rathaus.z + 8, zoom: 40 },
    scene: { kind: 'gather', status: 'waltzing on the Rathausplatz', line: 'May I have this one? It is a slow one.', emotes: ['dance', 'dance', 'dance', 'laugh'], secs: 30, burst: 'heart', ring: { x: vienna.tree.x, z: vienna.rathaus.z + 8, r: 2.4 } } },
  // ---- the Christmas Grove ----
  { id: 'snowballs', name: 'Snowball fight', blurb: 'The children have found the good snow', hint: 'Snowballs are flying: the children have started something.', hours: [8, 17], hour: 11, secs: 40, scene: { kind: 'snowballs' }, place: { x: grove.x, z: grove.z - 6, zoom: 40 } },
  { id: 'grove-carols', name: 'Round the Great Tree', blurb: 'Everybody sings up at the star', hint: 'Everyone is singing round the Great Tree in the grove.', hours: [16, 24], hour: 19, secs: 45, tune: [392, 523.3, 659.3], place: { x: grove.x, z: grove.z, zoom: 28 },
    scene: { kind: 'gather', status: 'singing round the Great Tree', line: '♪ O Christmas tree, O Christmas tree, how lovely are thy branches ♪', emotes: ['sing', 'lookup', 'sing', 'clap'], secs: 32, burst: 'note', ring: { x: grove.x, z: grove.z, r: grove.tree.railR + 1 } } },
  { id: 'marzipan', name: 'Marzipan tasting', blurb: 'The old pharmacy puts out a tray', hint: 'There is marzipan to taste at the old Tallinn pharmacy, in the grove.', hours: [9, 17], hour: 14, secs: 38, tune: [659.3, 784, 880], place: { x: tallinn.table.x + 1.4, z: tallinn.table.z, zoom: 52 },
    scene: { kind: 'gather', status: 'tasting marzipan at the old pharmacy', line: 'They used to sell this as medicine, you know. I feel better already.', emotes: ['eat', 'eat', 'laugh', 'clap'], secs: 28, item: 'snack', burst: 'heart', ring: { x: tallinn.table.x + 1.6, z: tallinn.table.z, r: 1.4, look: tallinn.table } } },
  // ---- New Year, one or more per district: hours of the last evening (17 and later) or of New Year's Day ----
  { id: 'reveillon', newYear: true, name: "New Year's Eve toast", blurb: 'Glasses up under the great tree', hint: "They are toasting New Year's Eve under the great tree in Strasbourg.", hours: [19, 24], hour: 21, secs: 40, tune: [587.3, 740, 880], place: { x: strasbourg.tree.x, z: strasbourg.tree.z, zoom: 34 },
    scene: { kind: 'gather', status: 'toasting the old year', line: 'To the old year. It did its best, and so did we. Santé!', emotes: ['cheer', 'sip', 'laugh', 'sip'], secs: 30, item: 'cup', burst: 'sparkle', ring: { x: strasbourg.tree.x, z: strasbourg.tree.z, r: 4 } } },
  { id: 'lucky-pigs', newYear: true, name: 'Marzipan pigs', blurb: 'A little luck for everyone', hint: 'They are handing round marzipan pigs for luck in Nuremberg.', hours: [9, 17], hour: 10.5, secs: 40, tune: [784, 987.8, 1174.7], place: { x: 21, z: -74, zoom: 44 },
    scene: { kind: 'gather', status: 'sharing marzipan pigs for luck', line: 'A pig for you, and a pig for you. You have to eat it, or the luck goes stale.', emotes: ['eat', 'laugh', 'eat', 'clap'], secs: 30, item: 'snack', burst: 'heart', ring: { x: 21, z: -74.6, r: 3.2 } } },
  { id: 'first-sunrise', newYear: true, name: 'First sunrise', blurb: 'Waiting for the light on the promenade', hint: 'They are waiting for the first sunrise of the year on the North Promenade.', hours: [5, 8], hour: 6.5, secs: 45, tune: [392, 523.3, 659.3], place: { x: starCorner.x, z: starCorner.z, zoom: 52 },
    scene: { kind: 'gather', status: 'watching the first sunrise', line: 'There it is. The very first one, and nobody has used it yet.', emotes: ['point', 'listen', 'pray', 'cheer'], secs: 34, burst: 'sparkle', ring: { x: starCorner.x, z: starCorner.z, r: 2.4, look: { x: 40, z: starCorner.z } } } },
  { id: 'tower-midnight', newYear: true, name: 'Under the clock tower', blurb: 'Auld Lang Syne, arms linked', hint: 'A crowd is singing under the clock tower in London.', hours: [23, 25], hour: 23.5, secs: 50, carol: 'Auld Lang Syne', place: { x: TOWER_CROWD.x, z: TOWER_CROWD.z, zoom: 44, yaw: -Math.PI / 4 },
    scene: { kind: 'gather', status: 'singing under the clock tower', line: '♪ We’ll take a cup o’ kindness yet, for auld lang syne ♪', emotes: ['sing', 'lookup', 'sing', 'cheer'], secs: 38, burst: 'note', ring: TOWER_CROWD } },
  { id: 'new-year-parade', newYear: true, name: "New Year's Day parade", blurb: 'Neighbours march down the promenade', hint: "The New Year's Day parade is gathering on the promenade.", hours: [11, 17], hour: 12, secs: 90, tune: [523.3, 659.3, 784, 1046.5], place: { x: 1.5, z: hallway.maxZ - 7, zoom: 44 },
    scene: { kind: 'procession', id: 'newYearParade', gathering: "lining up for the New Year's Day parade", status: "marching in the New Year's Day parade", line: 'Best foot forward. The first parade of the year sets the tone!', calls: ['Happy New Year, London!', 'Happy New Year, Tokyo!', 'And a very good one to all of you!'], emote: 'wave', max: 7, ...PROMENADE_ROUND } },
  { id: 'soba', newYear: true, name: 'Year-crossing soba', blurb: 'Long noodles for a long life', hint: 'They are eating year-crossing noodles in the izakaya.', hours: [17, 24], hour: 20, secs: 30, tune: [784, 1046.5], place: room('flagshipIzakaya'),
    scene: { kind: 'gather', status: 'eating year-crossing soba', line: 'Finish your noodles before midnight, or the old year hangs on to you.', emotes: ['eat', 'eat', 'laugh', 'bow'], secs: 28, item: 'snack', burst: 'steam' } },
  { id: 'temple-bell', newYear: true, name: 'The temple bell', blurb: 'One hundred and eight strokes', hint: 'The temple bell is ringing out the old year in Tokyo.', hours: [23, 25], hour: 23.5, secs: 50, strike: 7, place: { x: BELL_QUEUE.x - 1, z: BELL_QUEUE.z, zoom: 50, yaw: Math.PI },
    scene: { kind: 'gather', status: 'listening to the temple bell', line: 'A hundred and eight in all, one for every worry. I brought most of mine.', emotes: ['pray', 'listen', 'bow', 'listen'], secs: 40, burst: 'sparkle', ring: BELL_QUEUE } },
  { id: 'first-shrine', newYear: true, name: 'First shrine visit', blurb: 'Two bows, two claps, one wish', hint: 'They are making the first shrine visit of the year in Tokyo.', hours: [0, 14], hour: 9, secs: 40, tune: [220, 329.6], place: { x: SHRINE_FRONT.x + 1.5, z: SHRINE_FRONT.z, zoom: 58, yaw: -Math.PI / 4 },
    scene: { kind: 'gather', status: 'on the first shrine visit of the year', line: 'Akemashite omedetou! Two bows, two claps, and do not say the wish out loud.', emotes: ['bow', 'clap', 'pray', 'bow'], secs: 30, burst: 'sparkle', ring: SHRINE_FRONT } },
  { id: 'clock-midnight', newYear: true, name: 'The Orloj at New Year', blurb: 'The old clock lets the new year in', hint: 'A crowd is waiting under the Astronomical Clock in Prague.', hours: [23, 25], hour: 23.5, secs: 40, tune: [329.6, 415.3, 493.9], place: ORLOJ_VIEW,
    scene: { kind: 'gather', status: 'under the Astronomical Clock at New Year', line: 'Six hundred New Years, and that clock has not missed one. Well, hardly one.', emotes: ['lookup', 'point', 'cheer', 'sip'], secs: 30, item: 'cup', burst: 'sparkle', ring: ORLOJ_RING } },
  { id: 'first-waltz', newYear: true, name: 'The first waltz', blurb: 'The Blue Danube, right after midnight', hint: 'They are dancing the first waltz of the year in Vienna.', hours: [0, 2], hour: 0.1, secs: 50, carol: 'Blue Danube', place: { ...FIRST_WALTZ, zoom: 40, yaw: -Math.PI / 4 },
    scene: { kind: 'gather', status: 'dancing the first waltz of the year', line: 'The Blue Danube! Quickly, before the new year is an hour old.', emotes: ['dance', 'dance', 'dance', 'laugh'], secs: 38, burst: 'heart', ring: { ...FIRST_WALTZ, r: 2.6 } } },
  { id: 'resolutions', newYear: true, name: 'Resolutions', blurb: 'Wishes told to the Great Tree', hint: 'They are telling the Great Tree their resolutions in the grove.', hours: [17, 24], hour: 19.5, secs: 45, tune: [392, 523.3, 659.3], place: { x: grove.x, z: grove.z, zoom: 28 },
    scene: { kind: 'gather', status: 'making resolutions at the Great Tree', line: 'Fewer biscuits. No, wait. Better biscuits.', emotes: ['lookup', 'pray', 'laugh', 'clap'], secs: 32, burst: 'sparkle', ring: { x: grove.x, z: grove.z, r: grove.tree.railR + 1 } } },
]

/** Bumped once per showing; fx/Sights.tsx compares them with its own refs. */
export const skySignals: Record<SkyId, number> = { airship: 0, balloons: 0, rainbow: 0, cranes: 0, starlings: 0, stars: 0, riverLights: 0 }
/** The one in the sky now: another one ends it. */
export const skyNow = { id: '' as SkyId | '' }

/** Take down what is up there, and let the people below get on. */
function clearSky(): void {
  if (skyNow.id) stopLooking(skyNow.id)
  skyNow.id = ''
}

export function suits(s: Sight, hour = dayHours()): boolean {
  const [from, to] = s.hours
  return (hour >= from && hour < to) || (hour + 24 >= from && hour + 24 < to)
}

/**
 * Whether the market may start it by itself now. New Year's only at New Year, and on the visitor's own clock only in the right part of
 * it: no shrine visit on the morning of the 31st, no countdown crowd on the night of the 1st.
 */
export function comesUp(s: Sight): boolean {
  if (!suits(s)) return false
  if (!s.newYear) return true
  if (!isNewYear()) return false
  const into = hoursIntoNewYear()
  if (dayClock.offset !== 0 || dayClock.pin !== null || Math.abs(into) > 24) return true
  const [from, to] = s.hours
  const eve = from >= 17 ? 24 : 0
  return into >= from - eve && into < to - eve
}

/** The district it belongs to; '' for the ones seen everywhere. */
export const sightSection = (s: Sight): SectionId | '' => (!s.place ? '' : s.place.room ? sectionForInterior(s.place.room) : sectionAt(s.place.x, s.place.z))

/** Where to look for it, in a word or two. */
export function sightWhere(s: Sight): string {
  if (s.place?.room) return interiorDef(s.place.room)?.name.replace(/^(the|an?) /i, '') ?? ''
  return sectionDef(sightSection(s))?.name ?? 'Overhead'
}

/** The part of the day it belongs to, for the button. */
export const sightTime = (s: Sight): string => DAY_PHASES[dayPhaseAt(dayPosOfHours(s.hour))] ?? ''

/** Seconds into the late phase from which the stalls close and everyone heads for the hall (sim/life.ts isClosing), less a margin. */
const CLOSING = 45
const closing = (t: number) => marketPhase(t) === 2 && marketTime(t) % PHASE_SECONDS > CLOSING

/** The children play where the visitor is, when there are two of them there. */
function kidsHere(section: SectionId | ''): boolean {
  if (!section) return false
  let n = 0
  for (const a of sim.agents.values()) if (!a.gone && a.person.role === 'kid' && a.person.roams && showsIn(section, a.x, a.z)) n++
  return n >= 2
}

/** Where to go to see it: its own place, or the layer on screen (from a room: the district round it). */
function spotOf(s: Sight): ViewSpot {
  const here = sectionDef(rabbit.section)
  // the children may all be elsewhere just now: then the snowballs fly here, or in the first district that has two of them
  if (s.scene?.kind === 'snowballs' && s.place && !kidsHere(sectionAt(s.place.x, s.place.z))) {
    const def = kidsHere(rabbit.section) ? here : SECTIONS.find((d) => kidsHere(d.id))
    if (def) return { x: def.cx, z: def.cz, zoom: def.defaultZoom }
  }
  if (here && !s.place) return { x: here.cx, z: here.cz, zoom: here.defaultZoom }
  return s.place ?? { overview: true, x: OVERVIEW_CENTER_X, z: OVERVIEW_CENTER_Z, zoom: overviewFit.zoom }
}

/** Whether it can be seen on the layer on screen now, without going anywhere. */
const isHere = (s: Sight) => (s.place?.room ?? '') === rabbit.id && (!!s.place?.room || !s.place || (rabbit.section !== '' && (showsIn(rabbit.section, s.place.x, s.place.z) || (s.scene?.kind === 'snowballs' && kidsHere(rabbit.section)))))

/** Whether the visitor is where this sight happens. */
export const sightIsHere = (id: string): boolean => SIGHTS.some((s) => s.id === id && isHere(s))

function whisper(s: Sight): void {
  const { x, z, zoom } = spotOf(s)
  useWorld.getState().setEventWhisper({ id: s.id, text: s.hint, x, z, zoom: zoom ?? 14, sight: s.id, here: running.id === s.id && isHere(s), expiresAt: Date.now() + WHISPER_MS })
}

function start(s: Sight, t: number): void {
  running = { id: s.id, at: t }
  if (s.sky) {
    skySignals[s.sky]++
    skyNow.id = s.sky
    // it goes along when the visitor moves on to another district
    if (s.look) lookUp(s.sky, s.look, motion.reduced ? s.secs / 0.6 : s.secs, (x, z) => !rabbit.section || showsIn(rabbit.section, x, z))
  }
  if (s.beat) fireBeat(s.beat, t)
  if (s.scene) {
    const { section, id } = rabbit
    requestScene(s.scene, id ? (x, z) => insideFootprint(id, x, z, ROOM_EDGE) : (x, z) => showsIn(section, x, z, s.scene?.kind === 'procession' ? PARADE_PAD : 0))
    if (s.tune) chime([...s.tune])
    if (s.carol) requestCarol(s.carol)
    if (s.strike) nextStroke = t + 2
  }
}

const WHISPER_MS = 12_000
/** The promenade is narrow: neighbours come out of London and Tokyo to join the parade from this far (m). */
const PARADE_PAD = 12
/** Seconds between two sights the market starts by itself, and before the first. */
const GAP = [50, 80] as const
const FIRST = 18
/** A scene that finds no cast in this long is let go. */
const CAST_S = 12
/** ...and a place that cannot be reached in this long, too. */
const ARRIVE_S = 30
/** How often one that is on screen is preferred to an invitation elsewhere. */
const HERE_FIRST = 0.65
/** How often one of New Year's is preferred while there is one. */
const NEW_YEAR_FIRST = 0.6
/** This many of the last ones do not come up again. */
const RECENT = 4

let running = { id: '', at: -1e9 }
/** Picked by the visitor, waiting for its layer to be on screen. */
let picked: { sight: Sight; moved: boolean; at: number } | null = null
/** A scene the director is casting; `follow`: the camera goes to its lead; `on`: the layer it was asked for on. */
let casting: { sight: Sight; at: number; follow: boolean; on: string } | null = null
const layer = () => `${rabbit.section}/${rabbit.id}`
let nextAt = -1
/** When the temple bell is struck next, for a sight with `strike`. */
let nextStroke = 0
/** When the last one started is over. */
let overAt = 0
/** When New Year was greeted: the next one, if it comes soon, is New Year's own on this very layer. */
let greetedAt = -Infinity
const GREETED_S = 90
/** The midnight song (core/events.ts) is over this long after midnight; another tune waits for it. */
const MIDNIGHT_SONG = 'Auld Lang Syne'
const MIDNIGHT_SONG_S = 38
const recent: string[] = []

/** Go and see one: sets the clock when it cannot be seen at this hour, takes the camera there and starts it on arrival. */
export function playSight(s: Sight, t: number): void {
  // another of New Year's keeps the New Year's night going that was begun from the guide
  const keep = s.newYear && isNewYearNight()
  if (!suits(s)) setDayHour(s.hour)
  if (keep) beginNewYearNight()
  // not into closing time, when everyone leaves for the hall
  if (s.scene && closing(t)) skipMarketTo(0, 1, t)
  useWorld.getState().setEventWhisper(null)
  useWorld.getState().setWatching(null)
  // what is up there now belongs to the last pick, perhaps to another hour
  clearSky()
  picked = { sight: s, moved: false, at: t }
  casting = null
}

/** The whisper's button: to the one going on now, or have it begin when it is somewhere else (or over). */
export function visitSight(id: string, t: number): void {
  const s = SIGHTS.find((x) => x.id === id)
  if (!s) return
  if (running.id !== id || t - running.at > s.secs * 0.6 || !isHere(s)) playSight(s, t)
  else if (s.scene && s.scene.kind !== 'gather' && cue.lead) followPerson(cue.lead, s.place?.zoom)
  else showSpot(spotOf(s))
}

/** One that suits the hour, preferably not a recent one. */
export function randomSight(all = false, ok: (s: Sight) => boolean = () => true): Sight | undefined {
  const fit = SIGHTS.filter((s) => comesUp(s) && (all || !s.beat) && ok(s))
  const fresh = fit.filter((s) => !recent.includes(s.id))
  const ofNewYear = fresh.filter((s) => s.newYear)
  const from = ofNewYear.length > 0 && Math.random() < NEW_YEAR_FIRST ? ofNewYear : fresh.length > 0 ? fresh : fit
  const s = from[Math.floor(Math.random() * from.length)]
  if (s) remember(s)
  return s
}

function remember(s: Sight): void {
  recent.push(s.id)
  if (recent.length > RECENT) recent.shift()
}

let held = false
/** An open panel covers the whispers: no random event starts until it closes (ui/Hud.tsx). */
export const holdSights = (on: boolean) => {
  held = on
}

/** Call once per frame, after tickEvents, with the render clock. */
export function tickSights(t: number): void {
  // the clock was moved to another hour: no rainbow at midnight (one that began late in its hours may finish)
  if (skyNow.id) {
    const up = SIGHTS.find((s) => s.sky === skyNow.id)
    const hour = dayHours()
    if (up && !suits(up, hour) && !suits(up, hour - 1)) clearSky()
  }
  const ringing = running.id ? SIGHTS.find((s) => s.id === running.id) : undefined
  if (ringing?.strike && t < running.at + ringing.secs && t >= nextStroke) {
    nextStroke = t + ringing.strike
    // heard and seen only from its own district
    if (isHere(ringing)) {
      strikeBonsho()
      softTone(98, 2.4)
      softTone(196, 1.6)
    }
  }
  // the greeting, not a countdown that is called off
  if (useWorld.getState().countdown === 0) {
    if (t - greetedAt > GREETED_S) greetedAt = t
    nextAt = Math.max(t + 1, overAt)
  }
  if (picked) {
    if (rabbit.phase !== 'steady') return
    // a room that cannot be opened
    if (!picked.moved && t - picked.at > ARRIVE_S) {
      picked = null
      return
    }
    if (!picked.moved) {
      picked.moved = showSpot(spotOf(picked.sight))
      return
    }
    const { sight } = picked
    picked = null
    // they went somewhere else on the way, or the room would not open
    if (!isHere(sight)) return
    start(sight, t)
    if (sight.scene) casting = { sight, at: t, follow: sight.scene.kind !== 'gather', on: layer() }
    else if (sight.hint) whisper(sight)
    overAt = t + sight.secs
    nextAt = overAt + GAP[0]
    return
  }
  if (casting) {
    const { sight, at, follow, on } = casting
    if (on !== layer()) {
      // the visitor has left: do not fetch them back
      casting = null
      dropScene()
    } else if (cue.lead) {
      casting = null
      if (follow) followPerson(cue.lead, sight.place?.zoom)
      whisper(sight)
    } else if (t - at > CAST_S) casting = null
    return
  }
  if (nextAt < 0) nextAt = t + FIRST
  if (t < nextAt) return
  const { surprises } = useSettings.getState()
  const w = useWorld.getState()
  // not over another message, behind an open panel (its whisper would go unseen) or a loading card, or in a photo
  if (!surprises || held || w.eventWhisper || w.countdown !== null || w.photo || rabbit.phase !== 'steady') {
    nextAt = t + 4
    return
  }
  nextAt = t + GAP[0] + Math.random() * (GAP[1] - GAP[0])
  // indoors only what happens in that very room; outside mostly what can be seen without leaving
  const own = t - greetedAt < GREETED_S ? randomSight(false, (o) => !!o.newYear && isHere(o)) : undefined
  if (own?.carol && own.carol !== MIDNIGHT_SONG && t < greetedAt + MIDNIGHT_SONG_S) {
    nextAt = greetedAt + MIDNIGHT_SONG_S
    return
  }
  greetedAt = -Infinity
  const s = own ?? randomSight(false, rabbit.id || Math.random() < HERE_FIRST ? isHere : undefined)
  if (!s || (s.scene && closing(t))) return
  if (!isHere(s)) {
    // somewhere else: the whisper is an invitation, and it begins when they get there
    whisper(s)
    return
  }
  // not before this one is over (slower with calm motion)
  overAt = t + s.secs / (motion.reduced ? 0.6 : 1)
  nextAt = Math.max(nextAt, overAt + 8)
  start(s, t)
  if (s.scene) casting = { sight: s, at: t, follow: false, on: layer() }
  else whisper(s)
}
