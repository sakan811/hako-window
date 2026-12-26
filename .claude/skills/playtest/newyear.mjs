// The two midnights that come once a year, on a faked visitor's clock: which nights are counted down, which one rings for
// Christmas, what New Year's midnight sets off, and which New Year events may come up by themselves when. Draws nothing;
// the cases run side by side, about two minutes.
//
//   node .claude/skills/playtest/newyear.mjs [--url URL] [--only <part of a case name>]
import { boot, ensureDev, goTo, openPage, parseArgs } from './harness.mjs'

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
  { name: "New Year's Eve by day shows the local time", at: [2026, 11, 31, 14, 0, 0], secs: 2, counts: false, beat: '', hour: 14, up: [] },
  { name: "New Year's Eve, evening events", at: [2026, 11, 31, 20, 0, 0], secs: 2, counts: false, beat: '', hour: 20, up: ['reveillon', 'soba', 'resolutions'] },
  { name: 'the small hours of the 31st', at: [2026, 11, 31, 0, 30, 0], secs: 2, counts: false, beat: '', hour: 0.5, up: [] },
  { name: "New Year's Day, just after midnight", at: [2027, 0, 1, 0, 30, 0], secs: 2, counts: false, beat: '', hour: 0.5, up: ['tower-midnight', 'temple-bell', 'first-shrine', 'clock-midnight', 'first-waltz'] },
  { name: "New Year's Day, noon", at: [2027, 0, 1, 12, 0, 0], secs: 2, counts: false, beat: '', hour: 12, up: ['lucky-pigs', 'new-year-parade', 'first-shrine'] },
  { name: "New Year's Day, evening", at: [2027, 0, 1, 23, 30, 0], secs: 2, counts: false, beat: '', hour: 23.5, up: [] },
  { name: 'an ordinary evening', at: [2026, 11, 28, 20, 0, 0], secs: 2, counts: false, beat: '', hour: 20, up: [] },
  { name: 'an ordinary day, the countdown picked in the guide', at: [2026, 11, 28, 14, 0, 0], secs: 28, pick: 'Midnight', counts: true, beat: 'new-year' },
  { name: 'an ordinary day, the last evening picked', at: [2026, 11, 28, 14, 0, 0], secs: 2, pick: 'The last evening', counts: false, beat: '', hour: 20, up: ['reveillon', 'soba', 'resolutions'] },
  { name: 'the last evening picked, then the clock moved', at: [2026, 11, 28, 14, 0, 0], secs: 2, pick: 'The last evening', move: 21, counts: false, beat: '', hour: 21, up: [] },
  { name: "New Year's Day, an event picked: it is over on the 2nd", at: [2027, 0, 1, 10, 0, 0], secs: 2, pick: 'First shrine visit', counts: false, beat: '', hour: 10, over: [2027, 0, 2, 12] },
  { name: 'midnight in London', at: [2026, 11, 31, 23, 59, 52], secs: 40, section: 'london', counts: true, beat: 'new-year', sees: 'tower-midnight', from: 0 },
  // not before Auld Lang Syne is over
  { name: 'midnight in Vienna', at: [2026, 11, 31, 23, 59, 52], secs: 66, section: 'vienna', counts: true, beat: 'new-year', sees: 'first-waltz', from: 36 },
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
      if (c.section) await goTo(page, c.section)
      await page.evaluate(() => {
        const s = window.__hako.store
        window.__seen = { counted: [], beats: [], at: {}, cards: new Set() }
        s.subscribe((n, p) => {
          if (n.countdown !== p.countdown) window.__seen.counted.push(n.countdown)
          if (n.eventWhisper && n.eventWhisper !== p.eventWhisper) { window.__seen.beats.push(n.eventWhisper.id); window.__seen.at[n.eventWhisper.id] ??= Date.now() }
        })
        window.__card = setInterval(() => { const el = document.querySelector('.hud-countdown'); if (el) window.__seen.cards.add(el.textContent) }, 100)
        window.__go()
      })
      if (c.pick) {
        // as a visitor does it, with New Year mode off
        const press = (sel, text) => page.evaluate(([q, t]) => [...document.querySelectorAll(q)].find((b) => b.textContent.trim().startsWith(t)).click(), [sel, text])
        await press('.hud-pamphlet-toggle', ''); await page.waitForSelector('.hud-pamphlet')
        await press('.hud-pamphlet .hud-seg-btn', 'Events'); await page.waitForSelector('.hud-filter-pill')
        await press('.hud-filter-pill', 'New Year'); await page.waitForTimeout(150)
        await press('.hud-sights .hud-dir-item', c.pick)
      }
      if (c.move !== undefined) await page.evaluate(async (h) => (await import('/src/world/core/daycycle.ts')).setDayHour(h), c.move)
      await page.waitForTimeout(c.secs * 1000)
      const r = await page.evaluate(async (over) => ({ over: !over || !(await import('/src/world/core/newYear.ts')).isNewYear(new Date(...over)), up: await import('/src/world/core/sights.ts').then((m) => m.SIGHTS.filter((x) => x.newYear && m.comesUp(x)).map((x) => x.id)), hour: (await import('/src/world/core/daycycle.ts')).dayHours(), ...window.__seen, cards: [...window.__seen.cards], gazers: window.__hako.sim.counts.gazeUp ?? 0, clock: document.querySelector('.hud-phase')?.textContent ?? '', phase: window.__hako.phase() }), c.over ?? null)
      const nums = r.counted.filter((n) => n > 0)
      // every second once, in order, then the greeting, then nothing
      const whole = nums.every((n, i) => i === 0 || n === nums[i - 1] - 1) && nums.at(-1) === 1 && r.counted.includes(0) && r.counted.at(-1) === null
      const beat = r.beats.find((b) => b === 'new-year' || b === 'midnight') ?? ''
      const time = c.hour === undefined || Math.abs(r.hour - c.hour) < 0.05
      const events = !c.up || r.up.join() === c.up.join()
      // seconds from midnight to the district's own event
      const own = c.sees ? (r.at[c.sees] - r.at['new-year']) / 1000 : null
      const ok = r.over && (own === null || own >= c.from) && (c.counts ? whole : r.counted.length === 0) && beat === c.beat && time && events && errors.length === 0
      if (!ok) bad++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${c.name}: ${nums.length ? `counted ${nums[0]}..${nums.at(-1)}` : 'no countdown'}, ${beat || 'no midnight'}${c.up ? `, may come up: ${r.up.join(' ') || 'none'}` : ''}${c.counts ? `, ${r.gazers} looked up, phase ${r.phase.phase} at ${Math.round(r.phase.secs)} s, last card "${r.cards.at(-1)}"` : ''}${own === null ? '' : `, ${c.sees} ${own.toFixed(0)} s after midnight`}${ok ? '' : ` ${JSON.stringify({ counted: r.counted, beats: r.beats, hour: r.hour, up: r.up, errors })}`}`)
      await browser.close()
    }
  }
  await Promise.all(Array.from({ length: LANES }, lane))
} finally {
  dev.stop()
}
console.log(bad ? `${bad} of ${CASES.length} failed` : `all ${CASES.length} passed`)
process.exit(bad ? 1 : 0)
