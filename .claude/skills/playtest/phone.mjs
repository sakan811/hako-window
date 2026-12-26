// Phone UX playtest: the touch HUD on emulated phones (real touch events through CDP), portrait and landscape.
//   node .claude/skills/playtest/phone.mjs [--only p375,l844] [--out DIR] [--url URL] [--keep-dev] [--no-shots]
// Per device: walks the gesture card, dock sheets, following, view pad, camera gestures and photo mode, and audits each
// screen for touch targets under 44 px, covered / off-screen / overlapping controls and clipped text. Exit 1 on any.
// --no-shots paints nothing and saves no pictures: the same steps and audits, much faster without a GPU.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ensureDev, goTo, launchBrowser, noDraw, parseArgs, timer, waitFrames } from './harness.mjs'

const DEVICES = {
  p320: [320, 568], p360: [360, 640], p375: [375, 667], p390: [390, 844], p430: [430, 932],
  l667: [667, 375], l844: [844, 390],
}
const args = parseArgs()
const url = args.url || 'http://localhost:5173'
const out = resolve(args.out || '/tmp/hako-phone')
const only = typeof args.only === 'string' ? args.only.split(',') : Object.keys(DEVICES)
const unknown = only.filter((n) => !DEVICES[n])
if (unknown.length) throw new Error(`unknown device ${unknown}; have ${Object.keys(DEVICES)}`)
mkdirSync(out, { recursive: true })

const log = timer()
const dev = await ensureDev(url, { keep: Boolean(args['keep-dev']) })
const browser = await launchBrowser()
const report = {}

