import { P } from '../core/palette'
import { Box, Cyl } from './parts'
import { AnnexRoom } from './Annex'

// Annex rooms for the smaller buildings (see Annex.tsx). Each is in the building's local frame, beside its +x wall
// (the near side at the default view for buildings with rotY 0) unless noted. Scenery only: no colliders, no activities.

/** Warming hut: the woodshed — split logs, a chopping block with an axe, a kindling basket and folded blankets (hut 4.8 x 4.0, +x side). */
export function WarmingHutAnnex() {
  return (
    <AnnexRoom x0={2.55} x1={7.2} z0={-2} z1={2} floor={P.woodDark} wall={P.wood} trim={P.woodDark} open={['x0']}>
      {[0, 1, 2].map((row) =>
        Array.from({ length: 5 - row }, (_, i) => (
          <Cyl key={`${row}${i}`} r={0.17} h={1.5} pos={[4.0 + row * 0.18 + i * 0.36, 0.25 + row * 0.3, -1.5]} rot={[Math.PI / 2, 0, 0]} color={i % 2 ? P.wood : P.kraft} seg={8} />
        )),
      )}
      <Cyl r={0.34} h={0.5} pos={[5.6, 0.31, 0.5]} color={P.wood} seg={10} />
      <Box size={[0.06, 0.7, 0.06]} pos={[5.75, 0.8, 0.5]} color={P.woodDark} rot={[0, 0, 0.5]} />
      <Box size={[0.3, 0.14, 0.05]} pos={[5.58, 1.08, 0.5]} color={P.iron} />
      <Cyl r={0.3} h={0.35} pos={[6.4, 0.24, 1.3]} color={P.kraft} seg={10} />
      <Box size={[1.0, 0.5, 0.7]} pos={[6.6, 0.31, -1.4]} color={P.wood} />
      <Box size={[0.9, 0.12, 0.6]} pos={[6.6, 0.62, -1.4]} color={P.clay} />
      <Box size={[0.9, 0.12, 0.6]} pos={[6.6, 0.74, -1.4]} color={P.sageMist} />
      <Cyl r={0.15} h={0.22} pos={[4.4, 1.9, 0]} color={P.warmLight} lit={2} seg={8} />
      {/* a rag rug by the door, a sled and a snow shovel leaning on the wall, a water barrel and a wheelbarrow of kindling */}
      <Box size={[1.8, 0.02, 1.2]} pos={[3.7, 0.08, 0.9]} color={P.clay} receive />
      <Box size={[1.4, 0.02, 0.8]} pos={[3.7, 0.1, 0.9]} color={P.cream} />
      <Box size={[0.5, 0.05, 1.5]} pos={[6.9, 0.7, 0.2]} color={P.wood} rot={[0, 0, 0.9]} />
      {[-0.2, 0.2].map((dx) => (
        <Box key={dx} size={[0.04, 0.04, 1.6]} pos={[6.75 + dx * 0.5, 0.45, 0.2]} color={P.iron} rot={[0, 0, 0.9]} />
      ))}
      <Box size={[0.05, 1.5, 0.05]} pos={[7.0, 0.8, -0.6]} color={P.woodDark} rot={[0, 0, 0.18]} />
      <Box size={[0.4, 0.3, 0.04]} pos={[7.05, 0.1, -0.6]} color={P.iron} />
      <Cyl r={0.38} h={0.8} pos={[4.0, 0.46, -0.4]} color={P.woodDark} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[4.0, 0.88, -0.4]} color={P.iron} seg={12} />
      <Cyl r={0.4} h={0.05} pos={[4.0, 0.5, -0.4]} color={P.iron} seg={12} />
      <Box size={[0.8, 0.3, 0.55]} pos={[5.3, 0.3, 1.5]} color={P.wood} />
      <Cyl r={0.2} h={0.1} pos={[5.0, 0.12, 1.85]} rot={[0, 0, Math.PI / 2]} color={P.iron} seg={8} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.06} h={0.55} pos={[5.1 + i * 0.12, 0.55, 1.5]} rot={[Math.PI / 2, 0, i * 0.2]} color={P.kraft} seg={6} />
      ))}
      {/* a post of hooks hung with mittens, a scarf and a lantern */}
      <Box size={[0.08, 1.5, 0.08]} pos={[3.2, 0.8, -1.8]} color={P.woodDark} />
      <Box size={[0.5, 0.05, 0.05]} pos={[3.2, 1.4, -1.8]} color={P.woodDark} />
      <Box size={[0.12, 0.2, 0.05]} pos={[3.0, 1.25, -1.8]} color={P.tangerine} />
      <Box size={[0.12, 0.2, 0.05]} pos={[3.4, 1.25, -1.8]} color={P.sageMist} />
      <Box size={[0.08, 0.5, 0.04]} pos={[3.2, 1.1, -1.76]} color={P.clay} />
    </AnnexRoom>
  )
}

