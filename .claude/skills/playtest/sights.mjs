// Every sight (src/world/core/sights.ts), picked as the settings panel does: does the camera get there, does it begin, does a procession get all the way round, and do people look up at the ones overhead?
//   node .claude/skills/playtest/sights.mjs [--only clock,pub] [--shots DIR] [--section prague] [--frames 10] [--url http://localhost:5173]
// Without --shots nothing is drawn and four pages share the list (about a minute). With it one page draws each sight.
// --section starts there instead of on the overview (for the ones overhead). Exits 1 on any failure.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { boot, ensureDev, goTo, openPage, parseArgs, waitFrames } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173'
const dev = await ensureDev(url)
const shots = typeof args.shots === 'string' ? args.shots : null
if (shots) mkdirSync(shots, { recursive: true })
let todo = null
let failed = 0

async function worker() {
  const { browser, page } = await openPage({ width: 1100, height: 700, draw: !!shots })
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  try {
    await boot(page, url, 3)
    if (args.section) await goTo(page, args.section)
    const all = await page.evaluate(() => window.__hako.sights.map((s) => s.id))
    todo ??= all.filter((id) => !args.only || args.only.split(',').includes(id))
    for (let id = todo.shift(); id; id = todo.shift()) {
      const t0 = Date.now()
      const r = await page.evaluate(async ([id, limit, pictures]) => {
        const h = window.__hako
        const { cue } = await import('/src/world/sim/cues.ts')
        const { skySignals, suits } = await import('/src/world/core/sights.ts')
        const { eventSignals } = await import('/src/world/core/events.ts')
        const s = h.sights.find((x) => x.id === id)
        const mark = () => JSON.stringify([cue.seq, skySignals, eventSignals.sleigh, eventSignals.fireworks, eventSignals.lanterns])
        const before = mark()
        h.store.getState().setEventWhisper(null)
        h.playSight(id)
        const until = performance.now() + limit
        const begun = () => (s.scene ? cue.lead !== '' && mark() !== before : s.id === 'bells' ? h.store.getState().eventWhisper?.id === 'hall-bell' : mark() !== before)
        while (performance.now() < until && !(h.rabbit.phase === 'steady' && begun())) await new Promise((r) => setTimeout(r, 50))
        const cast = () => (s.scene ? (h.sim.agents.get(cue.lead)?.script?.cast.length ?? 0) : null)
        // a procession must get all the way round, and people must notice what passes overhead
        let done = true
        const n = cast()
        if (!pictures && s.scene?.kind === 'procession') {
          const was = h.sim.counts[s.scene.id] ?? 0
          for (let i = 0; i < 12 && (h.sim.counts[s.scene.id] ?? 0) === was; i++) h.ff(10)
          done = (h.sim.counts[s.scene.id] ?? 0) > was
        } else if (!pictures && s.look) {
          const was = h.sim.counts.gazeUp ?? 0
          h.ff(Math.min(s.secs, 26))
          done = (h.sim.counts.gazeUp ?? 0) > was
        }
        return { done, begun: begun(), cast: n, room: h.rabbit.id === (s.place?.room ?? ''), section: h.rabbit.section, hour: suits(s), whisper: !!h.store.getState().eventWhisper }
      }, [id, shots ? 120000 : 40000, !!shots])
      const need = r.cast === null ? true : r.cast >= 1
      const ok = r.begun && r.done && need && r.room && r.hour && r.whisper && errors.length === 0
      if (!ok) failed++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${id}: ${r.section || 'overview'}${r.cast === null ? '' : `, ${r.cast} people`}, ${((Date.now() - t0) / 1000).toFixed(0)} s${ok ? '' : ` ${JSON.stringify(r)} ${errors.splice(0).join(' | ')}`}`)
      if (shots) {
        // drawn headless frames are slow: pin what is in the sky halfway, and give the people time to come together
        await page.evaluate(() => { window.__hako.holdEvents({ sight: 0.45, fireworks: 4, lanterns: 14 }); window.__hako.ff(17) })
        await waitFrames(page, Number(args.frames ?? 10))
        await page.screenshot({ path: join(shots, `${id}.png`), timeout: 180000 })
        await page.evaluate(() => window.__hako.holdEvents(null))
      }
    }
  } finally {
    await browser.close()
  }
}
await Promise.all(Array.from({ length: shots ? 1 : 4 }, worker))
dev.stop()
process.exit(failed ? 1 : 0)
