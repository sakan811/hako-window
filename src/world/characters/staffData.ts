import { P } from '../core/palette'
import { LAYOUT } from '../core/layout'
import type { HeldItem, Need, Person, Wear } from '../sim/types'
import type { Outfit } from './Character'
import type { NpcDef } from './npcData'

/**
 * Shopkeepers for every booth, stall, cart and shopfront that sells something. Generated from `LAYOUT` so a stall can't be
 * added without somebody behind the counter: `STAFF` is appended to the hand-written NPCs in npcData.ts, and `STAFF_PEOPLE`
 * (role vendor, what they hand over) is merged into `PEOPLE` in sim/people.ts.
 *
 * Staff stand INSIDE the booth, in the stall-local frame (front/counter at +z): the chalets and yatai have a ring of small
 * colliders round counter, back wall and posts (`boothRing` in props/parts.tsx) so the keeper's spot (0, 0.05) is clear and
 * customers queue in front, `serveDist` m from them. Walk-in shops (izakaya row) keep the master on the floor behind the
 * counter line. Carts and small stalls have no room behind them, so the keeper stands at the side of the cart.
 * The keepers who already existed (Takumi, Kenji, Haruko, Hugo, Mireille, Greta) are hand-written in npcData.ts and
 * `TAKEN_*` below lists the stalls they stand in, so no stall gets two.
 */

type Sell = { item: HeldItem; need: Need; what: string; grownUps?: true }
type Staff = { id: string; name: string; x: number; z: number; rotY: number; serveDist?: number; lines: readonly string[]; outfit: Outfit; sells: Sell; prop?: HeldItem }

/** Stall indices in LAYOUT.marketStalls / LAYOUT.yatai whose keeper is hand-written in npcData.ts. */
const TAKEN_CHALETS = new Set([7, 9]) // Hugo (mulled wine), Mireille (scarves)
const TAKEN_YATAI = new Set([0, 2, 6]) // Takumi (takoyaki), Kenji (yakitori), Haruko (oden)

/** Stall-local (lx, lz) to world. */
function at(x: number, z: number, rotY: number, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return { x: +(x + lx * c + lz * s).toFixed(2), z: +(z - lx * s + lz * c).toFixed(2) }
}

const o = (coat: string, hat: string, scarf: string, skin: string, hair: string, hatStyle: Outfit['hatStyle'], wear: readonly Wear[], build: Outfit['build'] = 'adult'): Outfit => ({ coat, hat, scarf, skin, hair, hatStyle, build, wear })

// ---------------- Winter Wonderland chalets (west): toys / scarves / sweets / wine, by variant % 4 ----------------
const CHALET_KEEPERS: Record<'toys' | 'scarves' | 'sweets' | 'wine', { sells: Sell; lines: readonly (readonly string[])[] }> = {
  toys: {
    sells: { item: 'bag', need: 'fun', what: 'a wooden toy' },
    lines: [
      ['Every soldier is painted by hand, and every one of them marches in a different direction.', 'The little clockwork bear winds up twice as fast in the cold. Do not ask me why.'],
      ['I carve the spinning tops in the back room.', 'The shavings make the whole chalet smell of pine.', 'Spinning tops sell out first. Marbles come second, and then it is mostly the bear.'],
      ['The tin trains are for looking at.', 'The wooden ones are for dropping. I know which is which.', 'Quiet this hour, so I am polishing the rocking horse again.'],
    ],
  },
  scarves: {
    sells: { item: 'bag', need: 'warmth', what: 'a knitted scarf' },
    lines: [
      ['Wool from the dales, knitted on the bus. Do not count the dropped stitches.', 'The red ones go first. People think they will match the lamps.'],
      ['Two rows of garter, one of rib. That is the whole pattern and I never tire of it.', 'My needles click louder than the carol singers when the aisle goes quiet.'],
    ],
  },
  sweets: {
    sells: { item: 'bun', need: 'food', what: 'a sugared almond cone' },
    lines: [
      ['Candied almonds and fudge. The sugar pan is the warmest spot in the whole aisle.', 'I stir the almonds for exactly ten minutes.', 'Nine and they are pale, eleven and they are brown.'],
      ['Peppermint sticks hung up like candles.', 'Somebody always takes one before I have even counted them.', 'The fudge slab cools by the window. A little queue forms every time I cut it.'],
    ],
  },
  wine: {
    sells: { item: 'cup', need: 'warmth', what: 'mulled wine', grownUps: true },
    lines: [
      ['Cloves, orange peel and a stick of cinnamon. The pot has not gone off the boil since four.', 'Mulled wine for the grown-ups, spiced apple for everyone else. The kettle sorts them out.'],
      ['The stove runs hot, and I have never once been cold in this chalet.', 'The steam fogs the sign every few minutes, so I keep a cloth in my apron.'],
    ],
  },
}
const CHALET_NAMES = ['Alfie', 'Clementine', 'Lottie', 'Oswin', 'Rosalind', 'Tamsin', 'Barnaby', 'Imogen', 'Florrie', 'Cedric', 'Marnie', 'Hector']
const CHALET_OUTFITS: Outfit[] = [
  o(P.coatRed, P.cream, P.gold, P.skin, P.woodDark, 'bobble', ['apron']),
  o(P.coatGreen, P.snow, P.scarf, P.skinTan, P.iron, 'beanie', ['apron', 'glasses']),
  o(P.coatBlue, P.clayLight, P.cream, P.skin, P.snow, 'none', ['apron', 'flat-cap'], 'elder'),
  o(P.coatMustard, P.cream, P.clay, P.skinTan, P.woodDark, 'beanie', ['apron', 'bun-hair']),
]