/** Tea pavilion: the mizuya preparation room — a kettle on a charcoal brazier, tea tins, a water jar and a stone basin (pavilion 5 x 5, -x side). */
export function TeaPavilionAnnex() {
  return (
    <AnnexRoom x0={-7.4} x1={-2.65} z0={-2.5} z1={2.5} floor={P.bamboo} wall={P.cream} trim={P.woodDark} open={['x1']}>
      <Box size={[4.4, 0.12, 4.9]} pos={[-5.0, 0.12, 0]} color={P.sageMist} receive />
      <Box size={[0.9, 0.35, 0.9]} pos={[-5.6, 0.3, -1.4]} color={P.iron} />
      <Box size={[0.6, 0.04, 0.6]} pos={[-5.6, 0.5, -1.4]} color={P.ember} lit={1.6} />
      <Cyl r={0.28} h={0.4} pos={[-5.6, 0.72, -1.4]} color={P.iron} seg={10} />
      <Box size={[0.4, 1.3, 2.2]} pos={[-7.1, 0.75, 0.3]} color={P.woodDark} />
      {[-0.6, 0, 0.6, 1.2].map((dz, i) => (
        <Cyl key={dz} r={0.14} h={0.26} pos={[-6.85, 1.5, 0.3 + dz - 0.6]} color={[P.vermilion, P.pine, P.gold, P.indigo][i]!} seg={8} />
      ))}
      <Cyl r={0.35} h={0.5} pos={[-4.2, 0.43, 1.4]} color={P.teal} seg={10} />
      <Cyl r={0.37} h={0.05} pos={[-4.2, 0.7, 1.4]} color={P.woodDark} seg={10} />
      <Box size={[0.9, 0.35, 0.7]} pos={[-3.3, 0.3, -1.6]} color={P.stoneShade} />
      <Box size={[0.6, 0.04, 0.4]} pos={[-3.3, 0.49, -1.6]} color={P.water} />
      <Box size={[0.04, 1.2, 0.04]} pos={[-3.4, 1.8, 2.2]} color={P.bamboo} />
      <Cyl r={0.15} h={0.3} pos={[-3.4, 1.15, 2.2]} color={P.warmLight} lit={1.8} seg={8} />
      {/* a low table with a lacquer tray of bowls, a whisk rack and a box of wagashi sweets */}
      <Box size={[1.2, 0.05, 0.8]} pos={[-5.8, 0.42, 0.9]} color={P.woodDark} />
      {[-0.5, 0.5].map((dx) => [-0.3, 0.3].map((dz) => <Box key={`${dx}${dz}`} size={[0.06, 0.36, 0.06]} pos={[-5.8 + dx, 0.22, 0.9 + dz]} color={P.woodDark} />))}
      <Box size={[0.7, 0.03, 0.4]} pos={[-5.9, 0.47, 0.9]} color={P.vermilion} />
      {[-0.2, 0.1, 0.4].map((dx, i) => (
        <Cyl key={dx} r={0.1} h={0.08} pos={[-6.0 + dx, 0.53, 0.9]} color={[P.cream, P.teaGreen, P.indigo][i]!} seg={10} />
      ))}
      <Cyl r={0.05} h={0.14} pos={[-5.4, 0.54, 1.05]} color={P.bamboo} seg={6} />
      <Box size={[0.3, 0.08, 0.22]} pos={[-5.45, 0.5, 0.7]} color={P.kraft} />
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.07, 0.04, 0.07]} pos={[-5.55 + i * 0.09, 0.56, 0.7]} color={[P.clay, P.teaGreen, P.cream][i]!} />
      ))}
      {/* square zabuton cushions, and a hanging-scroll stand with a bamboo ladle across the basin */}
      {[-3.6, -4.4].map((cx, i) => (
        <Box key={cx} size={[0.6, 0.1, 0.6]} pos={[cx, 0.2, 0.2 - i * 0.3]} color={i ? P.clay : P.tangerine} />
      ))}
      <Box size={[0.05, 1.5, 0.05]} pos={[-7.1, 0.8, -1.9]} color={P.bamboo} />
      <Box size={[0.45, 0.8, 0.02]} pos={[-7.1, 1.0, -1.85]} color={P.cream} kind="paper" />
      <Box size={[0.38, 0.04, 0.04]} pos={[-3.3, 0.56, -1.6]} color={P.bamboo} rot={[0, 0.4, 0]} />
      {/* a stack of lidded tea chests */}
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.5 - i * 0.05, 0.2, 0.4]} pos={[-6.6, 0.12 + i * 0.2, -2.1]} color={[P.kraft, P.woodDark, P.wood][i]!} />
      ))}
    </AnnexRoom>
  )
}

