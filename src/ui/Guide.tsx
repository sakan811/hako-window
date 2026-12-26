import { useEffect, useMemo, useRef, useState } from 'react'
import { NPCS } from '../world/characters/npcData'
import { isChristmas } from '../world/core/christmas'
import { syncDayToReal, useDayControl } from '../world/core/daycycle'
import { isNewYear } from '../world/core/newYear'
import { debug } from '../world/core/debug'
import { INTERIORS, type InteriorKind } from '../world/core/interiors'
import { CHRISTMAS_MOMENTS, NEW_YEAR_MOMENTS, playMoment, type FestiveMoment } from '../world/core/moments'
import { FOLLOW_ZOOM, enterInterior, enterSection, followPerson, showSpot, useRabbit } from '../world/core/rabbit'
import { regionAt } from '../world/core/regions'
import { SECTIONS, sectionDef, sectionForInterior, type SectionId } from '../world/core/sections'
import { useSettings } from '../world/core/settings'
import { comesUp, playSight, randomSight, sightSection, sightTime, sightWhere, SIGHTS, suits, type Sight } from '../world/core/sights'
import { SAVED_VIEWS, useWorld } from '../world/core/store'
import { sim } from '../world/sim/core'
import { listHappenings } from '../world/sim/happening'
import { type StripKind, blurOnPointer, useDismissOnOutsideOrEsc } from './hudHooks'
import { useDialogFocus } from './useDialogFocus'

// The guide (Places): tabs Districts, Interiors, Residents and Events.

/** How often the Residents tab refreshes agent status while open. */
const RESIDENT_POLL_MS = 1000

type PamphletTab = 'strips' | 'interiors' | 'residents' | 'events'

interface InteriorEntry {
  id: string
  kind: InteriorKind
  name: string
  /** The district it stands in, as the overview names it. */
  strip: string
  x: number
  z: number
}

interface ResidentEntry {
  id: string
  name: string
  strip: StripKind
  regionName: string
  activity: string
}

/** Every building you can go into (core/interiors.ts), listed west to east; the strip comes from where it stands. */
const INTERIOR_BLURB: Record<InteriorKind, string> = {
  hearth: 'A warm hearth room',
  tavern: 'Counter, stools and lamplight',
  shop: 'Shelves and a till',
  hall: 'A big room of its own',
}

const INTERIOR_ENTRIES: readonly InteriorEntry[] = INTERIORS.filter((d) => d.enterable)
  .map((d) => {
    const name = d.name.replace(/^the /i, '')
    const strip = sectionDef(sectionForInterior(d.id))?.name ?? 'Market Hall'
    return { id: d.id, kind: d.kind, name: name.charAt(0).toUpperCase() + name.slice(1), strip, x: d.x, z: d.z }
  })
  .sort((a, b) => a.x - b.x)

/** The strips whose district goes by a longer name everywhere else (core/sections.ts). */
const STRIP_LABEL: Partial<Record<StripKind, string>> = { Hallway: 'Market Hall', Grove: 'Christmas Grove' }

function readResidentsSnapshot(): ResidentEntry[] {
  return NPCS.filter((npc) => !sim.agents.get(npc.id)?.gone).map((npc) => {
    const agent = sim.agents.get(npc.id)
    const fallbackPt = npc.route.kind === 'idle' ? npc.route : (npc.route.points[0] ?? { x: 0, z: 0 })
    const region = regionAt(agent ? agent.x : fallbackPt.x, agent ? agent.z : fallbackPt.z)
    const activity = agent?.status || (npc.route.kind === 'idle' ? 'at their spot' : 'strolling')
    return {
      id: npc.id,
      name: npc.name,
      strip: region.strip,
      regionName: region.name,
      activity,
    }
  })
}

const STRIPS = ['Hallway', 'London', 'Tokyo', 'Riverside', 'Strasbourg', 'Nuremberg', 'Prague', 'Vienna', 'Grove'] as const satisfies readonly StripKind[]

