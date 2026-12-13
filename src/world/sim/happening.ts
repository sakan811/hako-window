/** What is going on right now that is worth watching: conversations and performances. Read-only over the sim. */
import { regionAt } from '../core/regions'
import { sim, type Agent } from './core'

export type Happening = {
  kind: 'chat' | 'performance'
  /** Who to follow to see it. */
  leadId: string
  title: string
  /** Where, and how many are watching. */
  detail: string
}

const names = (cast: readonly Agent[]) => {
  const all = cast.map((a) => a.def.name)
  return all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`
}

const where = (a: Agent) => regionAt(a.x, a.z).name

const watching = (n: number) => (n === 0 ? '' : ` · ${n} watching`)

/** Performances first, then conversations. */
export function listHappenings(): Happening[] {
  const out: Happening[] = []
  const seen = new Set<string>()

  for (const st of sim.stages.values()) {
    const a = st.performer
    if (a.gone) continue
    seen.add(a.id)
    out.push({
      kind: 'performance',
      leadId: a.id,
      title: `${a.def.name} ${st.kind === 'organ' ? 'at the barrel organ' : 'on the bandstand'}`,
      detail: `${where(a)}${watching(st.audience.size)}`,
    })
  }
  for (const a of sim.agents.values()) {
    if (a.gone || seen.has(a.id) || !a.person.plays || a.status !== 'performing') continue
    seen.add(a.id)
    out.push({
      kind: 'performance',
      leadId: a.id,
      title: `${a.def.name} ${a.person.plays === 'sing' ? 'singing' : 'playing guitar'}`,
      detail: `${where(a)}${watching(a.audience.size)}`,
    })
  }
  for (const s of sim.scripts) {
    const lead = s.cast[0]
    if (!lead || s.cast.length < 2 || s.cast.some((a) => a.gone)) continue
    const talking = s.cast.some((a) => a.convo)
    // a stroll counts once the two have met up and set off
    const strolling = s.name === 'strollTogether' && lead.status.startsWith('strolling')
    if (!talking && !strolling) continue
    out.push({
      kind: 'chat',
      leadId: lead.id,
      title: names(s.cast),
      detail: `${talking ? 'chatting' : 'strolling together'} · ${where(lead)}`,
    })
  }
  return out
}
