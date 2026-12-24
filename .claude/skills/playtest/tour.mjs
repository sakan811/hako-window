// The guided tour (src/world/core/tour.ts, tourStops.ts): does it have a stop for every named area and every room, does it get to
// each of them by itself, and does it wait when the visitor takes the camera?
//   node .claude/skills/playtest/tour.mjs [--only pub,shrine] [--shots DIR] [--size 1280x720] [--part 1/2] [--url http://localhost:5173]
// Without --shots nothing is drawn and three pages share the work (about 2 min without a GPU). --only visits just those stops and
// skips the keys-and-waiting checks. --shots draws each stop and only visits (split the list with --part). Exits 1 on any failure.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { boot, ensureDev, openPage, parseArgs, waitFrames } from './harness.mjs'

const args = parseArgs()
const url = args.url ?? 'http://localhost:5173'
const dev = await ensureDev(url)
const shots = typeof args.shots === 'string' ? args.shots : null
if (shots) mkdirSync(shots, { recursive: true })
const [width, height] = (args.size ?? '1280x720').split('x').map(Number)
let todo = null
let failed = 0
const report = (ok, text) => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`)
}

/** Every area and room has a stop; ids are unique; a district's stops stand together. */
async function coverage(page) {
  const r = await page.evaluate(async () => {
    const { LAYOUT } = await import('/src/world/core/layout.ts')
    const { INTERIORS } = await import('/src/world/core/interiors.ts')
    const { SECTIONS } = await import('/src/world/core/sections.ts')
    const t = window.__hako.tour
    const kebab = (id) => id.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)
    const seen = new Set(t.stops.filter((s) => s.section && !s.room).map((s) => t.regionOf(s)))
    // a stop may also cover an area by its id (the whole district) or by being the room itself (market-hall)
    const named = new Set(t.stops.flatMap((s) => (s.room ? [kebab(s.room)] : [s.id])))
    const rooms = new Set(t.stops.map((s) => s.room))
    const ids = t.stops.map((s) => s.id)
    return {
      areas: LAYOUT.regions.filter((g) => !seen.has(g.name) && !named.has(g.id)).map((g) => g.name),
      rooms: Object.values(INTERIORS).map((d) => d.id).filter((id) => !rooms.has(id)),
      sections: SECTIONS.map((s) => s.id).filter((id) => t.chapters.filter((c) => c.section === id).length !== 1),
      twice: ids.filter((id, i) => ids.indexOf(id) !== i),
    }
  })
  report(!r.areas.length, `every named area has a stop ${r.areas.join(', ')}`)
  report(!r.rooms.length, `every room has a stop ${r.rooms.join(', ')}`)
  report(!r.sections.length, `every district is one chapter ${r.sections.join(', ')}`)
  report(!r.twice.length, `stop ids are unique ${r.twice.join(', ')}`)
}

const until = (page, fn, arg, timeout = 40000) => page.waitForFunction(fn, arg, { timeout, polling: 50 }).then(() => true).catch(() => false)

/** It goes on by itself, waits for a visitor who takes the camera, and comes back. */
async function behaviour(page) {
  const start = (id) => page.evaluate((id) => { const t = window.__hako.tour; t.start(t.stops.findIndex((s) => s.id === id)) }, id)
  const at = (id) => until(page, (id) => { const t = window.__hako.tour; const s = t.state(); return t.stops[s.index].id === id && s.step === 'there' }, id, 60000)
  const mode = (m) => until(page, (m) => window.__hako.tour.state().mode === m, m, 5000)
  await start('welcome')
  report((await at('hall')) && (await at('tree-plaza')), 'goes on by itself: whole case, district, next stop')
  await page.keyboard.press('Space')
  report(await mode('paused'), 'Space pauses')
  await page.keyboard.press('Space')
  report(await mode('playing'), 'Space plays on')
  await page.keyboard.press(']')
  report(await at('statue-walk'), '] goes to the next stop')
  await page.keyboard.press('[')
  report(await at('tree-plaza'), '[ goes back one')
  await page.mouse.move(width / 2, height / 3)
  await page.mouse.down()
  await page.mouse.move(width / 2 + 120, height / 3 + 40, { steps: 5 })
  await page.mouse.up()
  report(await mode('away'), 'dragging the view leaves the tour waiting')
  await page.keyboard.press('t')
  report((await mode('playing')) && (await at('tree-plaza')), 'T comes back to the same stop')
  await page.keyboard.press('p')
  await waitFrames(page, 2)
  await page.keyboard.press('Escape')
  await waitFrames(page, 2)
  report(await mode('playing'), 'Esc in photo mode leaves the photo, not the tour')
  await page.keyboard.press('q')
  report(await mode('away'), 'a camera key leaves the tour waiting')
  await start('in-marketHall')
  report((await at('in-marketHall')) && (await at('london')), 'goes from a room to the next district')
  await page.keyboard.press('Escape')
  report((await mode('off')) && (await page.evaluate(() => window.__hako.rabbit.section)) === 'london', 'Esc ends it and stays in the district')
  await start('farewell')
  report((await at('farewell')) && (await until(page, () => window.__hako.tour.state().mode === 'off')) && (await page.evaluate(() => window.__hako.tour.state().index)) === 0, 'ends after the last stop')
}

async function worker(n) {
  const { browser, page } = await openPage({ width, height, draw: !!shots })
  const errors = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(String(e)))
  try {
    await boot(page, url, 3)
    if (n === 0 && !shots) await coverage(page)
    if (n === 0 && !shots && !args.only) return await behaviour(page)
    if (!todo) {
      const [k, of] = (args.part ?? '1/1').split('/').map(Number)
      const all = await page.evaluate(() => window.__hako.tour.stops.map((s) => s.id))
      todo ??= all.filter((id) => !args.only || args.only.split(',').includes(id))
      const size = Math.ceil(todo.length / of)
      todo = todo.slice((k - 1) * size, k * size)
    }
    for (let id = todo.shift(); id; id = todo.shift()) {
      const t0 = Date.now()
      const i = await page.evaluate((id) => { const t = window.__hako.tour; const i = t.stops.findIndex((s) => s.id === id); t.start(i); return i }, id)
      // there, on the right layer, and the camera has arrived
      const ok = await until(page, ([i, arrive]) => {
        const h = window.__hako
        const s = h.tour.stops[i]
        const now = h.tour.state()
        return now.index === i && now.mode === 'playing' && now.step === 'there' && h.rabbit.section === s.section && h.rabbit.id === (s.room ?? '') && !(arrive && h.store.getState().glideTarget)
      }, [i, !shots], shots ? 120000 : 30000)
      const s = ok ? '' : JSON.stringify(await page.evaluate(() => ({ ...window.__hako.tour.state(), section: window.__hako.rabbit.section, room: window.__hako.rabbit.id, phase: window.__hako.rabbit.phase })))
      report(ok && !errors.length, `${id} ${((Date.now() - t0) / 1000).toFixed(0)} s ${s} ${errors.splice(0).join(' | ')}`)
      if (shots) {
        await page.evaluate(() => { window.__hako.tour.toggle(); window.__hako.tour.snap() })
        await waitFrames(page, 3)
        await page.screenshot({ path: join(shots, `${String(i).padStart(2, '0')}-${id}.png`), timeout: 180000 })
      }
    }
  } finally {
    await browser.close()
  }
}

try {
  await Promise.all(Array.from({ length: shots ? 1 : args.only ? 1 : 3 }, (_, n) => worker(n)))
} finally {
  dev.stop()
}
console.log(failed ? `${failed} failed` : 'all good')
process.exit(failed ? 1 : 0)