/** Cocoa cabin: the cocoa kitchen — a big pot over a stove, sacks, marshmallow jars and a shelf of mugs (cabin 4.0 x 3.8, +x side). */
export function CocoaHutAnnex() {
  return (
    <AnnexRoom x0={2.15} x1={6.5} z0={-1.9} z1={1.9} floor={P.stone} wall={P.cream} trim={P.cocoa} open={['x0']}>
      <Box size={[1.2, 0.8, 0.9]} pos={[5.2, 0.46, -1.2]} color={P.iron} />
      <Box size={[0.4, 0.25, 0.04]} pos={[5.2, 0.4, -0.73]} color={P.ember} lit={2} />
      <Cyl r={0.45} h={0.5} pos={[5.2, 1.1, -1.2]} color={P.carrot} seg={12} />
      <Cyl r={0.4} h={0.04} pos={[5.2, 1.37, -1.2]} color={P.cocoa} seg={12} />
      {[0, 1, 2].map((i) => (
        <Cyl key={i} r={0.3} h={0.55} pos={[3.0 + i * 0.7, 0.34, 1.4 - (i % 2) * 0.3]} color={P.kraft} seg={8} />
      ))}
      <Box size={[0.2, 0.06, 1.6]} pos={[6.35, 1.4, 0.4]} color={P.woodDark} />
      {[-0.5, -0.1, 0.3, 0.7].map((dz, i) => (
        <Cyl key={dz} r={0.09} h={0.13} pos={[6.3, 1.5, 0.4 + dz]} color={[P.cream, P.tangerine, P.teal, P.clay][i]!} seg={8} />
      ))}
      {[0, 1].map((i) => (
        <Cyl key={i} r={0.16} h={0.3} pos={[4.1 + i * 0.5, 0.88, 1.5]} color={P.snow} seg={8} />
      ))}
      <Box size={[1.5, 0.08, 0.6]} pos={[4.3, 0.7, 1.5]} color={P.wood} />
      {/* a stirring paddle in the pot, a copper kettle, a chalkboard menu on an easel and a bin of firewood */}
      <Box size={[0.06, 0.8, 0.06]} pos={[5.35, 1.7, -1.2]} color={P.wood} rot={[0, 0, 0.35]} />
      <Cyl r={0.2} h={0.3} pos={[4.5, 0.95, -1.5]} color={P.gold} seg={10} />
      <Cyl r={0.04} h={0.2} pos={[4.5, 1.2, -1.5]} color={P.iron} seg={6} />
      <Box size={[0.8, 0.9, 0.05]} pos={[3.0, 0.7, -1.5]} color={P.iron} rot={[-0.15, 0, 0]} />
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.5 - i * 0.1, 0.03, 0.02]} pos={[3.0, 0.9 - i * 0.18, -1.47]} color={P.cream} />
      ))}
      <Box size={[0.9, 0.5, 0.6]} pos={[2.6, 0.3, -0.5]} color={P.wood} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.07} h={0.5} pos={[2.35 + i * 0.16, 0.6, -0.5]} rot={[0, 0, 0.1]} color={P.kraft} seg={6} />
      ))}
      {/* jars of marshmallows on a rack, a tray of chocolate blocks and a scoop in an open sack of beans */}
      <Box size={[1.2, 0.05, 0.3]} pos={[4.4, 1.5, 1.8]} color={P.woodDark} />
      {[0, 1, 2].map((i) => (
        <group key={i}>
          <Cyl r={0.12} h={0.24} pos={[4.0 + i * 0.4, 1.65, 1.8]} color={P.snow} seg={8} />
          <Cyl r={0.13} h={0.04} pos={[4.0 + i * 0.4, 1.79, 1.8]} color={P.clay} seg={8} />
        </group>
      ))}
      <Box size={[0.8, 0.05, 0.5]} pos={[5.6, 0.7, 1.3]} color={P.iron} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[0.17, 0.08, 0.2]} pos={[5.3 + i * 0.2, 0.76, 1.3]} color={P.cocoa} />
      ))}
      <Box size={[0.8, 0.8, 0.04]} pos={[5.6, 0.4, 1.1]} color={P.woodDark} />
    </AnnexRoom>
  )
}

