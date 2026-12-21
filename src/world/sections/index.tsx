import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import type { SectionId } from '../core/sections'

const SECTION_LOADERS: Record<SectionId, LazyExoticComponent<ComponentType>> = {
  strasbourg: lazy(() => import('./StrasbourgSection')),
  nuremberg: lazy(() => import('./NurembergSection')),
  london: lazy(() => import('./LondonSection')),
  hall: lazy(() => import('./HallSection')),
  tokyo: lazy(() => import('./TokyoSection')),
  prague: lazy(() => import('./PragueSection')),
  vienna: lazy(() => import('./ViennaSection')),
}

/**
 * Mounts ONLY the currently entered city / district's lazy-loaded 3D scene chunk.
 * Unentered cities are never mounted or downloaded.
 */
export function ActiveSection({ section }: { section: SectionId }) {
  const Component = SECTION_LOADERS[section]
  return (
    <Suspense fallback={null}>
      <Component />
    </Suspense>
  )
}