const chaletKeepers: Staff[] = LAYOUT.marketStalls.flatMap((s, i) => {
  if (TAKEN_CHALETS.has(i)) return []
  const kind = (['toys', 'scarves', 'sweets', 'wine'] as const)[i % 4] ?? 'toys'
  const spec = CHALET_KEEPERS[kind]
  const p = at(s.x, s.z, s.rotY, 0, 0.05)
  return [{
    id: `chalet-keeper-${i}`,
    name: CHALET_NAMES[i % CHALET_NAMES.length] ?? 'Alfie',
    ...p,
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines[Math.floor(i / 4) % spec.lines.length] ?? spec.lines[0] ?? [],
    outfit: CHALET_OUTFITS[i % CHALET_OUTFITS.length] ?? CHALET_OUTFITS[0]!,
    sells: spec.sells,
    prop: kind === 'wine' ? 'ladle' : undefined,
  }]
})

// ---------------- Nakamise yatai (east) ----------------
const YATAI_KEEPERS: Record<string, { sells: Sell; prop?: HeldItem; lines: readonly string[] }> = {
  takoyaki: { sells: { item: 'skewer', need: 'food', what: 'takoyaki' }, prop: 'skewer', lines: ['Eight to a tray, and the octopus is the whole point.', 'Do not let the batter tell you otherwise.', 'Flip them with a pick, not a spoon. Fast hands keep them round.'] },
  yakitori: { sells: { item: 'skewer', need: 'food', what: 'yakitori' }, prop: 'skewer', lines: ['Charcoal first, tare second, patience third.', 'Chicken, leek, then the little meatball. That is the order, always.'] },
  taiyaki: { sells: { item: 'bun', need: 'food', what: 'a taiyaki' }, lines: ['Red bean to the tail, custard in the middle. The fish mould is older than I am.', 'Crisp on the outside and so hot the steam fogs my glasses when the lid lifts.'] },
  oden: { sells: { item: 'cup', need: 'food', what: 'a bowl of oden' }, prop: 'ladle', lines: ['Daikon needs a full day in the broth, and the egg only an hour.', 'Good broth is mostly waiting.', 'Konnyaku, fish cake, daikon, egg. Folk point at what they want and I fill the bowl.'] },
  mochi: { sells: { item: 'bun', need: 'food', what: 'a grilled mochi' }, lines: ['Mochi puffs up on the grill, and then it is my job to catch it before it sags.', 'Soy and nori, or sweet bean paste. People pick whichever warms their fingers best.'] },
  fukubukuro: { sells: { item: 'bag', need: 'fun', what: 'a lucky bag' }, lines: ['Nobody knows what is in the bag, including me. That is the fun of a lucky bag.', 'Every New Year the bags sell out by midnight. I tie the ribbons until my fingers tingle.'] },
}
const YATAI_NAMES = ['Haruto', 'Emi', 'Goro', 'Natsuki', 'Rin', 'Taro', 'Yuna', 'Kaito', 'Shiori', 'Ryo']
const YATAI_OUTFITS: Outfit[] = [
  o(P.indigo, P.cream, P.scarf, P.skin, P.iron, 'none', ['hachimaki', 'apron']),
  o(P.coatGreen, P.beige, P.cream, P.skinTan, P.woodDark, 'none', ['happi', 'apron']),
  o(P.clay, P.cream, P.snow, P.skin, P.iron, 'beanie', ['apron']),
  o(P.woodDark, P.clayLight, P.gold, P.skin, P.snow, 'none', ['hachimaki', 'happi'], 'elder'),
]

const yataiKeepers: Staff[] = LAYOUT.yatai.flatMap((s, i) => {
  if (TAKEN_YATAI.has(i)) return []
  const spec = YATAI_KEEPERS[s.kind]
  if (!spec) return []
  const p = at(s.x, s.z, s.rotY, 0, 0.05)
  return [{
    id: `yatai-keeper-${i}`,
    name: YATAI_NAMES[i % YATAI_NAMES.length] ?? 'Haruto',
    ...p,
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines,
    outfit: YATAI_OUTFITS[i % YATAI_OUTFITS.length] ?? YATAI_OUTFITS[0]!,
    sells: spec.sells,
    prop: spec.prop,
  }]
})

// ---------------- izakaya alley row shops (the flagship has Masaru) ----------------
const IZAKAYA_NAMES = ['Fumio', 'Kazue', 'Hiroshi', 'Chieko', 'Isamu', 'Noriko', 'Tetsu', 'Sumire']
const IZAKAYA_LINES: readonly (readonly string[])[] = [
  ['Four seats and a stool, and the whole alley can smell the grill.', 'Skewers, pickles and a flask of warm sake. What more does Christmas need?'],
  ['I wipe this counter forty times a night, and the wood still looks better for it.', 'Regulars sit on the left. The right-hand stool is for whoever needs cheering up.'],
  ['The barrel by the door is my grandfather\'s. The sake in it is mine.', 'The noren drops behind the last guest, or all the warmth goes out to the lanterns.'],
  ['Nothing is on the menu board, because I make whatever the evening asks for.', 'The grill spits sparks when it rains, and everyone leans in closer. Nobody minds.'],
]
const IZAKAYA_OUTFITS: Outfit[] = [
  o(P.woodDark, P.cream, P.scarf, P.skinTan, P.snow, 'none', ['hachimaki', 'apron'], 'elder'),
  o(P.indigo, P.beige, P.cream, P.skin, P.iron, 'none', ['apron', 'happi']),
  o(P.clay, P.cream, P.gold, P.skin, P.woodDark, 'none', ['apron', 'bun-hair']),
  o(P.coatBlue, P.cream, P.clay, P.skinTan, P.iron, 'none', ['hachimaki', 'apron']),
]
const izakayaKeepers: Staff[] = LAYOUT.izakayas.map((s, i) => ({
  id: `izakaya-keeper-${i}`,
  name: IZAKAYA_NAMES[i % IZAKAYA_NAMES.length] ?? 'Fumio',
  // on the doorstep in front of the noren (the shop is a closed box), close enough to the barrel table that nobody can wedge in between
  ...at(s.x, s.z, s.rotY, 0.55, 2.6),
  rotY: s.rotY,
  lines: IZAKAYA_LINES[i % IZAKAYA_LINES.length] ?? [],
  outfit: IZAKAYA_OUTFITS[i % IZAKAYA_OUTFITS.length] ?? IZAKAYA_OUTFITS[0]!,
  sells: { item: 'cup', need: 'warmth', what: 'a cup of warm sake', grownUps: true },
  prop: 'ladle',
}))

