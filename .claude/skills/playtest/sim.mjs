// People-simulation test: boots the app, stops drawing, fast-forwards the market and checks what people actually did.
//   node .claude/skills/playtest/sim.mjs [--section tokyo] [--secs 540] [--url http://localhost:5173] [--verbose]
// The app mounts one section at a time and the overview hub has no colliders, so the whole market is run once inside every
// section (three at a time, each in its own browser); --section runs just one and prints every check.
// 540 s is two evenings (3 phases of 90 s each). Exits 1 on any failure.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { boot, ensureDev, openPage, parseArgs, pauseRendering, waitFrames } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173'
const secs = Number(args.secs ?? 540)
const dev = await ensureDev(url)
if (!args.section) {
  const src = readFileSync(new URL('../../../src/world/core/sections.ts', import.meta.url), 'utf8')
  const ids = [...new Set([...src.matchAll(/^\s*id: '([a-z-]+)'/gm)].map((m) => m[1]))]
  if (ids.length < 7) throw new Error(`only found sections ${ids.join(', ')} in core/sections.ts`)
  const todo = [...ids]
  let bad = 0
  const worker = async () => {
    for (let id = todo.shift(); id; id = todo.shift()) {
      const t0 = Date.now()
      const child = spawn(process.execPath, [fileURLToPath(import.meta.url), ...process.argv.slice(2), '--section', id], { stdio: ['ignore', 'pipe', 'pipe'] })
      let text = ''
      for (const s of [child.stdout, child.stderr]) s.on('data', (d) => { text += d })
      const code = await new Promise((r) => child.on('close', r))
      const lines = text.split('\n')
      const passed = lines.filter((l) => l.startsWith('ok ')).length
      if (code !== 0) bad++
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${id}: ${passed} checks passed in ${Math.round((Date.now() - t0) / 1000)} s`)
      if (code !== 0) console.log(lines.filter((l) => l.startsWith('FAIL')).join('\n') || lines.slice(-15).join('\n'))
      if (args.verbose) console.log(text)
    }
  }
  await Promise.all([worker(), worker(), worker()])
  dev.stop()
  process.exit(bad ? 1 : 0)
}
const { browser, page } = await openPage({ width: 320, height: 200, draw: false })
const logs = []
page.on('console', (m) => { if (m.type() === 'error' || m.text().startsWith('[npc]')) logs.push(m.text()) })
page.on('pageerror', (e) => logs.push(String(e)))
let failed = 0
const check = (name, ok, info = '') => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${info ? ` (${info})` : ''}`)
}
try {
  await boot(page, url, 3)
  {
    const t0 = Date.now()
    for (let last = -1; ; ) {
      const n = await page.evaluate((id) => {
        const { rabbit, debug, store, enterSection } = window.__hako
        if (rabbit.section !== id && rabbit.phase === 'steady') enterSection(id)
        return rabbit.section === id && rabbit.phase === 'steady' && debug.scene?.getObjectByName(`section-${id}`) ? Object.values(store.getState().colliders).filter((c) => c.r !== 0.4).length : 0
      }, args.section)
      if (n > 0 && n === last) { console.log(`${args.section}: ${n} colliders`); break }
      last = n
      if (Date.now() - t0 > 90000) throw new Error(`section ${args.section} never mounted with colliders`)
      await waitFrames(page, 1)
    }
  }
  await waitFrames(page, 2)
  await pauseRendering(page, true)
  const r = await page.evaluate(async (total) => {
    const h = window.__hako
    const { buskerPerformanceAt } = await import('/src/world/sim/director.ts')
    const seen = {} // id -> { scripts, dist, stuck, last }
    const out = { astray: {}, each: [], bad: new Set(), overlap: {}, overlapAt: {}, partners: {}, stories: {}, items: new Set(), emotes: new Set(), maxMs: 0, ms: 0, cat: 0, steps: 0, unused: 0, free: 0, n: 0, buskerHit: null, farHit: null }
    let pc = { x: h.cat.x, z: h.cat.z }
    // two people must never hold the same spot: watch every claim for one that overwrites someone else's
    const doubles = []
    const set = h.occupied.set
    h.occupied.set = (k, v) => {
      const prev = h.occupied.get(k)
      if (prev && prev !== v) doubles.push(`${k}: ${prev} + ${v}`)
      return set.call(h.occupied, k, v)
    }
    // visitors: use the real ones (def.visitor + LAYOUT.gates); until the data lands, make a few wanderers visitors and add two gates
    const { rideQueues } = await import('/src/world/sim/scenes.ts')
    const agents = [...h.sim.agents.values()]
    let injected = false
    if (!agents.some((a) => a.def.visitor)) {
      injected = true
      const pool = agents.filter((a) => a.def.route.kind === 'wander' && !a.person.sells && !a.person.plays && !a.cart && !a.person.roams && !a.id.startsWith('skater') && a.person.role !== 'kid')
      for (const a of pool.slice(0, 6)) a.def.visitor = { stay: [50, 100] }
    }
    if (!(h.layout.gates ?? []).length) {
      injected = true
      h.layout.gates = [
        { id: 'test-n', x: 0, z: -10, rotY: 0, out: { x: 0, z: -13 } },
        { id: 'test-n2', x: 3, z: -10, rotY: 0, out: { x: 3, z: -13 } },
      ]
    }
    for (const a of agents) if (a.def.visitor) a.def.visitor = { ...a.def.visitor, stay: [50, 100] } // shorter stays so everyone cycles within the run
    const vis = {}
    // seconds each person spent inside a prop or wall of the mounted section (people's own bodies are r 0.4 and move)
    const solids = Object.values(h.store.getState().colliders).filter((c) => c.r !== 0.4)
    const { interiorAt } = await import('/src/world/core/interiors.ts')
    const buried = {}
    const kindOf = new Map(h.activities.map((a) => [a.label, a.kind]))
    const visitorIds = () => [...h.sim.agents.values()].filter((a) => a.def.visitor).map((a) => a.id)
    out.visitors = { injected, ids: [], came: 0, left: 0, insideSum: 0, samples: 0, stuck: 0, outside: 0, leaks: [], maxStayOver: 0 }
    for (let t = 0; t < total; t += 1) {
      const t0 = performance.now()
      const rep = h.ff(1)
      const ms = performance.now() - t0
      out.ms += ms
      out.maxMs = Math.max(out.maxMs, ms)
      out.each.push(ms)
      for (const [k, v] of Object.entries(rep.stories)) out.stories[k] = Math.max(out.stories[k] ?? 0, v)
      out.cat += Math.hypot(h.cat.x - pc.x, h.cat.z - pc.z)
      pc = { x: h.cat.x, z: h.cat.z }
      // people with a fixed place who are off it with nothing on and not on their way back (they used to stay away for good)
      for (const a of agents) {
        const r = a.def.route
        if (r.kind !== 'idle' || a.def.schedule || a.person.roams || a.person.sells) continue
        if (a.script?.name === 'life' && a.status !== 'heading back' && Math.hypot(a.x - r.x, a.z - r.z) > 0.5) out.astray[a.id] = (out.astray[a.id] ?? 0) + 1
      }
      if (t === 0) out.visitors.ids = visitorIds()
      for (const id of out.visitors.ids) {
        const a = h.sim.agents.get(id)
        const v = (vis[id] ??= { gone: true, same: 0, x: a.x, z: a.z, in: 0, out: 0 })
        if (v.gone && !a.gone) { v.in++; out.visitors.came++ }
        if (!v.gone && a.gone) { v.out++; out.visitors.left++ }
        v.gone = a.gone
        out.visitors.samples++
        if (!a.gone) out.visitors.insideSum++
        if (!a.gone && Math.hypot(a.x, a.z) > 80) out.visitors.outside++
        const moved = Math.hypot(a.x - v.x, a.z - v.z)
        v.same = !a.gone && (a.script?.name === 'arrive' || a.script?.name === 'leave') && moved < 0.02 ? v.same + 1 : 0
        if (v.same > out.visitors.stuck) { out.visitors.stuck = v.same; out.visitors.stuckWho = `${id} ${a.script?.name} at (${a.x.toFixed(1)},${a.z.toFixed(1)}) t=${t}` }
        v.x = a.x; v.z = a.z
        if (a.gone) {
          const claims = [...h.occupied.values()].includes(id) || [...h.sim.agents.values()].some((q) => q.queue.includes(id) || [...q.audience.values()].includes(id)) || Object.values(rideQueues).some((q) => q.includes(id)) || h.sim.reserved.has(id) || [...h.sim.scripts].some((sc) => sc.cast.includes(a))
          if (claims) out.visitors.leaks.push(id)
        }
      }
      for (const [kind, q] of Object.entries(rideQueues)) for (const id of q) if (h.sim.agents.get(id)?.script?.name !== 'ride') (out.ghosts ??= {})[`${id} in the ${kind} queue`] = t
      for (const p of rep.people) {
        if (p.gone) continue
        if (!out.buskerHit && (p.id === 'carol' || p.id === 'busker' || p.id === 'thames-busker')) {
          const q = buskerPerformanceAt(p.x, p.z)
          if (q?.active) out.buskerHit = { ...q }
        }
        const wall = h.sim.agents.get(p.id).ride || h.sim.agents.get(p.id).y > 0 || interiorAt(p.x, p.z) ? null : solids.find((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r - 0.05)
        if (wall) { const b = (buried[p.id] ??= { n: 0 }); b.n++; b.at = `${p.x.toFixed(1)},${p.z.toFixed(1)} ${p.script}/${p.status}` }
        const s = (seen[p.id] ??= { scripts: new Set(), kinds: new Set(), dist: 0, same: 0, worst: 0, last: p })
        out.n++
        if (p.script === 'life') out.free++
        else s.scripts.add(p.script)
        // whatever two friends do together runs as one script, 'invite': count the kind of activity they are at (sit, sip, watch...)
        const who = h.sim.agents.get(p.id)
        for (const a of who.script?.name === 'invite' && /^keeping /.test(who.status) ? who.script.cast : [who]) {
          const kind = kindOf.get(/^stopping to (.+)$/.exec(a.status ?? '')?.[1])
          if (kind) s.kinds.add(kind)
        }
        if (p.emote) out.emotes.add(p.emote)
        if (p.held) out.items.add(p.held)
        const d = Math.hypot(p.x - s.last.x, p.z - s.last.z)
        s.dist += d
        s.same = p.script !== 'life' && p.script === s.last.script && p.status === s.last.status && d < 0.02 ? s.same + 1 : 0
        if (s.same > s.worst) { s.worst = s.same; s.worstIn = p.script; s.worstDoing = `'${p.status}' @${p.x.toFixed(1)},${p.z.toFixed(1)} t=${t}` } // not the script they end the run in
        s.last = p
        for (const k of ['x', 'z', ...Object.keys(p.needs)]) if (!Number.isFinite(p[k] ?? p.needs[k])) out.bad.add(`${p.id}.${k}`)
      }
      for (let i = 0; i < rep.people.length; i++) for (let j = i + 1; j < rep.people.length; j++) {
        const a = rep.people[i], b = rep.people[j]
        if (a.gone || b.gone) continue
        if (h.sim.agents.get(a.id).ride || h.sim.agents.get(b.id).ride) continue // up in the wheel, not standing there
        if (Math.hypot(a.x - b.x, a.z - b.z) < 0.35) {
          const k = `${a.id}+${b.id}`
          out.overlap[k] = (out.overlap[k] ?? 0) + 1
          out.overlapAt[k] = `@${a.x.toFixed(1)},${a.z.toFixed(1)} ${a.script}/${a.status} + ${b.script}/${b.status}`
        }
      }
    }
    h.occupied.set = set
    const last = h.simReport()
    out.farHit = buskerPerformanceAt(39, 39)
    out.visitors.perVisitor = Object.fromEntries(Object.entries(vis).map(([k, v]) => [k, `${v.in}/${v.out}`]))
    return {
      doubles, buried: Object.entries(buried).filter(([, b]) => b.n > 5).map(([id, b]) => `${id} ${b.n}s @${b.at}`),
      visitors: out.visitors,
      astray: out.astray, counts: last.counts, stories: out.stories, bad: [...out.bad], emotes: [...out.emotes], items: [...out.items], cat: out.cat, ms: out.each.sort((a, b) => a - b)[Math.floor(out.each.length / 4)], maxMs: out.maxMs, busy: 1 - out.free / out.n,
      buskerHit: out.buskerHit, farHit: out.farHit,
      overlap: Object.entries(out.overlap).filter(([, n]) => n > 4).map(([k, n]) => [k, n, out.overlapAt[k]]),
      ghosts: out.ghosts,
      people: Object.entries(seen).map(([id, s]) => ({ id, scripts: [...s.scripts], kinds: [...s.kinds], dist: Math.round(s.dist), worst: s.worst, worstIn: s.worstIn, worstDoing: s.worstDoing, script: s.last.script, status: s.last.status, needs: s.last.needs })),
      occupied: [...h.occupied], roles: Object.fromEntries([...h.sim.agents.values()].map((a) => [a.id, { role: a.person.role, roams: !!a.person.roams, queue: a.queue.length }])),
    }
  }, secs)

  console.log('scenes', JSON.stringify(r.counts))
  console.log('longest waits', r.people.filter((p) => p.worst > 40 && !['audience', 'life'].includes(p.worstIn)).sort((a, b) => b.worst - a.worst).slice(0, 6).map((p) => `${p.id} ${p.worstIn} ${p.worst}s ${p.worstDoing}`).join(' | '))
  if (args.verbose) for (const p of r.people) console.log(p.id.padEnd(18), String(p.dist).padStart(4) + 'm', `still ${p.worst}s`, p.scripts.join(','), `(${p.kinds})`, `| ${p.status}`)
  const n = (k) => r.counts[k] ?? 0
  for (const [k, min] of [['chat', 12], ['buy', 8], ['audience', 5], ['activity', 10], ['meeting', 4], ['greet', 3]]) check(`at least ${min} ${k} scenes`, n(k) >= min, `${n(k)}`)
  check('kids play (snowballs or tag)', n('snowballs') + n('tag') >= 2, `${n('snowballs')} + ${n('tag')}`)
  check('someone pets the cat', n('pet-cat') >= 1, `${n('pet-cat')}`)
  check('the cat gets about', r.cat > 40, `${r.cat.toFixed(0)} m`)
  check('friends go places together', n('invite') + n('strollTogether') >= 1, `${n('invite')} invites + ${n('strollTogether')} strolls`)
  check('skaters pair up or tumble on the ice', n('skatePair') + n('skateFall') >= 1, `${n('skatePair')} + ${n('skateFall')}`)
  check('people ride the rides', n('ride') >= 1, `${n('ride')}`)
  check('friends join groups of three', n('group3') >= 1, `${n('group3')}`)
  check('friends take a group photo by the big tree', n('groupPhoto') >= 1, `${n('groupPhoto')}`)
  check('walkers duck under awnings during heavy snow', n('shelterSnow') >= 1, `${n('shelterSnow')}`)
  check('people gather at the brazier cart to warm hands', n('brazierWarm') >= 1, `${n('brazierWarm')}`)
  check('visitors queue and bow at the shrine', n('shrineBow') >= 1, `${n('shrineBow')}`)
  check('audiences toss coins to performers', n('coinToss') >= 2, `${n('coinToss')}`)
  check('regulars cross strips between London and Tokyo', n('crossStrip') >= 1, `${n('crossStrip')}`)
  check('friends pair up for closing-time strolls', n('closingStroll') >= 1, `${n('closingStroll')}`)
  check('outdoor vendors tidy their counters at closing', n('tidyStall') >= 2, `${n('tidyStall')}`)
  const missingItems = ['cup', 'snack', 'omikuji', 'lantern'].filter((k) => !r.items.includes(k))
  check('NPCs hold cups, snacks, omikuji and lanterns', missingItems.length === 0, missingItems.length ? `missing: ${missingItems.join()}` : r.items.join(','))
  check('buskerPerformanceAt queries active performers and returns null far away', r.buskerHit?.active === true && r.buskerHit.weight > 0.5 && r.farHit === null, JSON.stringify({ buskerHit: r.buskerHit, farHit: r.farHit }))
  check('every story finishes', Object.keys(r.stories).length >= 3 && Object.values(r.stories).every((v) => v >= 3), JSON.stringify(r.stories))
  check('no spot is claimed by two people at once', r.doubles.length === 0, r.doubles.slice(0, 5).join(', '))
  check('no NaN positions or needs', r.bad.length === 0, r.bad.slice(0, 5).join())
  const idle = r.people.filter((p) => r.roles[p.id].roams && p.scripts.length < 2 && p.kinds.length < 2)
  check('everyone who can leave their spot does at least two kinds of thing', idle.length === 0, idle.map((p) => `${p.id}:${p.scripts}:${p.kinds}`).join(' '))
  const frozen = r.people.filter((p) => p.worst > 75 && !['audience', 'life'].includes(p.worstIn))
  check('nobody freezes mid-scene for more than 75 s', frozen.length === 0, frozen.map((p) => `${p.id} ${p.worstIn} ${p.worst}s ${p.worstDoing}`).join(' '))
  check('nobody is left behind in a ride queue', !r.ghosts, Object.entries(r.ghosts ?? {}).map(([k, t]) => `${k} t=${t}`).join(', '))
  check('people do not stand inside each other', r.overlap.length === 0, r.overlap.slice(0, 5).map(([k, v, at]) => `${k} ${v}s ${at}`).join(' '))
  const astray = Object.entries(r.astray).filter(([, s]) => s > 15)
  check('people with a fixed place go back to it', astray.length === 0, astray.map(([id, s]) => `${id} ${s}s`).join(' '))
  check('nobody stands inside a prop or wall', r.buried.length === 0, r.buried.slice(0, 8).join(' | '))
  check('people are busy with something 15-85 % of the time', r.busy > 0.15 && r.busy < 0.85, `${(r.busy * 100).toFixed(0)} %`)
  // the fast quarter: other work on the machine only ever adds time
  check('a market second costs < 60 ms (lower quartile)', r.ms < 60, `${r.ms.toFixed(1)} ms, worst ${r.maxMs.toFixed(0)} ms`)
  const V = r.visitors
  check('visitors exist', V.ids.length > 0, `${V.ids.length}${V.injected ? ' (injected for the test)' : ''}`)
  // stays are random, so a visitor can still be inside when the run ends: everyone must arrive, most must also leave
  const counts = Object.values(V.perVisitor).map((x) => x.split('/').map(Number))
  const left = counts.filter(([, l]) => l >= 1).length
  check('every visitor arrives, and most leave again', V.ids.length > 0 && counts.every(([a]) => a >= 1) && left >= counts.length * 0.7, JSON.stringify(V.perVisitor))
  const share = V.insideSum / Math.max(1, V.samples)
  // the test shortens the stays (50-100 s) but not the gaps between visits (120-360 s), so about 30 % is expected here
  check('about 15-75 % of visitors are inside at any time', share > 0.15 && share < 0.75, `${(share * 100).toFixed(0)} %`)
  check('visitors are never stuck on the way in or out', V.stuck < 8, `${V.stuck}s ${V.stuckWho ?? ''}`)
  check('no visitor strays outside the case while inside', V.outside === 0, `${V.outside}`)
  check('gone visitors hold no claims, queue places or scenes', V.leaks.length === 0, [...new Set(V.leaks)].join())
  check('no console errors or unreachable goals', logs.length === 0, [...new Set(logs)].slice(0, 8).join(' | '))
} finally {
  await browser.close()
  dev.stop()
}
process.exit(failed ? 1 : 0)