/** Izakaya row shop: a tiny kitchen — prep table, sink, veg crates and beer crates behind the bar (shop 4.0 x 3.6, +x side). */
export function IzakayaShopAnnex({ variant = 0 }: { variant?: number }) {
  const veg = [P.pineLight, P.carrot, P.tangerine, P.teaGreen][variant % 4]!
  return (
    <AnnexRoom x0={2.15} x1={6.4} z0={-1.8} z1={1.8} floor={P.woodDark} wall={P.wood} trim={P.woodDark} open={['x0']}>
      <Box size={[1.8, 0.1, 0.8]} pos={[4.6, 0.93, -1.2]} color={P.stone} receive />
      <Box size={[1.7, 0.83, 0.7]} pos={[4.6, 0.47, -1.2]} color={P.woodDark} />
      <Box size={[0.5, 0.08, 0.4]} pos={[4.2, 1.02, -1.2]} color={P.stoneShade} />
      <Box size={[0.4, 0.04, 0.25]} pos={[5.1, 1.0, -1.2]} color={P.kraft} />
      <Cyl r={0.2} h={0.3} pos={[5.6, 1.13, -1.2]} color={P.snow} seg={10} />
      {[0, 1].map((i) => (
        <Box key={i} size={[0.6, 0.35, 0.5]} pos={[3.2 + i * 0.7, 0.24, 1.3]} color={P.kraft}>
        </Box>
      ))}
      <Box size={[0.55, 0.1, 0.45]} pos={[3.2, 0.46, 1.3]} color={veg} />
      <Box size={[0.55, 0.1, 0.45]} pos={[3.9, 0.46, 1.3]} color={P.teal} />
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.5, 0.3, 0.4]} pos={[6.0, 0.21 + i * 0.32, 1.1]} color={[P.gold, P.redDeep, P.pine][i]!} />
      ))}
      <Cyl r={0.15} h={0.3} pos={[4.6, 1.9, 0]} color={P.warmLight} lit={1.8} seg={8} />
      {/* a sake barrel with a lid and ladle, a rack of bottles, a rice cooker and a little fridge */}
      <Cyl r={0.42} h={0.6} pos={[2.9, 0.36, -1.2]} color={P.wood} seg={14} />
      <Cyl r={0.44} h={0.04} pos={[2.9, 0.5, -1.2]} color={P.iron} seg={14} />
      <Cyl r={0.44} h={0.04} pos={[2.9, 0.22, -1.2]} color={P.iron} seg={14} />
      <Box size={[0.04, 0.04, 0.4]} pos={[3.0, 0.7, -1.2]} color={P.kraft} />
      <Box size={[1.0, 0.05, 0.3]} pos={[6.1, 1.1, -0.2]} color={P.woodDark} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Cyl key={i} r={0.06} h={0.28} pos={[5.7 + i * 0.2, 1.27, -0.2]} color={[P.pine, P.teaGreen, P.cream, P.indigo, P.clay][i]!} seg={6} />
      ))}
      <Box size={[0.5, 0.85, 0.5]} pos={[3.2, 0.48, 0.2]} color={P.cream} />
      <Box size={[0.04, 0.3, 0.04]} pos={[3.48, 0.6, 0.0]} color={P.iron} />
      <Cyl r={0.2} h={0.28} pos={[5.4, 1.2, -1.45]} color={P.snow} seg={10} />
      <Cyl r={0.04} h={0.06} pos={[5.4, 1.38, -1.45]} color={P.ember} lit={1.4} seg={6} />
      {/* a utensil rail with ladles and a cleaver on a post, and a paper-lantern sign leaning by the wall */}
      <Box size={[0.06, 1.7, 0.06]} pos={[6.2, 0.9, -1.7]} color={P.woodDark} />
      <Box size={[0.7, 0.04, 0.04]} pos={[5.9, 1.5, -1.7]} color={P.iron} />
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.05, 0.3, 0.03]} pos={[5.65 + i * 0.22, 1.32, -1.7]} color={P.iron} />
      ))}
      <Cyl r={0.2} h={0.45} pos={[4.0, 0.3, 1.6]} color={P.vermilion} kind="paper" seg={10} />
      <Cyl r={0.2} h={0.05} pos={[4.0, 0.55, 1.6]} color={P.woodDark} seg={10} />
      <Box size={[1.8, 0.02, 1.0]} pos={[4.3, 0.08, 0.2]} color={P.clay} receive />
      <Box size={[1.5, 0.02, 0.7]} pos={[4.3, 0.1, 0.2]} color={P.cream} />
    </AnnexRoom>
  )
}

