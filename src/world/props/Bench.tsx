import { LAYOUT } from '../core/layout'
import { P } from '../core/palette'
import { Box, Collide, localToWorld } from './parts'

/** Wooden park benches on the plaza rim, with a layer of snow on the seat and backrest. */
export function Benches() {
  return (
    <>
      {[...LAYOUT.plazaBenches, ...LAYOUT.southBenches].map(({ x, z, rotY }, i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, rotY, 0]}>
          {[-0.75, 0.75].map((lx) => (
            <Box key={lx} size={[0.08, 0.45, 0.46]} pos={[lx, 0.225, 0]} color={P.iron} />
          ))}
          <Box size={[1.8, 0.07, 0.5]} pos={[0, 0.46, 0]} color={P.wood} receive />
          <Box size={[1.8, 0.4, 0.06]} pos={[0, 0.78, -0.24]} rot={[-0.12, 0, 0]} color={P.wood} />
          <Box size={[1.84, 0.05, 0.1]} pos={[0, 1.0, -0.27]} color={P.woodDark} />
          <Box size={[1.5, 0.05, 0.4]} pos={[0.1, 0.52, 0.02]} color={P.snow} />
          <Box size={[1.7, 0.04, 0.12]} pos={[0, 1.04, -0.27]} color={P.snow} />
          {[-0.45, 0.45].map((lx) => {
            const [cx, cz] = localToWorld(x, z, rotY, lx, 0)
            return <Collide key={lx} x={cx} z={cz} r={0.5} />
          })}
        </group>
      ))}
    </>
  )
}