// ---------------- carts and small stalls: the keeper stands beside the cart (spots found from the live colliders) ----------------
const cartKeepers: Staff[] = [
  { id: 'imagawayaki-keeper', name: 'Mamoru', x: 19.7, z: 32.0, rotY: LAYOUT.imagawayakiCart.rotY, serveDist: 1.9, sells: { item: 'bun', need: 'food', what: 'an imagawayaki' }, lines: ['Round and fat, with the bean paste right to the edge.', 'That is how an imagawayaki ought to be.', 'The griddle rings are older than the cart. I just keep them oiled.'], outfit: o(P.coatGreen, P.cream, P.scarf, P.skinTan, P.iron, 'none', ['hachimaki', 'apron']) },
  { id: 'crate-keeper', name: 'Ayame', x: 16.4, z: 32.0, rotY: 0, sells: { item: 'bag', need: 'food', what: 'a bag of mikan' }, lines: ['Mikan from the south island, stacked in brick-red crates.', 'Peel one and the whole plaza smells of summer.', 'Greens on the left, oranges on the right. Do not mix them, my mother taught me.'], outfit: o(P.coatMustard, P.cream, P.clay, P.skin, P.woodDark, 'beanie', ['apron']) },
  { id: 'brazier-keeper', name: 'Rufus', x: -15.9, z: 28.0, rotY: 0, sells: { item: 'bag', need: 'warmth', what: 'a bag of roasted sweet potato' }, lines: ['The brazier runs on oak and good manners. There is always room beside it.', 'Sweet potatoes in the embers for forty minutes. They come out black and perfect.'], outfit: o(P.coatBlue, P.clayLight, P.cream, P.skin, P.snow, 'none', ['flat-cap', 'moustache'], 'elder') },
  { id: 'advent-keeper', name: 'Marigold', x: -23.1, z: 27.1, rotY: 0, sells: { item: 'gift', need: 'fun', what: 'an advent calendar' }, lines: ['Twenty-four little doors and a promise behind each. I wrap the paper myself.', 'Gift ribbon by the yard. I have never once run out, and I never will say how.'], outfit: o(P.coatRed, P.snow, P.gold, P.skin, P.woodDark, 'bobble', ['apron', 'long-hair']) },
  { id: 'kumade-keeper', name: 'Gen', x: 33.0, z: 1.8, rotY: 0, serveDist: 2.2, sells: { item: 'bag', need: 'fun', what: 'a lucky bamboo rake' }, lines: ['A kumade rakes in good fortune. Bigger rake, bigger luck, or so the shrine says.', 'Every year they come back for a larger one. Business is good that way.'], outfit: o(P.clay, P.cream, P.snow, P.skinTan, P.iron, 'none', ['happi', 'hachimaki']) },
  { id: 'omikuji-keeper', name: 'Nanami', x: 9.2, z: 14.7, rotY: 0, sells: { item: 'omikuji', need: 'fun', what: 'an omikuji fortune' }, lines: ['Shake the box, pull the stick, read the number. Good luck is only a drawer away.', 'Bad fortunes get tied to the rack, and then they stay with the wind.', 'Nobody carries a bad day home.'], outfit: o(P.snow, P.clay, P.clay, P.skin, P.iron, 'none', ['long-hair']) },
  { id: 'mochitsuki-keeper', name: 'Shun', x: 32.2, z: 7.9, rotY: 0, serveDist: 1.6, sells: { item: 'bun', need: 'food', what: 'a fresh mochi' }, lines: ['Hai, hai! The mallet only works if somebody turns the rice at exactly the right moment.', 'Hot mochi with soy and a little sugar. It has never once lasted long enough to cool.'], outfit: o(P.indigo, P.cream, P.snow, P.skinTan, P.iron, 'none', ['hachimaki', 'happi'], 'stout') },
  { id: 'cake-keeper', name: 'Momoka', x: LAYOUT.cakeStall.x, z: LAYOUT.cakeStall.z - 1.3, rotY: 0, serveDist: 2.6, sells: { item: 'bag', need: 'food', what: 'a Christmas cake' }, lines: ['Merii Kurisumasu! Sponge, cream and one strawberry each. No arguing over the strawberry.', 'In Japan, Christmas is a cake with a strawberry on top. I will hear no other theory.', 'The hat came with the job. I may keep the hat.'], outfit: o(P.red, P.red, P.snow, P.skin, P.iron, 'santa', ['apron', 'long-hair']) },
  // glass market hall craft booths (props/MarketHall.tsx BOOTHS): no room behind them, so the keeper stands in the gap beside each counter
  { id: 'hall-potter', name: 'Wynn', x: -3.0, z: 38.1, rotY: Math.PI, sells: { item: 'bag', need: 'fun', what: 'a hand-thrown mug' }, lines: ['Every mug has a thumbprint in the base. That is how you know it was made by a person.', 'The kiln is three streets away and the glaze still smells of smoke.'], outfit: o(P.clay, P.cream, P.snow, P.skin, P.woodDark, 'beanie', ['apron', 'glasses']) },
  { id: 'hall-weaver', name: 'Odile', x: -1.2, z: 37.4, rotY: Math.PI, sells: { item: 'mitten', need: 'warmth', what: 'a woven mitten' }, lines: ['Wool dyed in madder and indigo, and a loom that creaks in tune with the carols.', 'Mittens come in pairs, but I always make a spare. Somebody always loses one.'], outfit: o(P.coatBlue, P.tangerine, P.cream, P.skinTan, P.iron, 'none', ['apron', 'long-hair']) },
  { id: 'hall-wreath', name: 'Bryn', x: 2.95, z: 38.1, rotY: Math.PI, sells: { item: 'gift', need: 'fun', what: 'a pine wreath' }, lines: ['Pine, holly and a few red berries. The door is not dressed until it has a wreath.', 'I bend the willow rings by hand. The pine does the rest of the work.'], outfit: o(P.coatGreen, P.cream, P.gold, P.skin, P.snow, 'bobble', ['apron', 'beard'], 'stout') },
  { id: 'hall-keepsake', name: 'Linnea', x: 5.45, z: 35.95, rotY: -Math.PI / 2, serveDist: 1.3, sells: { item: 'gift', need: 'fun', what: 'a keepsake charm' }, lines: ['Tiny charms in tin and glass. People buy one to remember a night like this.', 'Each charm comes in a paper twist, and I tie the string myself.'], outfit: o(P.plum, P.cream, P.pink, P.skin, P.woodDark, 'none', ['apron', 'bun-hair']) },
]