/** Christmas cottage: Santa's toy workshop — a workbench of half-built toys, a rocking horse, a shelf of gifts and a little tree (cottage 10 x 8, +x side, up to x 9). */
export function ChristmasHouseAnnex() {
  return (
    <AnnexRoom x0={5.15} x1={9} z0={-3.9} z1={3.9} floor={P.floorWood} wall={P.cream} trim={P.woodDark} open={['x0']}>
      <Box size={[1.0, 0.1, 2.6]} pos={[8.3, 0.95, -1.8]} color={P.wood} receive />
      {[-1, 1].map((s) => (
        <Box key={s} size={[0.9, 0.9, 0.1]} pos={[8.3, 0.5, -1.8 + s * 1.2]} color={P.woodDark} />
      ))}
      {[P.red, P.pine, P.gold, P.teal].map((c, i) => (
        <Box key={i} size={[0.3, 0.3, 0.3]} pos={[8.3, 1.16, -2.7 + i * 0.6]} color={c} rot={[0, i * 0.4, 0]} />
      ))}
      <Box size={[0.7, 0.3, 0.3]} pos={[6.4, 0.5, 0.8]} color={P.carrot} />
      <Box size={[0.25, 0.4, 0.25]} pos={[6.95, 0.75, 0.8]} color={P.carrot} rot={[0, 0, -0.3]} />
      <Box size={[0.9, 0.06, 0.2]} pos={[6.5, 0.2, 0.8]} color={P.woodDark} rot={[0, 0, 0.08]} />
      <Box size={[0.3, 1.8, 2.0]} pos={[8.7, 1.0, 2.5]} color={P.woodDark} />
      {[0.5, 1.1, 1.7].flatMap((y) => [1.8, 2.5, 3.2].map((z, i) => <Box key={`${y}${z}`} size={[0.3, 0.3, 0.4]} pos={[8.45, y, z]} color={[P.red, P.gold, P.pine][(i + Math.round(y * 3)) % 3]!} />))}
      <Cyl r={0.45} h={0.7} pos={[6.2, 0.45, -2.9]} color={P.pine} seg={8} />
      <Cyl r={0.12} h={0.14} pos={[6.2, 0.9, -2.9]} color={P.goldLight} lit={2.2} seg={6} />
      <Cyl r={0.2} h={0.3} pos={[7.2, 2.2, -0.5]} color={P.warmLight} lit={2} seg={8} />
      {/* a toy train looping a track on the floor, with a nutcracker guard and a sleigh model */}
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2
        return <Box key={i} size={[0.3, 0.03, 0.06]} pos={[7.0 + Math.cos(a) * 0.9, 0.08, 1.2 + Math.sin(a) * 0.9]} rot={[0, -a, 0]} color={P.iron} />
      })}
      <Box size={[0.3, 0.14, 0.14]} pos={[7.0, 0.17, 2.1]} color={P.red} />
      <Box size={[0.14, 0.2, 0.14]} pos={[7.12, 0.27, 2.1]} color={P.pine} />
      <Box size={[0.22, 0.12, 0.14]} pos={[7.32, 0.16, 2.1]} color={P.gold} />
      {[5.6, 6.0].map((nx, i) => (
        <group key={nx}>
          <Box size={[0.2, 0.55, 0.2]} pos={[nx, 0.35, -3.7]} color={i ? P.pine : P.red} />
          <Box size={[0.16, 0.16, 0.16]} pos={[nx, 0.72, -3.7]} color={P.cream} />
          <Box size={[0.2, 0.12, 0.2]} pos={[nx, 0.86, -3.7]} color={P.gold} />
        </group>
      ))}
      <Box size={[0.9, 0.2, 0.4]} pos={[6.4, 0.2, -1.6]} color={P.red} />
      <Box size={[0.3, 0.2, 0.3]} pos={[6.1, 0.38, -1.6]} color={P.red} rot={[0, 0, 0.3]} />
      <Box size={[1.0, 0.03, 0.04]} pos={[6.4, 0.07, -1.5]} color={P.gold} />
      <Box size={[1.0, 0.03, 0.04]} pos={[6.4, 0.07, -1.7]} color={P.gold} />
      {/* a wrapping table with a roll of paper, ribbon spools and a "nice list" scroll on a stand */}
      <Box size={[0.9, 0.08, 0.7]} pos={[6.0, 0.9, 3.3]} color={P.wood} />
      {[-0.4, 0.4].map((dx) => <Box key={dx} size={[0.08, 0.85, 0.6]} pos={[6.0 + dx, 0.46, 3.3]} color={P.woodDark} />)}
      <Cyl r={0.1} h={0.6} pos={[6.0, 1.0, 3.3]} rot={[0, 0, Math.PI / 2]} color={P.cream} seg={8} />
      {[P.red, P.pine, P.gold].map((c, i) => <Cyl key={i} r={0.07} h={0.07} pos={[5.8 + i * 0.2, 0.98, 3.5]} color={c} seg={8} />)}
      <Box size={[0.05, 1.3, 0.05]} pos={[5.4, 0.7, 2.4]} color={P.woodDark} />
      <Box size={[0.5, 0.7, 0.03]} pos={[5.4, 1.0, 2.43]} color={P.cream} kind="paper" />
      {/* a sack of gifts */}
      <Cyl r={0.4} h={0.7} pos={[8.6, 0.4, 0.4]} color={P.red} seg={10} />
      <Box size={[0.26, 0.26, 0.26]} pos={[8.5, 0.9, 0.3]} color={P.gold} rot={[0, 0.5, 0]} />
    </AnnexRoom>
  )
}