/** Layout audit of whatever HUD is on screen now (runs in the page). */
function auditHud() {
  const found = []
  const vw = innerWidth
  const vh = innerHeight
  const vis = (e) => {
    const s = getComputedStyle(e)
    const b = e.getBoundingClientRect()
    return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05
  }
  const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).toString().trim().replace(/\s+/g, ' ').slice(0, 40)
  const outside = (b) => b.left < -1 || b.top < -1 || b.right > vw + 1 || b.bottom > vh + 1
  const scroller = (e) => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p)
      if (/(auto|scroll)/.test(s.overflowY + s.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p
    }
    return null
  }
  // with a sheet up, only the sheet is meant to be usable
  const sheet = document.querySelector('.hud-sheet')
  for (const e of document.querySelectorAll('button, input, [role=tab], a')) {
    if (!vis(e) || (sheet && !sheet.contains(e))) continue
    const b = e.getBoundingClientRect()
    if (b.width < 43.5 || b.height < 43.5) found.push(`small target ${Math.round(b.width)}x${Math.round(b.height)}: ${label(e)}`)
    const sc = scroller(e)
    if (!sc && outside(b)) found.push(`off screen: ${label(e)}`)
    const clip = sc ? sc.getBoundingClientRect() : { left: 0, top: 0, right: vw, bottom: vh }
    const cx = b.left + b.width / 2
    const cy = b.top + b.height / 2
    if (cx < Math.max(0, clip.left) || cx > Math.min(vw - 1, clip.right) || cy < Math.max(0, clip.top) || cy > Math.min(vh - 1, clip.bottom)) continue
    const hit = document.elementFromPoint(cx, cy)
    if (hit && !e.contains(hit) && !hit.contains(e)) found.push(`covered: ${label(e)} by ${hit.className || hit.tagName}`)
  }
  for (const e of document.querySelectorAll('.hud *, [role=toolbar] *')) {
    if (!vis(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue
    const s = getComputedStyle(e)
    if (parseFloat(s.fontSize) < 12) found.push(`tiny text ${s.fontSize}: ${label(e)}`)
    if (e.scrollWidth > e.clientWidth + 1 && (s.overflow === 'hidden' || s.textOverflow === 'ellipsis') && !e.classList.contains('sr-only')) found.push(`clipped text: ${label(e)}`)
  }
  for (const e of document.querySelectorAll('.hud-sheet .hud-pamphlet-body, .hud-sheet .hud-settings, .hud-sheet .hud-postcard-tray')) {
    if (vis(e) && getComputedStyle(e).overflowY === 'auto' && e.clientHeight < 140) found.push(`cramped scroll area ${e.clientHeight}px: ${e.className}`)
  }
  const cards = [...document.querySelectorAll('.hud-title, .hud-whisper, .hud-sound, .hud-dock, .hud-fabs, .hud-viewpad, .hud-back, .hud-inside, .hud-caption, .hud-coach')].filter(vis)
  if (!sheet) {
    for (let i = 0; i < cards.length; i++) {
      const a = cards[i].getBoundingClientRect()
      if (outside(a)) found.push(`card off screen: ${cards[i].className}`)
      for (let j = i + 1; j < cards.length; j++) {
        const b = cards[j].getBoundingClientRect()
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (w > 2 && h > 2) found.push(`overlap ${Math.round(w)}x${Math.round(h)}: ${cards[i].className} / ${cards[j].className}`)
      }
    }
  }
  if (document.documentElement.scrollWidth > vw || document.documentElement.scrollHeight > vh) found.push('page scrolls')
  return [...new Set(found)]
}

async function runDevice(name, [width, height]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const r = { size: `${width}x${height}`, steps: {}, issues: [], errors: [], shares: [] }
  page.on('pageerror', (e) => r.errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') r.errors.push(m.text().slice(0, 200)) })
  // render scale 1x for speed; a stand-in share sheet, since touch devices save photos through navigator.share
  await page.addInitScript(() => {
    try { localStorage.setItem('hako-window.settings.v1', JSON.stringify({ volume: 0, resolution: 1 })) } catch { /* ignore */ }
    window.__shares = []
    navigator.canShare = () => true
    navigator.share = async ({ files }) => { window.__shares.push(`${files[0].type} ${files[0].size}`) }
  })
  if (args['no-shots']) await noDraw(page)
  const cdp = await ctx.newCDPSession(page)
  const frames = async (n) => {
    await waitFrames(page, n)
    await page.waitForTimeout(350)
  }
  const cam = () => page.evaluate(() => ({ ...window.__hako.debug.camera, watching: window.__hako.store.getState().watching }))
  const shot = async (s) => args['no-shots'] || page.screenshot({ path: join(out, `${name}-${s}.png`), timeout: 120000 })
  const audit = async (at) => {
    // whoever is followed may walk into a building just then: the loading card covers the HUD until the room is there
    await page.waitForFunction(() => window.__hako.rabbit.phase === 'steady' && !document.querySelector('.rabbit-veil.is-closed'), null, { timeout: 30000 })
    r.issues.push(...(await page.evaluate(auditHud)).map((f) => `${at}: ${f}`))
  }
  const check = (ok, message) => { if (!ok) throw new Error(message) }
  const step = async (label, fn) => {
    try {
      await fn()
      r.steps[label] = 'ok'
    } catch (e) {
      r.steps[label] = `FAIL ${String(e.message).split('\n').slice(0, 3).join(' | ').slice(0, 300)}`
      await shot(`fail-${label.replace(/\W+/g, '-')}`).catch(() => {})
    }
  }
  const tap = (selector) => page.locator(selector).first().tap({ timeout: 30000 })
  const openSheet = async (selector) => { await tap(selector); await page.waitForTimeout(500) }
  const closed = async () => { await page.waitForTimeout(300); check(!(await page.locator('.hud-sheet').count()), 'sheet still open') }
  const closeSheet = async () => { await tap('.hud-sheet .hud-close-btn'); await closed() }

  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  const gesture = async (from, to, n = 12) => {
    await touch('touchStart', from)
    for (let i = 1; i <= n; i++) {
      await touch('touchMove', from.map(([x, y], k) => [x + ((to[k][0] - x) * i) / n, y + ((to[k][1] - y) * i) / n]))
      await page.waitForTimeout(25)
    }
    await touch('touchEnd', [])
    await frames(8)
  }
  const look = async (x, z, zoom, yaw) => { await page.evaluate((a) => window.__hako.look(...a), [x, z, zoom, yaw]); await frames(5) }
  // a whisper card that has just come up takes the finger that lands on it: put it away before touching the model
  const clearWhisper = async () => {
    await page.evaluate(() => document.querySelector('.hud-whisper .hud-close-btn')?.click())
    await page.waitForTimeout(300)
  }
  // people and the camera gestures belong to a district: on the hub nobody is drawn and a tap opens a district
  const reset = async () => { await goTo(page, 'hall'); await look(0, 8, 24, Math.PI / 4) }

  await page.goto(url)
  await page.waitForFunction(() => window.__hako?.debug?.frames > 2, null, { timeout: 180000, polling: 200 })
  await page.waitForTimeout(1200)

  await step('gesture card', async () => {
    await shot('01-first'); await audit('first load')
    if (await page.locator('.hud-coach-ok').count()) await tap('.hud-coach-ok') // it also folds away by itself
    await page.locator('.hud-coach').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}) // it fades out first
    check(!(await page.locator('.hud-coach').count()), 'card still up')
  })
  await page.waitForTimeout(5500) // the title chip collapses
  await shot('02-idle'); await audit('idle')
  await step('enter a district', async () => {
    await goTo(page, 'hall')
    await shot('02-district'); await audit('district')
  })

  for (const key of ['pamphlet', 'postcard', 'settings']) {
    await step(`${key} sheet`, async () => {
      await openSheet(`.hud-dock-btn.hud-${key}-toggle`)
      await shot(`03-${key}`); await audit(key)
      if (key === 'pamphlet') {
        for (const tab of ['Interiors', 'Residents', 'Events']) {
          await page.locator('.hud-pamphlet > .hud-seg').getByRole('button', { name: new RegExp(tab, 'i') }).tap()
          await page.waitForTimeout(300)
          await shot(`03-${tab}`); await audit(tab)
        }
      }
      if (key === 'settings') {
        await page.evaluate(() => { const e = document.querySelector('.hud-sheet .hud-settings'); e.scrollTop = e.scrollHeight })
        await page.waitForTimeout(300)
        await shot('03-settings-bottom'); await audit('settings bottom')
      }
      await closeSheet()
    })
  }
  await step('scrim closes', async () => {
    await openSheet('.hud-dock-btn.hud-settings-toggle')
    await page.touchscreen.tap(12, 12)
    await closed()
  })
  await step('swipe closes', async () => {
    await openSheet('.hud-dock-btn.hud-settings-toggle')
    const grip = await page.locator('.hud-sheet-grip').boundingBox()
    const x = grip.x + grip.width / 3
    const y = grip.y + 14
    const side = width > height && height <= 500 // SIDE_QUERY in TouchHud.tsx: the sheet swipes away sideways
    await gesture([[x, y]], [[x + (side ? 160 : 0), y + (side ? 0 : 160)]], 8)
    await closed()
  })
  await step('system Back closes one thing at a time', async () => {
    const at = () => page.evaluate(() => { const h = window.__hako; return { sheet: !!document.querySelector('.hud-sheet'), who: h.store.getState().watching, section: h.rabbit.section, phase: h.rabbit.phase } })
    const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(500); return at() }
    const { section } = await at()
    await page.evaluate(() => window.__hako.selectNpc([...window.__hako.sim.agents.values()].find((a) => !a.gone).id)); await frames(2)
    await openSheet('.hud-dock-btn.hud-pamphlet-toggle')
    let s = await back()
    check(!s.sheet && s.who && s.section === section, `after the sheet: ${JSON.stringify(s)}`)
    s = await back()
    check(!s.who && s.section === section, `after following: ${JSON.stringify(s)}`)
    await back()
    await page.waitForFunction(() => !window.__hako.rabbit.section && window.__hako.rabbit.phase === 'steady', null, { timeout: 60000 })
    // the tour goes from place to place by itself and is one layer: Back ends it, the next one leaves the place it was at
    await openSheet('.hud-dock-btn.hud-tour-toggle')
    await tap('.hud-sheet .hud-primary-btn')
    await page.waitForFunction(() => window.__hako.rabbit.section && !window.__hako.rabbit.id && window.__hako.rabbit.phase === 'steady', null, { timeout: 60000 })
    await back()
    check(!(await page.locator('.hud.is-touring').count()) && (await at()).section, 'Back did not end the tour where it was')
    // twice at once: the second press comes while the district folds away and must not leave the site
    await page.evaluate(() => history.back()); await page.waitForTimeout(80); await page.evaluate(() => history.back())
    await page.waitForFunction(() => window.__hako && !window.__hako.rabbit.section && window.__hako.rabbit.phase === 'steady', null, { timeout: 60000 })
    await goTo(page, section)
  })
  await step('postcard moves camera', async () => {
    await openSheet('.hud-dock-btn.hud-postcard-toggle')
    const a = await cam()
    await tap('.hud-postcard-btn >> nth=2'); await closed()
    // it may open another district first
    await page.waitForFunction(() => window.__hako.rabbit.phase === 'steady', null, { timeout: 30000 }); await frames(25)
    const b = await cam()
    check(Math.hypot(a.x - b.x, a.z - b.z) > 0.5 || Math.abs(a.zoom - b.zoom) > 1, 'camera did not move')
  })
  await step('mute', async () => {
    await tap('.hud-sound')
    const pressed = await page.getAttribute('.hud-sound', 'aria-pressed')
    await tap('.hud-sound')
    check(pressed === 'true', 'mute did not toggle')
  })

  await step('follow a resident', async () => {
    await openSheet('.hud-dock-btn.hud-pamphlet-toggle')
    await page.locator('.hud-pamphlet > .hud-seg').getByRole('button', { name: /residents/i }).tap()
    await tap('.hud-sheet .hud-dir-item'); await closed(); await frames(20)
    check((await cam()).watching, 'not watching')
    await page.waitForTimeout(2500)
    await shot('05-follow'); await audit('follow')
  })
  await step('next / previous', async () => {
    const a = (await cam()).watching
    await tap('[aria-label="Next person"]'); await frames(6)
    const b = (await cam()).watching
    await tap('[aria-label="Previous person"]'); await frames(6)
    check(a !== b, `next did nothing (${a})`)
  })
  await step('follow with view pad', async () => {
    await tap('[aria-label="View controls"]'); await page.waitForTimeout(300)
    await shot('05-follow-pad'); await audit('follow + view pad')
    await tap('[aria-label="View controls"]')
  })
  await step('large caption', async () => {
    const size = async (pick) => {
      await openSheet('.hud-dock-btn.hud-settings-toggle')
      await page.locator('[aria-label="Caption size"] button')[pick]().tap()
      await closeSheet()
    }
    await size('last'); await page.waitForTimeout(2500)
    await shot('05-follow-large'); await audit('large caption')
    await size('first')
  })
  await step('stop following', async () => {
    await tap('[aria-label="Stop following"]'); await frames(3)
    check(!(await cam()).watching, 'still watching')
  })
  // the name tag shows the speaker, so the status line must say whose it is when that is someone else
  await step('caption names followed person', async () => {
    const npc = await page.evaluate(() => { const n = window.__hako.npcs[0]; window.__hako.selectNpc(n.id); return { name: n.name } })
    let seen = false
    for (let i = 0; i < 60 && !seen; i++) {
      await page.waitForTimeout(500)
      const c = await page.evaluate(() => ({ speaker: document.querySelector('.hud-name')?.textContent, text: document.querySelector('.hud-caption')?.textContent }))
      if (c.speaker && c.speaker !== npc.name) {
        seen = true
        check(c.text.includes(`${npc.name} · `), `"${c.speaker}" speaking, no "${npc.name} · " in: ${c.text}`)
      }
      if (i % 15 === 14 && !seen) await page.evaluate(() => window.__hako.ff(20))
    }
    if (!seen) r.note = 'caption check: nobody else spoke, not exercised'
    await page.evaluate(() => window.__hako.selectNpc(null))
  })

  // core/pace.ts: half the frames while nobody touches the screen, all of them again at a touch, and never a slower clock.
  // Only where nothing is painted: painting without a GPU is far below either rate
  if (args['no-shots']) await step('idle frame rate', async () => {
    await reset()
    const rate = (ms) => page.evaluate(async (ms) => {
      const d = window.__hako.debug
      const [at, frames, clock] = [performance.now(), d.frames, d.clockT]
      let screen = 0
      let on = true
      const count = () => { screen++; if (on) requestAnimationFrame(count) }
      requestAnimationFrame(count)
      await new Promise((r) => setTimeout(r, ms))
      on = false
      return { share: (d.frames - frames) / screen, fps: ((d.frames - frames) * 1000) / (performance.now() - at), clock: ((d.clockT - clock) * 1000) / (performance.now() - at) }
    }, ms)
    await page.waitForTimeout(6500)
    const idle = await rate(3000)
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove')))
    const awake = await rate(1500)
    const seen = JSON.stringify({ idle, awake })
    check(idle.fps < 45, `idle at the full rate: ${seen}`)
    check(awake.share > 0.9, `a touch did not bring every frame back: ${seen}`)
    check(Math.abs(idle.clock - 1) < 0.1, `the clock does not keep time when idle: ${seen}`)
  })

  await step('view pad hold', async () => {
    await reset(); await tap('[aria-label="View controls"]'); await page.waitForTimeout(300)
    await shot('06-view-pad'); await audit('view pad')
    const b = await page.locator('.hud-viewpad button').first().boundingBox()
    const a = await cam()
    await touch('touchStart', [[b.x + 24, b.y + 24]]); await frames(20); await touch('touchEnd', []); await frames(5)
    const c = await cam()
    check(Math.abs(c.zoom - a.zoom) > 1 || Math.abs(c.yaw - a.yaw) > 0.05, 'hold did nothing')
    await tap('[aria-label="View controls"]')
  })
  await step('recenter', async () => {
    await reset(); await look(3, 25, 70)
    const a = await cam()
    await tap('[aria-label="Recenter view"]'); await frames(40)
    const c = await cam()
    check(Math.abs(c.z - a.z) > 2 || Math.abs(c.zoom - a.zoom) > 5, `camera did not recenter: ${JSON.stringify(a)} -> ${JSON.stringify(c)}`)
  })

  const cx = width / 2
  const cy = height * 0.45
  const gestureStep = (label, from, to, ok, n) => step(label, async () => {
    await reset()
    await clearWhisper()
    const a = await cam()
    await gesture(from, to, n)
    const b = await cam()
    check(ok(a, b), `no effect: ${JSON.stringify(a)} -> ${JSON.stringify(b)}`)
  })
  await gestureStep('drag pans', [[cx, cy]], [[cx + 100, cy + 60]], (a, b) => Math.hypot(b.x - a.x, b.z - a.z) > 0.5)
  await gestureStep('pinch zooms', [[cx - 40, cy], [cx + 40, cy]], [[cx - 120, cy], [cx + 120, cy]], (a, b) => b.zoom > a.zoom * 1.3)
  await gestureStep('twist orbits', [[cx - 80, cy], [cx + 80, cy]], [[cx - 40, cy - 70], [cx + 40, cy + 70]], (a, b) => Math.abs(b.yaw - a.yaw) > 0.15)
  await gestureStep('two fingers tilt', [[cx - 50, cy], [cx + 50, cy]], [[cx - 50, cy - 130], [cx + 50, cy - 130]], (a, b) => Math.abs(b.pitch - a.pitch) > 0.03)
  await gestureStep('two-finger tap zooms out', [[cx - 50, cy], [cx + 50, cy]], [[cx - 50, cy], [cx + 50, cy]], (a, b) => b.zoom < a.zoom * 0.8, 1)
  await step('tap then drag zooms with one finger', async () => {
    for (const [dy, ok] of [[110, (k) => k > 1.5], [-110, (k) => k < 0.7]]) {
      await reset(); await clearWhisper()
      const a = await cam()
      // in the page, so that the second press comes in time at a few frames a second
      await page.evaluate(([x, y, dy]) => {
        const el = document.querySelector('canvas')
        const fire = (type, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 78, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }))
        fire('pointerdown', y); fire('pointerup', y); fire('pointerdown', y)
        for (let i = 1; i <= 10; i++) fire('pointermove', y + (dy * i) / 10)
        fire('pointerup', y + dy)
      }, [cx, cy, dy])
      await frames(8)
      const k = (await cam()).zoom / a.zoom
      check(ok(k), `drag ${dy}: zoom x${k.toFixed(2)}`)
    }
  })
  await step('double tap zooms', async () => {
    // aim at open ground: a tap on a person selects them, and a second tap on someone else is a new selection, not a zoom
    const spot = await page.evaluate(() => {
      const h = window.__hako
      const ags = [...h.sim.agents.values()].filter((a) => !a.gone)
      const cands = [[0, 8], [0, 14], [0, 2], [-8, 14], [8, 14], [0, 24], [-8, 24], [8, 24], [0, -6]]
      let best = cands[0], bd = -1
      for (const [x, z] of cands) {
        const d = Math.min(...ags.map((a) => Math.hypot(a.x - x, a.z - z)), 99)
        if (d > bd) { bd = d; best = [x, z] }
      }
      return best
    })
    await look(spot[0], spot[1], 24, Math.PI / 4)
    const a = await cam()
    // two taps dispatched inside the page, back to back: the headless frame rate (1-2 fps) can stretch two CDP taps
    // past the double-tap window, which is a property of the emulation and not of the app
    await page.evaluate(([x, y]) => {
      const el = document.querySelector('canvas')
      const fire = (type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 77, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1, bubbles: true, cancelable: true }))
      fire('pointerdown'); fire('pointerup'); fire('pointerdown'); fire('pointerup')
    }, [cx, cy])
    await frames(25)
    const b = await cam()
    check(b.zoom > a.zoom * 1.15, `zoom ${a.zoom} -> ${b.zoom}`)
  })
  await step('tap follows a person', async () => {
    await reset()
    // only someone in the open part of the hall can be tapped here: not in another district, nor in the market hall (z > 30)
    const start = await page.evaluate(() => {
      const h = window.__hako
      const near = [...h.sim.agents.values()].filter((a) => !a.gone && Math.abs(a.x) < 5 && a.z > -8 && a.z < 30)
      const a = near.sort((p, q) => Number(p.moving) - Number(q.moving) || Math.hypot(p.x, p.z - 14) - Math.hypot(q.x, q.z - 14))[0]
      return a && [a.x, a.z, 60]
    })
    check(start, 'nobody in the hall')
    await look(...start); await frames(5)
    await clearWhisper()
    // screen position of whoever is nearest the centre
    const p = await page.evaluate(() => {
      const h = window.__hako
      const c = h.debug.cam
      let best = null
      for (const a of h.sim.agents.values()) {
        if (a.gone || Math.abs(a.x) > 5 || a.z < -8 || a.z > 30) continue
        const v = c.position.clone().set(a.x, 0.8, a.z).project(c)
        const x = ((v.x + 1) / 2) * innerWidth
        const y = ((1 - v.y) / 2) * innerHeight
        const d = Math.hypot(x - innerWidth / 2, y - innerHeight / 2)
        if (!best || d < best.d) best = { x, y, d, id: a.id }
      }
      return best
    })
    await page.touchscreen.tap(p.x, p.y); await frames(8)
    check((await cam()).watching, `tap on ${p.id} did not follow`)
    await tap('[aria-label="Stop following"]')
  })

  await step('photo mode', async () => {
    await reset(); await tap('.hud-dock-btn.hud-photo-toggle'); await frames(6)
    await shot('07-photo'); await audit('photo')
    const button = (re) => page.getByRole('button', { name: re }).first()
    const save = async () => {
      const n = await page.evaluate(() => window.__shares.length)
      await button(/save/i).tap()
      await page.waitForFunction((k) => window.__shares.length > k, n, { timeout: 60000 })
    }
    await save()
    await button(/frame/i).tap(); await frames(4)
    await shot('07-photo-frame'); await audit('photo frame')
    await save()
    r.shares = await page.evaluate(() => window.__shares)
    await button(/exit/i).tap(); await page.waitForTimeout(400)
    check(!(await page.evaluate(() => window.__hako.store.getState().photo)), 'still in photo mode')
  })
  await step('gestures from settings', async () => {
    await openSheet('.hud-dock-btn.hud-settings-toggle')
    await tap('.hud-help-btn >> nth=0'); await page.waitForTimeout(400)
    await shot('08-help'); await audit('gesture card again')
    await tap('.hud-coach-ok')
  })

  r.errors = [...new Set(r.errors)].slice(0, 12)
  await ctx.close()
  return r
}

let failed = false
try {
  for (const name of only) {
    const r = await runDevice(name, DEVICES[name])
    report[name] = r
    const bad = Object.entries(r.steps).filter(([, s]) => s !== 'ok').map(([label, s]) => `${label}: ${s}`)
    const lines = [...bad, ...r.issues, ...r.errors]
    failed ||= lines.length > 0
    log(`${name} ${r.size}: ${lines.length ? 'FAIL' : 'ok'}${r.note ? ` (${r.note})` : ''}`)
    for (const line of lines) console.log(`  ${name} ${line}`)
  }
} finally {
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1))
  await browser.close()
  dev.stop()
}
console.log(`${failed ? 'FAIL' : 'PASS'}: ${args['no-shots'] ? '' : 'screenshots and '}report.json in ${out}`)
process.exit(failed ? 1 : 0)