// ---------------- Strasbourg (north-west): the ring of chalets round the giant tree, and the tarte flambee cart ----------------
const SB_KEEPERS: Record<(typeof LAYOUT.strasbourg.stalls)[number]['kind'], { sells: Sell; prop?: HeldItem; lines: readonly (readonly string[])[] }> = {
  bredele: {
    sells: { item: 'bag', need: 'food', what: 'a bag of bredele' },
    lines: [
      ['Bredele, little Christmas biscuits.', 'Every grandmother in Alsace bakes forty kinds and swears hers is best.', 'Butter, anise and a cutter shaped like a star. The tin never stays full for long.'],
      ['Cinnamon stars, almond moons and the jam sandwiches. The smell fills the whole square.', 'We bake them in December and hide the tin. It does not work, but we keep trying.'],
    ],
  },
  vinchaud: {
    sells: { item: 'cup', need: 'warmth', what: 'a mug of vin chaud', grownUps: true },
    prop: 'ladle',
    lines: [
      ['Riesling, orange peel and a little star anise.', 'The copper pot has not been cold since four.', 'Vin chaud for the grown-ups, hot apple juice for everyone else.', 'The ladle knows which is which.'],
      ['Real Alsace wine, never the cheap kind. The mug is yours to keep, and so is the warmth.'],
    ],
  },
  bretzel: {
    sells: { item: 'bun', need: 'food', what: 'a warm bretzel' },
    lines: [
      ['Soft bretzels, salted on top and still warm.', 'A bretzel is only done when it is a little crooked.', 'Nine on the rack, and the tenth is for the baker. That is the rule.'],
      ['In Alsace the bretzel hangs on a string, like a medal. Wear it a minute before you eat it.'],
    ],
  },
  pain: {
    sells: { item: 'bun', need: 'food', what: 'pain d\'epices' },
    lines: [
      ['Pain d\'epices, honey and rye and a whisper of cloves.', 'It gets better the longer it waits, like a good argument.', 'Cut it thin and spread the butter thick. The heart-shaped ones are for sweethearts.'],
      ['The recipe came with my grandmother from Gertwiller and stayed in the family.', 'So did the mould.'],
    ],
  },
  baubles: {
    sells: { item: 'gift', need: 'fun', what: 'a glass bauble' },
    lines: [
      ['Glass baubles, blown by hand in the Vosges.', 'Held up to the lamps, the whole square is inside one.', 'Every year the little silver ones sell first. Nobody can say why.'],
      ['Gold for luck, red for company, blue for the long nights.', 'Pick whichever the tree is missing.'],
    ],
  },
  toys: {
    sells: { item: 'bag', need: 'fun', what: 'a wooden stork toy' },
    lines: [
      ['Wooden storks on little wheels. The storks come back in spring, so I carve a few early.', 'Every toy has a stork somewhere on it. That is the one rule of the chalet.'],
      ['The clockwork stork walks in circles and clacks its beak. Children laugh. Storks do not.'],
    ],
  },
  scarves: {
    sells: { item: 'bag', need: 'warmth', what: 'a kelsch scarf' },
    lines: [
      ['Red-and-white kelsch checks, the real Alsace pattern.', 'The wool is thick enough to stop a draught.', 'My mother wove the first one on the loom by the window. I only sell them, honestly.'],
      ['Wrap it twice and tuck the ends. Even the cold on the Place Kleber gives up after that.'],
    ],
  },
  sweets: {
    sells: { item: 'bun', need: 'food', what: 'a nougat square' },
    lines: [
      ['Nougat, gingerbread hearts and sugared almonds. Sweets for the cold evenings.', 'The nougat is cut to order, and the first slice is always a taste for the neighbours.'],
      ['Berawecka, the fruit bread, is the secret.', 'Dried pears and walnuts, wrapped like a present.'],
    ],
  },
  wine: {
    sells: { item: 'cup', need: 'warmth', what: 'a glass of Gewurztraminer', grownUps: true },
    prop: 'ladle',
    lines: [
      ['Gewurztraminer, Pinot Gris, a bottle of Riesling from a village you cannot pronounce.', 'Taste first, decide later.', 'The vines sleep under the snow, and the wine remembers the summer.'],
      ['A little wine with the evening, and a little evening with the wine.'],
    ],
  },
}
const SB_NAMES = ['Gaby', 'Fritz', 'Odile', 'Mathis', 'Ursula', 'Lucien', 'Bernadette', 'Anselme', 'Marthe', 'Hansi', 'Rosine', 'Jeannot']
const SB_OUTFITS: Outfit[] = [
  o(P.coatRed, P.cream, P.snow, P.skin, P.woodDark, 'bobble', ['apron']),
  o(P.coatGreen, P.snow, P.clay, P.skinTan, P.iron, 'beanie', ['apron', 'moustache']),
  o(P.plum, P.cream, P.gold, P.skin, P.snow, 'none', ['apron', 'bun-hair'], 'elder'),
  o(P.coatBlue, P.clayLight, P.cream, P.skin, P.woodDark, 'beanie', ['apron', 'glasses']),
  o(P.coatMustard, P.cream, P.clay, P.skinTan, P.woodDark, 'none', ['apron', 'long-hair']),
]
const sbKeepers: Staff[] = LAYOUT.strasbourg.stalls.map((s, i) => {
  const spec = SB_KEEPERS[s.kind]
  return {
    id: `sb-keeper-${i}`,
    name: SB_NAMES[i % SB_NAMES.length] ?? 'Gaby',
    ...at(s.x, s.z, s.rotY, 0, 0.05),
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines[Math.floor(i / 6) % spec.lines.length] ?? spec.lines[0] ?? [],
    outfit: SB_OUTFITS[i % SB_OUTFITS.length] ?? SB_OUTFITS[0]!,
    sells: spec.sells,
    prop: spec.prop,
  }
})
const sbCart = LAYOUT.strasbourg.ovenCart
const sbCartKeeper: Staff = {
  id: 'sb-flammekueche',
  name: 'Baker Thierry',
  // beside the cart, 0.8 m clear of its two counter circles
  ...at(sbCart.x, sbCart.z, sbCart.rotY, 2.1, 0.3),
  rotY: sbCart.rotY,
  serveDist: 1.9,
  sells: { item: 'bun', need: 'food', what: 'a tarte flambee' },
  lines: ['Cream, onions and lardons on a dough as thin as paper.', 'Two minutes in the oven and not one more.', 'A flammekueche is eaten with the fingers, folded once. The fork is for tourists.'],
  outfit: o(P.snow, P.cream, P.clay, P.skin, P.woodDark, 'none', ['apron', 'moustache'], 'stout'),
}

