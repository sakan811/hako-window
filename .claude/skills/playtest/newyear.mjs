// The two midnights that come once a year, on a faked visitor's clock: which nights are counted down, which one rings for
// Christmas, and what New Year's midnight sets off. Draws nothing;
// the cases run side by side, about a minute and a half.
//
//   node .claude/skills/playtest/newyear.mjs [--url URL] [--only <part of a case name>]
import { boot, ensureDev, openPage, parseArgs } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173/'
/** Local time the page starts at, [year, month 0..11, day, h, m, s]; `on`: the mode kept from an earlier visit. */
const CASES = [
  { name: "New Year's Eve, the whole minute", at: [2026, 11, 31, 23, 58, 57], secs: 76, counts: true, beat: 'new-year' },
  { name: "New Year's Eve, a late arrival", at: [2026, 11, 31, 23, 59, 40], secs: 33, counts: true, beat: 'new-year' },
  { name: 'the night before', at: [2026, 11, 30, 23, 59, 48], secs: 25, counts: false, beat: '' },
  { name: 'the night after', at: [2027, 0, 1, 23, 59, 48], secs: 25, counts: false, beat: '' },
  { name: 'Christmas Eve', at: [2026, 11, 24, 23, 59, 48], secs: 25, counts: false, beat: 'midnight' },
  { name: 'June, switched on', at: [2026, 5, 10, 23, 59, 48], secs: 25, on: 'newYearMode', counts: true, beat: 'new-year' },
  { name: "New Year's Eve, Christmas mode left on", at: [2026, 11, 31, 23, 59, 48], secs: 25, on: 'christmasMode', counts: true, beat: 'new-year' },
  { name: 'Christmas Eve, New Year mode left on', at: [2026, 11, 24, 23, 59, 48], secs: 25, on: 'newYearMode', counts: false, beat: 'midnight' },
  { name: "New Year's Eve by day waits at dusk", at: [2026, 11, 31, 14, 0, 0], secs: 3, counts: false, beat: '', dusk: true },
].filter((c) => !args.only || c.name.includes(args.only))

const dev = await ensureDev(url)
let bad = 0
/** Cases at a time: each is a browser of its own, waiting on the clock most of the time. */
const LANES = 3
const queue = [...CASES]
try {
  const lane = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      const { browser, page } = await openPage({ draw: false })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript(({ at, on }) => {
        const Real = Date
        const start = new Real(...at).getTime()
        // the clock stands at the start until the market is up (__go), so a slow boot costs none of it
        let base = null
        const now = () => (base === null ? start : start + Real.now() - base)
        window.__go = () => { base = Real.now() }
        window.Date = class extends Real {
          constructor(...a) { if (a.length) super(...a); else super(now()) }
          static now() { return now() }
        }
        if (on) localStorage.setItem('hako-window.settings.v1', JSON.stringify({ [on]: 'on' }))
      }, c)
      await boot(page, url, 4)
      await page.evaluate(() => {
        const s = window.__hako.store
        window.__seen = { counted: [], beats: [], cards: new Set() }
        s.subscribe((n, p) => {
          if (n.countdown !== p.countdown) window.__seen.counted.push(n.countdown)
          if (n.eventWhisper && n.eventWhisper !== p.eventWhisper) window.__seen.beats.push(n.eventWhisper.id)
        })
        window.__card = setInterval(() => { const el = document.querySelector('.hud-countdown'); if (el) window.__seen.cards.add(el.textContent) }, 100)
        window.__go()
      })
      await page.waitForTimeout(c.secs * 1000)
      const r = await page.evaluate(() => ({ ...window.__seen, cards: [...window.__seen.cards], gazers: window.__hako.sim.counts.gazeUp ?? 0, clock: document.querySelector('.hud-phase')?.textContent ?? '', phase: window.__hako.phase(), day: window.__hako.dayAt() }))
      const nums = r.counted.filter((n) => n > 0)
      // every second once, in order, then the greeting, then nothing
      const whole = nums.every((n, i) => i === 0 || n === nums[i - 1] - 1) && nums.at(-1) === 1 && r.counted.includes(0) && r.counted.at(-1) === null
      const beat = r.beats.find((b) => b === 'new-year' || b === 'midnight') ?? ''
      const dusk = !c.dusk || r.day < 1 / 6
      const ok = (c.counts ? whole : r.counted.length === 0) && beat === c.beat && dusk && errors.length === 0
      if (!ok) bad++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name}: ${nums.length ? `counted ${nums[0]}..${nums.at(-1)}` : 'no countdown'}, ${beat || 'no midnight'}${c.counts ? `, ${r.gazers} looked up, phase ${r.phase.phase} at ${Math.round(r.phase.secs)} s, last card "${r.cards.at(-1)}"` : ''}${ok ? '' : ` ${JSON.stringify({ counted: r.counted, beats: r.beats, day: r.day, errors })}`}`)
      await browser.close()
    }
  }
  await Promise.all(Array.from({ length: LANES }, lane))
} finally {
  dev.stop()
}
console.log(bad ? `${bad} of ${CASES.length} failed` : `all ${CASES.length} passed`)
process.exit(bad ? 1 : 0)
