// People-simulation test: boots the app, stops drawing, fast-forwards the market and checks what people actually did.
//   node .claude/skills/playtest/sim.mjs [--secs 540] [--url http://localhost:5173] [--verbose]
// 540 s is two evenings (3 phases of 90 s each). Exits 1 on any failure.
import { boot, ensureDev, openPage, parseArgs, pauseRendering, waitFrames } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173'
const secs = Number(args.secs ?? 540)
const dev = await ensureDev(url)
const { browser, page } = await openPage({ width: 320, height: 200 })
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
  await waitFrames(page, 2)
  await pauseRendering(page, true)
  const r = await page.evaluate((total) => {
    const h = window.__hako
    const seen = {} // id -> { scripts, dist, stuck, last }
    const out = { bad: new Set(), overlap: {}, partners: {}, stories: {}, items: new Set(), emotes: new Set(), maxMs: 0, ms: 0, cat: 0, steps: 0, unused: 0, free: 0, n: 0 }
    let pc = { x: h.cat.x, z: h.cat.z }
    for (let t = 0; t < total; t += 1) {
      const t0 = performance.now()
      const rep = h.ff(1)
      const ms = performance.now() - t0
      out.ms += ms
      out.maxMs = Math.max(out.maxMs, ms)
      for (const [k, v] of Object.entries(rep.stories)) out.stories[k] = Math.max(out.stories[k] ?? 0, v)
      out.cat += Math.hypot(h.cat.x - pc.x, h.cat.z - pc.z)
      pc = { x: h.cat.x, z: h.cat.z }
      for (const p of rep.people) {
        const s = (seen[p.id] ??= { scripts: new Set(), dist: 0, same: 0, worst: 0, last: p })
        out.n++
        if (p.script === 'life') out.free++
        else s.scripts.add(p.script)
        if (p.emote) out.emotes.add(p.emote)
        if (p.held) out.items.add(p.held)
        const d = Math.hypot(p.x - s.last.x, p.z - s.last.z)
        s.dist += d
        s.same = p.script !== 'life' && p.script === s.last.script && p.status === s.last.status && d < 0.02 ? s.same + 1 : 0
        s.worst = Math.max(s.worst, s.same)
        s.last = p
        for (const k of ['x', 'z', ...Object.keys(p.needs)]) if (!Number.isFinite(p[k] ?? p.needs[k])) out.bad.add(`${p.id}.${k}`)
      }
      for (let i = 0; i < rep.people.length; i++) for (let j = i + 1; j < rep.people.length; j++) {
        const a = rep.people[i], b = rep.people[j]
        if (Math.hypot(a.x - b.x, a.z - b.z) < 0.35) out.overlap[`${a.id}+${b.id}`] = (out.overlap[`${a.id}+${b.id}`] ?? 0) + 1
      }
    }
    const last = h.simReport()
    return {
      counts: last.counts, stories: out.stories, bad: [...out.bad], emotes: [...out.emotes], items: [...out.items], cat: out.cat, ms: out.ms, maxMs: out.maxMs, busy: 1 - out.free / out.n,
      overlap: Object.entries(out.overlap).filter(([, n]) => n > 4),
      people: Object.entries(seen).map(([id, s]) => ({ id, scripts: [...s.scripts], dist: Math.round(s.dist), worst: s.worst, script: s.last.script, status: s.last.status, needs: s.last.needs })),
      occupied: [...h.occupied], roles: Object.fromEntries([...h.sim.agents.values()].map((a) => [a.id, { role: a.person.role, roams: !!a.person.roams, queue: a.queue.length }])),
    }
  }, secs)

  console.log('scenes', JSON.stringify(r.counts))
  if (args.verbose) for (const p of r.people) console.log(p.id.padEnd(18), String(p.dist).padStart(4) + 'm', `still ${p.worst}s`, p.scripts.join(','), `| ${p.status}`)
  const n = (k) => r.counts[k] ?? 0
  for (const [k, min] of [['chat', 12], ['buy', 8], ['audience', 5], ['activity', 10], ['meeting', 4], ['greet', 3]]) check(`at least ${min} ${k} scenes`, n(k) >= min, `${n(k)}`)
  check('kids play (snowballs or tag)', n('snowballs') + n('tag') >= 2, `${n('snowballs')} + ${n('tag')}`)
  check('someone pets the cat', n('pet-cat') >= 1, `${n('pet-cat')}`)
  check('the cat gets about', r.cat > 40, `${r.cat.toFixed(0)} m`)
  check('friends go places together', n('invite') >= 1, `${n('invite')}`)
  check('skaters pair up or tumble on the ice', n('skatePair') + n('skateFall') >= 1, `${n('skatePair')} + ${n('skateFall')}`)
  check('people ride the rides', n('ride') >= 1, `${n('ride')}`)
  check('friends join groups of three', n('group3') >= 1, `${n('group3')}`)
  check('every story finishes', Object.keys(r.stories).length >= 3 && Object.values(r.stories).every((v) => v >= 3), JSON.stringify(r.stories))
  check('no NaN positions or needs', r.bad.length === 0, r.bad.slice(0, 5).join())
  const idle = r.people.filter((p) => r.roles[p.id].roams && p.scripts.length < 2)
  check('everyone who can leave their spot does at least two kinds of thing', idle.length === 0, idle.map((p) => `${p.id}:${p.scripts}`).join(' '))
  const frozen = r.people.filter((p) => p.worst > 75 && !['audience', 'life'].includes(p.script))
  check('nobody freezes mid-scene for more than 75 s', frozen.length === 0, frozen.map((p) => `${p.id} ${p.script} ${p.worst}s`).join(' '))
  check('people do not stand inside each other', r.overlap.length === 0, r.overlap.slice(0, 5).map(([k, v]) => `${k} ${v}s`).join(' '))
  check('people are busy with something 15-85 % of the time', r.busy > 0.15 && r.busy < 0.85, `${(r.busy * 100).toFixed(0)} %`)
  check('a market second costs < 60 ms on average', r.ms / secs < 60, `${(r.ms / secs).toFixed(1)} ms, worst ${r.maxMs.toFixed(0)} ms`)
  check('no console errors or unreachable goals', logs.length === 0, [...new Set(logs)].slice(0, 8).join(' | '))
} finally {
  await browser.close()
  dev.stop()
}
process.exit(failed ? 1 : 0)