// ---------------- Nuremberg (north-east): the striped Christkindlesmarkt stalls and the Rostbratwurst grill ----------------
const NB_KEEPERS: Record<(typeof LAYOUT.nuremberg.stalls)[number]['kind'], { sells: Sell; prop?: HeldItem; lines: readonly (readonly string[])[] }> = {
  lebkuchen: {
    sells: { item: 'bag', need: 'food', what: 'a bag of Nuernberger Lebkuchen' },
    lines: [
      ['Elisen-Lebkuchen, the proper kind: nuts, honey and almost no flour. The law says so.', 'The wafer underneath is the secret. It keeps the whole thing from falling apart.'],
      ['Gingerbread hearts with a sugar message. Write your own, or let me choose a kind one.', 'Baked in the old town since before my grandmother. The tin is the only thing that changes.'],
    ],
  },
  wurst: {
    sells: { item: 'bun', need: 'food', what: 'three Rostbratwuerste in a bun' },
    lines: [
      ['Three in a roll, never two and never four. Nuremberg sausages are small, so we count.', 'Beechwood fire, marjoram in the mince, and a dab of mustard. Nothing else belongs here.'],
      ['A sausage as long as a finger, and a hundred years of arguments about the recipe.', 'The grill must be hot enough to hiss. If it is quiet, it is not ready.'],
    ],
  },
  zwetschgen: {
    sells: { item: 'gift', need: 'fun', what: 'a Zwetschgenmaennle' },
    lines: [
      ['Prune men, dried plums on a wire with a walnut head and a little top hat. Not for eating.', 'They have stood in Nuremberg windows every Advent for two hundred years.', 'Hat on straight, please.'],
      ['Each one has a different face.', 'I paint the eyes myself, and they always look a bit surprised.', 'A prune man keeps watch on the shelf and brings luck to the kitchen.', 'That is the whole job.'],
    ],
  },
  feuerzangen: {
    sells: { item: 'cup', need: 'warmth', what: 'a mug of Feuerzangenbowle', grownUps: true },
    prop: 'ladle',
    lines: [
      ['A sugar loaf over red wine and rum, set alight.', 'Drip, drip, and the whole stall smells of Christmas.', 'Mind the flame, it only looks gentle. Hot apple punch for the little ones, and no fire.'],
      ['The sugar burns slowly, so we wait. Waiting is part of the recipe, like the orange peel.'],
    ],
  },
  toys: {
    sells: { item: 'bag', need: 'fun', what: 'a wooden nutcracker' },
    lines: [
      ['Nutcrackers, tin trains and little wooden angels.', 'Nuremberg has made toys for six hundred years.', 'The nutcracker bites the hard ones. For the soft ones you can use your own teeth.'],
      ['Every toy is stamped on the bottom, so the buyer knows which workshop it left.', 'I check each one.'],
    ],
  },
  glass: {
    sells: { item: 'gift', need: 'fun', what: 'a glass bauble' },
    lines: [
      ['Glass baubles, blown thin enough to ring if you flick them.', 'Gold for luck, red for company.', 'The candle stubs are for the windowsill. Light one, and the bauble glows from inside.'],
      ['Held up to the lamps, the whole Hauptmarkt is in there, tiny and upside down.'],
    ],
  },
}
const NB_NAMES = ['Hannes', 'Kunigunde', 'Sepp', 'Walburga', 'Lorenz', 'Brunhilde', 'Konrad', 'Afra', 'Veit', 'Gerlinde', 'Ulrich', 'Sabine', 'Matthias', 'Rosl', 'Bastian', 'Traudl', 'Florian', 'Emma']
const NB_OUTFITS: Outfit[] = [
  o(P.coatGreen, P.cream, P.red, P.skin, P.woodDark, 'beanie', ['apron', 'moustache']),
  o(P.plum, P.cream, P.gold, P.skin, P.snow, 'none', ['apron', 'bun-hair'], 'elder'),
  o(P.coatBlue, P.clayLight, P.snow, P.skinTan, P.woodDark, 'beanie', ['apron', 'glasses']),
  o(P.coatMustard, P.cream, P.clay, P.skin, P.iron, 'bobble', ['apron', 'long-hair']),
  o(P.snow, P.cream, P.red, P.skin, P.woodDark, 'none', ['apron', 'beard'], 'stout'),
]
const nbKeepers: Staff[] = LAYOUT.nuremberg.stalls.map((s, i) => {
  const spec = NB_KEEPERS[s.kind]
  return {
    id: `nb-keeper-${i}`,
    name: NB_NAMES[i % NB_NAMES.length] ?? 'Hannes',
    ...at(s.x, s.z, s.rotY, 0, 0.05),
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines[Math.floor(i / 6) % spec.lines.length] ?? spec.lines[0] ?? [],
    outfit: NB_OUTFITS[i % NB_OUTFITS.length] ?? NB_OUTFITS[0]!,
    sells: spec.sells,
    prop: spec.prop,
  }
})
const nbGrill = LAYOUT.nuremberg.grill
const nbGrillKeeper: Staff = {
  id: 'nb-grill',
  name: 'Grillmeister Egon',
  // beside the cart, 0.8 m clear of its two counter circles
  ...at(nbGrill.x, nbGrill.z, nbGrill.rotY, 2.1, 0.3),
  rotY: nbGrill.rotY,
  serveDist: 1.9,
  sells: { item: 'bun', need: 'food', what: 'Rostbratwuerste im Broetchen' },
  lines: ['Thirty years at this grill and I still count the sausages twice.', 'Eight in a row, never nine.', 'The embers do the work, I only turn. Beech wood, a little patience and a steady wrist.'],
  outfit: o(P.coatRed, P.cream, P.snow, P.skin, P.woodDark, 'beanie', ['apron', 'moustache'], 'stout'),
}