/** Double-decker café: the back-of-house yard behind the serving hatch — a tea urn counter, cake stand, milk crates, a bench and a patio heater (bus 9 x 2.5, +z side). */
export function DoubleDeckerAnnex() {
  return (
    <AnnexRoom x0={-4.5} x1={4.5} z0={1.25} z1={5.6} floor={P.stone} wall={P.red} trim={P.cream} open={['z0']}>
      <Box size={[4.2, 0.1, 0.8]} pos={[-1.8, 0.95, 4.9]} color={P.wood} receive />
      <Box size={[4.1, 0.85, 0.7]} pos={[-1.8, 0.48, 4.9]} color={P.woodDark} />
      <Cyl r={0.26} h={0.55} pos={[-3.2, 1.28, 4.9]} color={P.iron} seg={10} />
      <Cyl r={0.06} h={0.14} pos={[-3.2, 1.62, 4.9]} color={P.gold} seg={6} />
      <Cyl r={0.3} h={0.04} pos={[-1.7, 1.02, 4.9]} color={P.cream} seg={12} />
      <Cyl r={0.2} h={0.18} pos={[-1.7, 1.13, 4.9]} color={P.clay} seg={10} />
      {[0, 1, 2, 3].map((i) => (
        <Cyl key={i} r={0.09} h={0.12} pos={[-0.7 + i * 0.28, 1.06, 4.9]} color={[P.cream, P.tangerine, P.teal, P.clay][i]!} seg={8} />
      ))}
      {[0, 1, 2].map((i) => (
        <Box key={i} size={[0.55, 0.32, 0.45]} pos={[1.8 + i * 0.62, 0.22, 4.95]} color={P.kraft} />
      ))}
      <Box size={[0.5, 0.3, 0.4]} pos={[2.1, 0.54, 4.95]} color={P.kraft} />
      <Box size={[2.2, 0.08, 0.55]} pos={[-1.4, 0.5, 2.3]} color={P.wood} />
      {[-2.3, -0.5].map((bx) => (
        <Box key={bx} size={[0.08, 0.42, 0.5]} pos={[bx, 0.27, 2.3]} color={P.woodDark} />
      ))}
      <Cyl r={0.05} h={1.7} pos={[2.6, 0.9, 2.5]} color={P.iron} seg={6} />
      <Cyl r={0.3} h={0.1} pos={[2.6, 1.8, 2.5]} color={P.iron} seg={12} />
      <Cyl r={0.18} h={0.06} pos={[2.6, 1.7, 2.5]} color={P.ember} lit={1.8} seg={10} />
      <Cyl r={0.15} h={0.3} pos={[0.6, 2.2, 3.3]} color={P.warmLight} lit={1.8} seg={8} />
      {/* the yard's own enamel sign over the hatch, and a string of bulbs along the back wall */}
      <Box size={[1.6, 0.4, 0.05]} pos={[-1.8, 1.9, 5.55]} color={P.cream} />
      <Box size={[1.4, 0.2, 0.03]} pos={[-1.8, 1.9, 5.5]} color={P.red} />
      {Array.from({ length: 8 }, (_, i) => <Cyl key={i} r={0.07} h={0.1} pos={[-3.6 + i * 1.0, 2.35 - Math.sin((i / 7) * Math.PI) * 0.15, 5.5]} color={P.warmLight} lit={1.8} seg={6} />)}
      {/* a washing line of tea towels between two poles, an A-frame chalkboard and two bins */}
      {[-3.4, 0.6].map((px) => <Cyl key={px} r={0.04} h={1.8} pos={[px, 0.9, 1.7]} color={P.iron} seg={6} />)}
      <Box size={[4.0, 0.02, 0.02]} pos={[-1.4, 1.75, 1.7]} color={P.iron} />
      {[0, 1, 2, 3].map((i) => (
        <Box key={i} size={[0.4, 0.5, 0.02]} pos={[-3.0 + i * 0.9, 1.45, 1.7]} color={[P.cream, P.red, P.cream, P.indigo][i]!} kind="paper" />
      ))}
      <Box size={[0.7, 0.9, 0.05]} pos={[3.6, 0.5, 2.1]} color={P.iron} rot={[-0.2, 0, 0]} />
      <Box size={[0.5, 0.04, 0.02]} pos={[3.6, 0.7, 2.14]} color={P.cream} />
      <Box size={[0.4, 0.04, 0.02]} pos={[3.6, 0.55, 2.14]} color={P.cream} />
      {[3.6, 4.1].map((bx) => <Cyl key={bx} r={0.2} h={0.5} pos={[bx, 0.27, 3.6]} color={P.stoneShade} seg={10} />)}
      {/* a patio set: round table with a teapot and two bistro chairs, a pot of winter pansies */}
      <Cyl r={0.4} h={0.05} pos={[-0.6, 0.72, 3.5]} color={P.iron} seg={14} />
      <Cyl r={0.04} h={0.7} pos={[-0.6, 0.36, 3.5]} color={P.iron} seg={6} />
      <Cyl r={0.1} h={0.12} pos={[-0.6, 0.82, 3.5]} color={P.cream} seg={8} />
      {[-1.2, 0.0].map((cx, i) => (
        <group key={cx}>
          <Box size={[0.4, 0.05, 0.4]} pos={[cx, 0.42, 3.5]} color={P.iron} />
          <Box size={[0.4, 0.4, 0.04]} pos={[cx, 0.65, 3.5 + (i ? 0.2 : -0.2)]} color={P.iron} />
        </group>
      ))}
      <Cyl r={0.2} h={0.3} pos={[4.1, 0.2, 4.7]} color={P.clay} seg={10} />
      {[0, 1, 2].map((i) => <Cyl key={i} r={0.06} h={0.06} pos={[4.0 + i * 0.1, 0.4, 4.7]} color={[P.tangerine, P.cream, P.indigo][i]!} seg={6} />)}
    </AnnexRoom>
  )
}

