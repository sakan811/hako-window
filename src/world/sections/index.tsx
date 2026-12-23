import { lazy, Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import type { SectionId } from '../core/sections'
import { Swept } from '../scenery/Swept'

const SECTION_LOADERS: Record<SectionId, LazyExoticComponent<ComponentType>> = {
  strasbourg: lazy(() => import('./StrasbourgSection')),
  nuremberg: lazy(() => import('./NurembergSection')),
  river: lazy(() => import('./RiverSection')),
  london: lazy(() => import('./LondonSection')),
  hall: lazy(() => import('./HallSection')),
  tokyo: lazy(() => import('./TokyoSection')),
  prague: lazy(() => import('./PragueSection')),
  vienna: lazy(() => import('./ViennaSection')),
  grove: lazy(() => import('./GroveSection')),
}

/**
 * Mounts ONLY the currently entered city / district's lazy-loaded 3D scene chunk.
 * Unentered cities are never mounted or downloaded.
 * `children` (the people) wait for the chunk too: their per-frame state updates outrank React's retry of the suspended
 * section, and on a slow machine kept it from ever mounting.
 */
export function ActiveSection({ section, children }: { section: SectionId; children?: ReactNode }) {
  const Component = SECTION_LOADERS[section]
  return (
    <Suspense fallback={null}>
      <Swept key={section}>
        <Component />
      </Swept>
      {children}
    </Suspense>
  )
}