// ---------------- Prague (south-west): the wooden stalls of the Old Town Square ----------------
const PG_KEEPERS: Record<(typeof LAYOUT.prague.stalls)[number]['kind'], { sells: Sell; prop?: HeldItem; lines: readonly (readonly string[])[] }> = {
  trdelnik: {
    sells: { item: 'bun', need: 'food', what: 'a warm trdelnik' },
    lines: [
      ['Dough wound round the spit, rolled in sugar and walnuts.', 'Turned over the embers until it sings. Trdelnik.', 'Turn it slowly, always the same way. A hurried trdelnik is a sad one.'],
      ['Ask for it plain, with cinnamon or with cream inside. The tourists ask for all three.', 'The chimney is the part you hold. Careful, it keeps the heat longer than the stall does.'],
    ],
  },
  klobasa: {
    sells: { item: 'bun', need: 'food', what: 'a klobasa in a roll' },
    lines: [
      ['Klobasa off the grill, mustard on the side and a roll to hold it.', 'Czech fast food, six hundred years old.', 'Fat, smoke and a pinch of garlic. Do not ask for it without the mustard.'],
      ['The sausage has to snap when you bite. If it does not snap, it was not mine.', 'Cold hands, hot grill, a queue that never quite ends. It is a good evening.'],
    ],
  },
  medovina: {
    sells: { item: 'cup', need: 'warmth', what: 'a mug of hot medovina', grownUps: true },
    prop: 'ladle',
    lines: [
      ['Mead from the barrel, warmed with a little cinnamon.', 'Honey, water and patience, nothing else.', 'Little ones get the hot apple, with a clove star on top. No mead for you, small person.'],
      ['The jars on the shelf are the same honey, in case you want to take the evening home.', 'Mead was drunk here long before beer, my grandmother liked to remind us.', 'She was right about most things.'],
    ],
  },
  toys: {
    sells: { item: 'bag', need: 'fun', what: 'a wooden toy' },
    lines: [
      ['Czech wooden toys, carved in the mountains.', 'A horse that rocks, a marionette that bows, a top that hums.', 'Pull the strings gently. He is a king and he has to keep his dignity.'],
      ['Spejbl and Hurvinek on the left, the little mole on the right.', 'Every child asks for the mole.', 'No batteries, no screens, just a string and a grandfather who knows how to whistle.'],
    ],
  },
  glass: {
    sells: { item: 'gift', need: 'fun', what: 'a Bohemian glass ornament' },
    lines: [
      ['Bohemian glass, blown in the north and carried down in straw.', 'Held to the lamps, it glows by itself.', 'Cobalt, ruby and a green like a pine at night. The gold is real, painted on by hand.'],
      ['Icicles and little birds, each one stamped underneath.', 'Do not breathe on the shelf, they ring.', 'Glass is a patient material. It remembers every hand that has held it.'],
    ],
  },
}
const PG_NAMES = ['Vaclav', 'Jarmila', 'Pavel', 'Ludmila', 'Milan', 'Hana', 'Jiri', 'Eva', 'Tomas', 'Marketa', 'Karel', 'Dagmar', 'Ondrej', 'Bozena']
const PG_OUTFITS: Outfit[] = [
  o(P.coatBlue, P.cream, P.tangerine, P.skin, P.woodDark, 'beanie', ['apron', 'moustache']),
  o(P.plum, P.cream, P.gold, P.skin, P.snow, 'none', ['apron', 'bun-hair'], 'elder'),
  o(P.coatGreen, P.clayLight, P.snow, P.skinTan, P.iron, 'beanie', ['apron', 'glasses']),
  o(P.coatMustard, P.cream, P.clay, P.skin, P.woodDark, 'bobble', ['apron', 'long-hair']),
  o(P.coatRed, P.cream, P.snow, P.skin, P.woodDark, 'none', ['apron', 'beard'], 'stout'),
]
const pgKeepers: Staff[] = LAYOUT.prague.stalls.map((s, i) => {
  const spec = PG_KEEPERS[s.kind]
  return {
    id: `pg-keeper-${i}`,
    name: PG_NAMES[i % PG_NAMES.length] ?? 'Vaclav',
    ...at(s.x, s.z, s.rotY, 0, 0.05),
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines[Math.floor(i / 5) % spec.lines.length] ?? spec.lines[0] ?? [],
    outfit: PG_OUTFITS[i % PG_OUTFITS.length] ?? PG_OUTFITS[0]!,
    sells: spec.sells,
    prop: spec.prop,
  }
})