/**
 * Glass market hall: the rooms behind the brick back wall (hall 14 x 6, local +z is the camera side) — a bakery in the west half
 * (oven, bread trays, flour sacks) and the craft stockroom in the east half (pottery shelves, cloth rolls, wreath hoops, crates).
 */
export function MarketHallAnnex() {
  return (
    <group>
      <AnnexRoom x0={-7} x1={0} z0={3} z1={8.4} floor={P.stone} wall={P.cream} trim={P.red} open={['z0']}>
        <Box size={[2.2, 1.2, 1.0]} pos={[-5.6, 0.66, 7.7]} color={P.iron} />
        <Box size={[1.2, 0.5, 0.04]} pos={[-5.6, 0.7, 7.17]} color={P.ember} lit={2.2} />
        <Box size={[0.5, 0.9, 0.5]} pos={[-5.6, 1.7, 7.9]} color={P.stoneShade} />
        <Box size={[2.6, 0.1, 1.0]} pos={[-2.6, 0.95, 7.6]} color={P.wood} receive />
        <Box size={[2.5, 0.85, 0.9]} pos={[-2.6, 0.48, 7.6]} color={P.woodDark} />
        {[0, 1, 2, 3].map((i) => (
          <Cyl key={i} r={0.22} h={0.1} pos={[-3.5 + i * 0.6, 1.06, 7.6]} color={[P.kraft, P.tangerine, P.cream, P.clay][i]!} seg={10} />
        ))}
        {[0, 1, 2].map((i) => (
          <Cyl key={i} r={0.34} h={0.6} pos={[-6.3 + i * 0.8, 0.36, 4.0]} color={P.beige} seg={8} />
        ))}
        <Box size={[1.6, 1.5, 0.4]} pos={[-1.2, 0.8, 3.4]} color={P.woodDark} />
        {[0.5, 0.95, 1.4].map((y, i) => (
          <Box key={y} size={[1.5, 0.08, 0.45]} pos={[-1.2, y + 0.1, 3.5]} color={[P.kraft, P.tangerine, P.clay][i]!} />
        ))}
        <Cyl r={0.17} h={0.3} pos={[-3.5, 2.3, 6.0]} color={P.warmLight} lit={2} seg={8} />
        {/* a woven rug runner and tubs of winter pansies along the open side */}
        <Box size={[3.6, 0.02, 1.6]} pos={[-3.4, 0.08, 5.4]} color={P.clay} receive />
        <Box size={[3.3, 0.02, 1.3]} pos={[-3.4, 0.1, 5.4]} color={P.cream} />
        {[-6.4, -0.6].map((px) => (
          <group key={px}>
            <Cyl r={0.3} h={0.35} pos={[px, 0.2, 3.5]} color={P.clay} seg={10} />
            {[0, 1, 2].map((i) => <Cyl key={i} r={0.07} h={0.07} pos={[px - 0.12 + i * 0.12, 0.42, 3.5]} color={[P.tangerine, P.cream, P.indigo][i]!} seg={6} />)}
          </group>
        ))}
      </AnnexRoom>
      <AnnexRoom x0={0} x1={7} z0={3} z1={8.4} floor={P.woodDark} wall={P.cream} trim={P.red} open={['z0']}>
        <Box size={[0.5, 1.8, 3.4]} pos={[6.7, 1.0, 5.6]} color={P.woodDark} />
        {[0.5, 1.1, 1.7].flatMap((y) =>
          [4.4, 5.2, 6.0, 6.8].map((z, i) => <Cyl key={`${y}${z}`} r={0.14} h={0.28} pos={[6.4, y, z]} color={[P.teal, P.clay, P.tangerine, P.beige][(i + Math.round(y * 2)) % 4]!} seg={8} />),
        )}
        {[0, 1, 2].map((i) => (
          <Cyl key={i} r={0.22} h={1.2} pos={[0.9 + i * 0.5, 0.3, 7.8]} rot={[0, 0, Math.PI / 2]} color={[P.red, P.pine, P.indigo][i]!} seg={10} />
        ))}
        {[0, 1, 2].map((i) => (
          <Box key={i} size={[0.6, 0.35, 0.5]} pos={[2.9 + i * 0.7, 0.24, 7.8]} color={P.kraft} />
        ))}
        {[0, 1].map((i) => (
          <Cyl key={i} r={0.32} h={0.06} pos={[1.6 + i * 0.5, 1.0, 3.3]} rot={[Math.PI / 2, 0, 0]} color={P.pineLight} seg={12} />
        ))}
        <Box size={[1.8, 0.1, 0.9]} pos={[3.6, 0.95, 4.6]} color={P.wood} receive />
        <Box size={[1.7, 0.85, 0.8]} pos={[3.6, 0.48, 4.6]} color={P.woodDark} />
        <Box size={[0.3, 0.2, 0.3]} pos={[3.2, 1.1, 4.6]} color={P.gold} />
        <Cyl r={0.15} h={0.3} pos={[3.6, 2.2, 5.5]} color={P.warmLight} lit={2} seg={8} />
        <Box size={[3.4, 0.02, 1.5]} pos={[3.8, 0.08, 6.2]} color={P.indigo} receive />
        <Box size={[3.1, 0.02, 1.2]} pos={[3.8, 0.1, 6.2]} color={P.cream} />
        {[0, 1, 2].map((i) => (
          <Cyl key={i} r={0.2} h={0.4} pos={[5.5 + i * 0.5, 0.25, 7.6]} color={[P.clay, P.teal, P.kraft][i]!} seg={10} />
        ))}
        <Box size={[1.2, 0.05, 0.4]} pos={[1.0, 1.55, 3.3]} color={P.woodDark} />
      </AnnexRoom>
    </group>
  )
}
