import { lazy, Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import type { SectionId } from '../core/sections'
import { Swept } from '../scenery/Swept'

const RETRY_MS = [600, 1800] as const
const RELOADED = 'hako-window.chunk-reload'
/** Whether this tab already reloaded for a missing chunk; `set` changes it. Storage can be blocked: then never reload. */
function reloaded(set?: boolean): boolean {
  try {
    if (set === true) sessionStorage.setItem(RELOADED, '1')
    else if (set === false) sessionStorage.removeItem(RELOADED)
    return sessionStorage.getItem(RELOADED) !== null
  } catch {
    return true
  }
}

/**
 * A district's chunk, asked for again when the download fails (a phone between two masts). If it still fails, the page
 * reloads once: after a new release the old chunk names are gone, and only a fresh index.html knows the new ones.
 */
function district(load: () => Promise<{ default: ComponentType }>): LazyExoticComponent<ComponentType> {
  return lazy(async () => {
    for (let i = 0; ; i++) {
      try {
        const mod = await load()
        reloaded(false)
        return mod
      } catch (err) {
        const wait = RETRY_MS[i]
        if (wait !== undefined) {
          await new Promise((r) => setTimeout(r, wait))
          continue
        }
        if (!reloaded() && (await siteAnswers())) {
          reloaded(true)
          window.location.reload()
          return new Promise<never>(() => {})
        }
        throw err
      }
    }
  })
}

/** Whether the site can be reached at all: reloading on a dead connection would trade the miniature for an error page. */
async function siteAnswers(): Promise<boolean> {
  try {
    return (await fetch(window.location.href, { cache: 'no-store' })).ok
  } catch {
    return false
  }
}

const SECTION_LOADERS: Record<SectionId, LazyExoticComponent<ComponentType>> = {
  strasbourg: district(() => import('./StrasbourgSection')),
  nuremberg: district(() => import('./NurembergSection')),
  river: district(() => import('./RiverSection')),
  london: district(() => import('./LondonSection')),
  hall: district(() => import('./HallSection')),
  tokyo: district(() => import('./TokyoSection')),
  prague: district(() => import('./PragueSection')),
  vienna: district(() => import('./ViennaSection')),
  grove: district(() => import('./GroveSection')),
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