/** Optional museum pamphlet drawer: districts and saved views, rooms you can go inside, residents, and the events to watch or start. */
export function PamphletDrawer({ onClose, onPlay, compact }: { onClose: () => void; /** An event was picked: the panel would cover it. */ onPlay: () => void; compact: boolean }) {
  const [tab, setTab] = useState<PamphletTab>('strips')
  const here = useRabbit((s) => s.section)
  const [picked, setPicked] = useState<'all' | StripKind | null>(null)
  const [query, setQuery] = useState('')
  // until one is picked: the people around you, or everyone while you search
  const stripFilter = picked ?? (query ? undefined : STRIPS.find((f) => (STRIP_LABEL[f] ?? f) === sectionDef(here)?.name)) ?? 'all'
  const filtersRef = useRef<HTMLDivElement>(null)
  const [residents, setResidents] = useState<ResidentEntry[]>(readResidentsSnapshot)
  const [happenings, setHappenings] = useState(listHappenings)
  // re-render when one is switched
  useSettings((s) => s.christmasMode)
  useSettings((s) => s.newYearMode)
  const watching = useWorld((s) => s.watching)
  const synced = useDayControl((d) => d.synced)
  const insideId = useRabbit((s) => s.inside)
  const ref = useRef<HTMLDivElement>(null)

  useDismissOnOutsideOrEsc(true, ref, '.hud-pamphlet-toggle', onClose)
  useDialogFocus(ref, !compact)

  useEffect(() => {
    if (tab !== 'events') return
    const timer = window.setInterval(() => setHappenings(listHappenings()), RESIDENT_POLL_MS)
    return () => window.clearInterval(timer)
  }, [tab])

  useEffect(() => {
    if (tab !== 'residents') return
    const timer = window.setInterval(() => {
      setResidents(readResidentsSnapshot())
    }, RESIDENT_POLL_MS)
    return () => window.clearInterval(timer)
  }, [tab])

  const filteredResidents = useMemo(() => {
    const q = query.trim().toLowerCase()
    return residents.filter(
      (r) => (stripFilter === 'all' || r.strip === stripFilter) && (!q || `${r.name} ${r.regionName} ${r.activity}`.toLowerCase().includes(q)),
    )
  }, [residents, stripFilter, query])

  // on a phone the filters are one row to swipe: the pressed one must be in view
  useEffect(() => {
    const row = filtersRef.current
    const pill = row?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!row || !pill) return
    const r = row.getBoundingClientRect()
    const p = pill.getBoundingClientRect()
    if (p.left < r.left || p.right > r.right) row.scrollLeft += p.left - r.left - (r.width - p.width) / 2
  }, [tab, stripFilter])

  const closeOnCompactScreen = () => {
    if (compact) onClose()
  }

  return (
    <div
      className="hud-card hud-pamphlet"
      ref={ref}
      role={compact ? undefined : 'dialog'}
      tabIndex={compact ? undefined : -1}
      aria-label={compact ? undefined : 'Museum pamphlet directory'}
    >
      <div className="hud-pamphlet-head">
        <img
          className="hud-pamphlet-logo"
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt=""
          aria-hidden="true"
        />
        <div className="hud-pamphlet-titles">
          <span>Fuyu Market</span>
          <h2>{compact ? 'Places' : 'Museum Pamphlet'}</h2>
        </div>
        <button
          type="button"
          className="hud-close-btn"
          aria-label="Close pamphlet"
          onClick={(e) => {
            blurOnPointer(e)
            onClose()
          }}
        >
          ×
        </button>
      </div>

      <div className="hud-seg" role="group" aria-label="Directory sections">
        {(
          [
            { id: 'strips', label: 'Districts' },
            { id: 'interiors', label: 'Interiors' },
            { id: 'residents', label: 'Residents' },
            { id: 'events', label: 'Events' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            className="hud-seg-btn"
            aria-pressed={tab === t.id}
            onClick={(e) => {
              blurOnPointer(e)
              if (t.id === 'residents') setResidents(readResidentsSnapshot())
              if (t.id === 'events') setHappenings(listHappenings())
              setTab(t.id)
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* a list of its own per tab: it opens at the top */}
      <div className="hud-pamphlet-body" key={tab}>
        {tab === 'strips' && (
          <>
            <p className="hud-pamphlet-note">{compact ? 'Tap' : 'Click'} a district to step inside.</p>
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`hud-dir-item${here === s.id ? ' is-active' : ''}`}
                aria-current={here === s.id || undefined}
                onClick={(e) => {
                  blurOnPointer(e)
                  enterSection(s.id)
                  closeOnCompactScreen()
                }}
              >
                <div className="hud-dir-row">
                  <span className="hud-dir-name">{s.name}</span>
                  {here === s.id && <span className="hud-dir-tag">you are here</span>}
                </div>
                <span className="hud-dir-sub">{s.subtitle}</span>
              </button>
            ))}
            <h3 className="hud-events-title">Views</h3>
            <div className="hud-sights" role="group" aria-label="Views">
              {SAVED_VIEWS.map((v, i) => (
                <button
                  key={v.id}
                  type="button"
                  className="hud-dir-item"
                  onClick={(e) => {
                    blurOnPointer(e)
                    // false while another layer is still opening: stay, so it can be picked again
                    if (showSpot(v)) closeOnCompactScreen()
                  }}
                >
                  <span className="hud-dir-row">
                    <span className="hud-dir-name">{v.label}</span>
                    {!compact && <span className="hud-dir-tag">key {i + 1}</span>}
                  </span>
                  <span className="hud-dir-sub">{v.subtitle}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'interiors' && (
          <>
            <p className="hud-pamphlet-note">
              {insideId
                ? 'Pick another room to go straight there, or step back out to the street.'
                : `Every building is a closed box from outside. ${compact ? 'Tap' : 'Click'} one, or choose it here, to step into its room.`}
            </p>
            {INTERIOR_ENTRIES.map((b) => (
              <button
                key={b.id}
                type="button"
                className="hud-dir-item"
                disabled={insideId === b.id}
                onClick={(e) => {
                  blurOnPointer(e)
                  enterInterior(b.id)
                  closeOnCompactScreen()
                }}
              >
                <div className="hud-dir-row">
                  <span className="hud-dir-name">{b.name}</span>
                  <span className="hud-dir-tag">{b.strip}</span>
                </div>
                <span className="hud-dir-sub">{INTERIOR_BLURB[b.kind]}</span>
              </button>
            ))}
          </>
        )}

        {tab === 'events' && (
          <>
            <p className="hud-pamphlet-note">Pick one to go there and see it start. If it belongs to another hour, the clock moves too.</p>
            {!synced && (
              <button
                type="button"
                className="hud-seg-btn hud-sync-btn"
                onClick={(e) => {
                  syncDayToReal()
                  // this button goes away: a keyboard stays in the panel
                  if (e.detail === 0) ref.current?.focus({ preventScroll: true })
                }}
              >
                Back to my local time
              </button>
            )}
            <button
              type="button"
              className="hud-help-btn"
              onClick={() => {
                const s = randomSight(true)
                if (s) playSight(s, debug.clockT)
                onPlay()
              }}
            >
              Surprise me
            </button>
            {isNewYear() && <Moments title="New Year by the hour" moments={NEW_YEAR_MOMENTS} onPlay={onPlay} />}
            {isChristmas() && <Moments title="Christmas by the hour" moments={CHRISTMAS_MOMENTS} onPlay={onPlay} />}
            <SightPicker onPlay={onPlay} />
            <p className="hud-pamphlet-note">
              {happenings.length > 0
                ? 'People to follow right now:'
                : 'No chats or performances just now.'}
            </p>
            {happenings.map((h) => {
              const isWatched = watching === h.leadId
              return (
                <button
                  key={`${h.kind}:${h.leadId}`}
                  type="button"
                  className={`hud-dir-item${isWatched ? ' is-active' : ''}`}
                  onClick={(e) => {
                    blurOnPointer(e)
                    followPerson(h.leadId, FOLLOW_ZOOM)
                    closeOnCompactScreen()
                  }}
                >
                  <div className="hud-dir-row">
                    <span className="hud-dir-name">{h.title}</span>
                    <span className="hud-dir-tag">
                      {isWatched ? 'following' : h.kind === 'chat' ? 'chat' : 'performance'}
                    </span>
                  </div>
                  <span className="hud-dir-sub">{h.detail}</span>
                </button>
              )
            })}
          </>
        )}

        {tab === 'residents' && (
          <>
            <input
              type="search"
              className="hud-search"
              placeholder="Find by name, place or what they do"
              aria-label="Find a resident"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // letters typed here are not shortcuts (mute, tour, title card)
              onKeyDown={(e) => {
                if (e.key !== 'Escape') e.stopPropagation()
              }}
            />
            <div className="hud-pamphlet-filters" ref={filtersRef} role="group" aria-label="Filter residents by district">
              {(['all', ...STRIPS] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className="hud-filter-pill"
                  aria-pressed={stripFilter === f}
                  onClick={(e) => {
                    blurOnPointer(e)
                    setPicked(f)
                    e.currentTarget.closest('.hud-pamphlet-body')?.scrollTo(0, 0)
                  }}
                >
                  {f === 'all' ? `All (${residents.length})` : (STRIP_LABEL[f] ?? f)}
                </button>
              ))}
            </div>
            {filteredResidents.length === 0 && <p className="hud-pamphlet-note">Nobody like that just now.</p>}
            {filteredResidents.map((r) => {
              const isWatched = watching === r.id
              return (
                <button
                  key={r.id}
                  type="button"
                  className={`hud-dir-item${isWatched ? ' is-active' : ''}`}
                  onClick={(e) => {
                    blurOnPointer(e)
                    // close enough to know them by; whoever has zoomed in further stays there
                    followPerson(r.id, FOLLOW_ZOOM, true)
                    closeOnCompactScreen()
                  }}
                >
                  <div className="hud-dir-row">
                    <span className="hud-dir-name">{r.name}</span>
                    <span className="hud-dir-tag">{isWatched ? 'following' : (STRIP_LABEL[r.strip] ?? r.strip)}</span>
                  </div>
                  <span className="hud-dir-sub">
                    {r.regionName} · {r.activity}
                  </span>
                </button>
              )
            })}
          </>
        )}
      </div>
    </div>
  )
}

/** The hours of a feast to jump to, Christmas's in its mode, New Year's on any day (core/moments.ts). */
function Moments({ title, moments, onPlay }: { title: string; moments: readonly FestiveMoment[]; onPlay: () => void }) {
  return (
    <>
      <h3 className="hud-events-title">{title}</h3>
      <div className="hud-sights" role="group" aria-label={title}>
        {moments.map((m) => (
          <button
            key={m.id}
            type="button"
            className="hud-dir-item"
            onClick={(e) => {
              blurOnPointer(e)
              playMoment(m, debug.clockT)
              onPlay()
            }}
          >
            <span className="hud-dir-row">
              <span className="hud-dir-name">{m.name}</span>
              <span className="hud-dir-tag">{m.time}</span>
            </span>
            <span className="hud-dir-sub">{m.blurb}</span>
          </button>
        ))}
      </div>
    </>
  )
}

/** Buttons that each take the camera to a sight and start it there (core/sights.ts). */
function SightButtons({ list, onPlay }: { list: readonly Sight[]; onPlay: () => void }) {
  return (
    <div className="hud-sights" role="group" aria-label="Things to see">
      {list.map((s) => (
        <button
          key={s.id}
          type="button"
          className="hud-dir-item"
          onClick={(e) => {
            blurOnPointer(e)
            playSight(s, debug.clockT)
            // the panel would cover what happens next
            onPlay()
          }}
        >
          <span className="hud-dir-row">
            <span className="hud-dir-name">{s.name}</span>
            <span className="hud-dir-tag">{suits(s) ? 'now' : sightTime(s).toLowerCase()}</span>
          </span>
          <span className="hud-dir-sub">
            {sightWhere(s)} · {s.blurb}
          </span>
        </button>
      ))}
    </div>
  )
}

/** The whole list of sights behind one pill per district; it opens on those that suit the hour. */
function SightPicker({ onPlay }: { onPlay: () => void }) {
  const [filter, setFilter] = useState<'now' | 'newYear' | SectionId | ''>('now')
  const pills = [{ id: 'now' as const, label: 'Now' }, { id: 'newYear' as const, label: 'New Year' }, { id: '' as const, label: 'Overhead' }, ...SECTIONS.map((s) => ({ id: s.id, label: s.name }))]
  return (
    <>
      <h3 className="hud-events-title">Things to see</h3>
      <div className="hud-pamphlet-filters" role="group" aria-label="Filter things to see by district">
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            className="hud-filter-pill"
            aria-pressed={filter === p.id}
            onClick={(e) => {
              blurOnPointer(e)
              setFilter(p.id)
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
      {/* on the days themselves they stand at the top of the tab */}
      {filter === 'newYear' && !isNewYear() && <Moments title="New Year by the hour" moments={NEW_YEAR_MOMENTS} onPlay={onPlay} />}
      <SightButtons list={SIGHTS.filter((s) => (filter === 'now' ? comesUp(s) : filter === 'newYear' ? s.newYear : sightSection(s) === filter))} onPlay={onPlay} />
    </>
  )
}