// ---------------- Vienna (south-east): the market huts of the Rathausplatz ----------------
const VN_KEEPERS: Record<(typeof LAYOUT.vienna.stalls)[number]['kind'], { sells: Sell; prop?: HeldItem; lines: readonly (readonly string[])[] }> = {
  punsch: {
    sells: { item: 'cup', need: 'warmth', what: 'a cup of Punsch', grownUps: true },
    prop: 'ladle',
    lines: [
      ['Orange punch, Gluehwein or the hot apple with a splash of cloves.', 'I will not tell you which one is my favourite.', 'Rum goes in last, and only for the grown-ups.', 'The little ones get the apple and a star-shaped biscuit.'],
      ['The cup comes with a deposit and a story. Bring the cup back, keep the story.', 'Punch in the Rathausplatz tastes better when the skaters wave.', 'They are waving now, so drink up.'],
    ],
  },
  kaesekrainer: {
    sells: { item: 'bun', need: 'food', what: 'a Kaesekrainer in a roll' },
    lines: [
      ['Pork sausage with little cubes of cheese inside.', 'It snaps, and then it sighs. Mustard or horseradish, you decide.', 'Never ask for ketchup in Vienna. I will pretend I did not hear it.'],
      ['The cheese melts into the sausage, the roll catches the rest.', 'A proper winter supper in one hand.', 'My grandmother said a sausage is only as good as the queue for it.', 'The queue is looking fine tonight.'],
    ],
  },
  maroni: {
    sells: { item: 'bag', need: 'warmth', what: 'a paper cone of Maroni' },
    lines: [
      ['Hot chestnuts, scored with a little cross so they do not burst.', 'The cone keeps your hands warm even after the nuts are gone.', 'Twelve in a cone, and one extra for the ones who say please.'],
      ['The drum turns all evening over the coals. If it smells like autumn, I am doing my job.', 'Peel them while they are hot and the skin comes away in one piece.', 'Wait, and it fights you.'],
    ],
  },
  lebkuchen: {
    sells: { item: 'gift', need: 'fun', what: 'an iced gingerbread heart' },
    lines: [
      ['Gingerbread hearts with sugar-icing mottos.', 'I write the sweet ones and the rude ones in the same hand.', 'The red ribbon is for the person you like. The green one is for the person you owe.'],
      ['Honey, rye flour and a spoon of spice nobody else is allowed to know.', 'The hearts keep until spring, if you can resist.', 'My nephew counted the hearts twice and ate three. We are even now.'],
    ],
  },
  glass: {
    sells: { item: 'gift', need: 'fun', what: 'a hand-blown glass bauble' },
    lines: [
      ['Austrian glass, blown by a family in the mountains and silvered inside.', 'Held near a lamp, the whole stall is inside the ball.', 'Stars, icicles and little owls. The owls are for good luck on the exam.'],
      ['Every bauble rings a little when you flick it.', 'Do not flick it too hard, I have counted them.', 'Cobalt is for the tree in the hall. Gold is for the tree you hope for.'],
    ],
  },
  krippe: {
    sells: { item: 'gift', need: 'fun', what: 'a carved Krippe figure' },
    lines: [
      ['Carved crib figures from the Alpine valleys: shepherds, a camel, a very serious ox.', 'One new figure every year makes a family out of a crib.', 'The stable is the cheapest part. The donkey is the dearest. Ask the donkey why.'],
      ['The star goes on last, always.', 'That is how my father did it, and he was never wrong about stars.', 'Buy one shepherd and the others follow. They hate to be left behind.'],
    ],
  },
}
const VN_NAMES = ['Gerti', 'Sepp', 'Traudl', 'Hannes', 'Mitzi', 'Rudi', 'Resl', 'Fritz', 'Lotte', 'Gustl', 'Vroni', 'Karli', 'Burgi', 'Poldi']
const VN_OUTFITS: Outfit[] = [
  o(P.coatRed, P.cream, P.snow, P.skin, P.woodDark, 'beanie', ['apron', 'moustache']),
  o(P.coatGreen, P.clayLight, P.cream, P.skin, P.snow, 'none', ['apron', 'bun-hair'], 'elder'),
  o(P.plum, P.cream, P.goldLight, P.skinTan, P.iron, 'beanie', ['apron', 'glasses']),
  o(P.coatMustard, P.cream, P.clay, P.skin, P.cocoa, 'bobble', ['apron', 'long-hair']),
  o(P.coatBlue, P.snow, P.tangerine, P.skin, P.woodDark, 'none', ['apron', 'beard'], 'stout'),
]
const vnKeepers: Staff[] = LAYOUT.vienna.stalls.map((s, i) => {
  const spec = VN_KEEPERS[s.kind]
  return {
    id: `vn-keeper-${i}`,
    name: VN_NAMES[i % VN_NAMES.length] ?? 'Gerti',
    ...at(s.x, s.z, s.rotY, 0, 0.05),
    rotY: s.rotY,
    serveDist: 1.55,
    lines: spec.lines[Math.floor(i / 6) % spec.lines.length] ?? spec.lines[0] ?? [],
    outfit: VN_OUTFITS[i % VN_OUTFITS.length] ?? VN_OUTFITS[0]!,
    sells: spec.sells,
    prop: spec.prop,
  }
})

