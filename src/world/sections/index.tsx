import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import type { SectionId } from '../core/sections'

const SECTION_LOADERS: Record<SectionId, LazyExoticComponent<ComponentType>> = {
  strasbourg: lazy(() => import('./StrasbourgSection')),
  nuremberg: lazy(() => import('./NurembergSection')),
  fuyu: lazy(() => import('./FuyuSection')),
  prague: lazy(() => import('./PragueSection')),
  vienna: lazy(() => import('./ViennaSection')),
}

/**
 * Mounts ONLY the currently entered district's lazy-loaded 3D scene chunk.
 * Unentered districts are never mounted or downloaded.
 */
export function ActiveSection({ section }: { section: SectionId }) {
  const Component = SECTION_LOADERS[section]
  return (
    <Suspense fallback={null}>
      <Component />
    </Suspense>
  )
}