const ALL: readonly Staff[] = [...chaletKeepers, ...yataiKeepers, ...izakayaKeepers, ...cartKeepers, ...sbKeepers, sbCartKeeper, ...nbKeepers, nbGrillKeeper, ...pgKeepers, ...vnKeepers]

/** One extra line for a keeper whose stall shares its patter with an earlier one, so neighbours do not talk in chorus. */
const FESTIVE_LINES: Readonly<Record<string, readonly string[]>> = {
  chalet: ['Merry Christmas! The last of the ribbon goes on the last of the parcels.', 'My sister has the same stall two doors down. We compare mince pies at midnight.', 'Holly on the beam, bells on the door, and my feet in two pairs of socks.'],
  yatai: ['Merii Kurisumasu! Lanterns above, tinsel below. I hung both myself.', 'Half the lane is dressed for New Year and half for Christmas. I sell to both halves.'],
  izakaya: ['Merii Kurisumasu. There is a tiny tree by the till. It has one bauble, and it is a good one.', 'Everyone queues for chicken tonight, so I put chicken on every skewer.', 'My daughter hung a stocking on the noren. Santa will have to duck.', 'Christmas cake goes surprisingly well with pickles. I am told I am alone in this.'],
  nb: ['Frohe Weihnachten! The roof of the stall has more snow than the Kaiserburg.', 'My grandchildren open the last little door of the calendar without me, and tell me all of it.', 'When the brass players start on the balcony, I stop counting change.', 'One candle in the window for whoever is still on the road.', 'The Christkind waved at this stall. At mine, not at the neighbours.'],
  pg: ['Vesele Vanoce! At home there are biscuits in every tin, and we are not to touch them.', 'We float walnut shells with little candles, to see whose boat stays by the shore.', 'Carp, potato salad, and then somebody rings the bell. That is Christmas.', 'My mother puts a fish scale under every plate, so the purse is never empty.', 'Snow on the roofs and carols by the tree. The clock can take its time tonight.'],
  vn: ['Frohe Weihnachten! Vanilla crescents first, and the tree after. Never the other way round.', 'The children listen for the little bell. I listen for the kettle.'],
}

const spoken = new Set<string>()
const festiveUsed = new Map<string, number>()
function linesOf(s: Staff): Staff['lines'] {
  const patter = s.lines.join('|')
  if (!spoken.has(patter)) {
    spoken.add(patter)
    return s.lines
  }
  const place = s.id.split('-')[0] ?? ''
  const pool = FESTIVE_LINES[place]
  if (!pool) return s.lines
  const n = festiveUsed.get(place) ?? 0
  festiveUsed.set(place, n + 1)
  return [pool[n % pool.length] ?? '', ...s.lines]
}

export const STAFF: readonly NpcDef[] = ALL.map((s) => ({
  id: s.id,
  name: s.name,
  lines: linesOf(s),
  outfit: s.outfit,
  route: { kind: 'idle', x: s.x, z: s.z, rotY: s.rotY },
  ...(s.serveDist ? { serveDist: s.serveDist } : {}),
}))

export const STAFF_PEOPLE: Readonly<Record<string, Person>> = Object.fromEntries(
  ALL.map((s) => [s.id, { role: 'vendor', ...(s.prop ? { prop: s.prop } : {}), sells: s.sells, friends: [], drain: { rest: 1.2, company: 1.2 } } satisfies Person] as const),
)
