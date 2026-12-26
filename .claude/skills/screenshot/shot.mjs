#!/usr/bin/env node
// Screenshot the running world with Playwright (headless, no GPU: ANGLE over EGL).
//
//   node .claude/skills/screenshot/shot.mjs [--out file.png] [--url URL] [--size 1280x800] [--dpr 1] [--keep-dev]
//        [--keys "KeyW:1500,KeyQ:800"] [--eval "__hako.look(-24, 7, 80)"] [--frames 8] [--wheel 2400] [--settle ms] [--wait ms] [--after ms]
//        [--go london | --go london/pub]   open this district (and room) first; without it you are on the overview hub, where no street is drawn
//        [--batch "a.png=__hako.look(0,10,38) ;; b.png=__hako.selectNpc('cottage-baker')"]
//
// Waits are counted in rendered frames (window.__hako.debug.frames), not wall-clock time, so a shot is taken as soon as
// the scene has settled instead of after a fixed worst-case delay:
//   boot: 8 frames (shaders compiled, NPCs placed); after --keys / --eval / --wheel: --frames (default 8; 16 is enough
//   for a zoomed-in cut-away, 24 for a follow to converge). --wait / --after (ms) are still honoured as extra minimums.
// --keys: comma-separated steps run after boot. "Code:ms" holds a key for ms (WASD pans, Q/R orbit), a bare "Code" taps it.
// --eval: JS run in the page after the keys (dev hook window.__hako: look(x, z, zoom?, yaw?, pitch?), selectNpc(id)).
// --batch: several shots in one browser session (boot paid once): `file=expr` pairs separated by ";;". Relative files go
//          next to --out (or /tmp). Each expr runs, then --frames frames render, then the shot is taken.
// --dpr: render scale (default 1: the screenshot is taken at 1x, so App's auto 2x would only cost 4x the pixels).
// Starts `pnpm dev` on :5173 if nothing is listening there and stops it afterwards (--keep-dev leaves it running for
// the next call). Prints each output path; browser console errors go to stderr.
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { boot, ensureDev, goTo, openPage, parseArgs, timer, waitFrames } from '../playtest/harness.mjs'

const args = parseArgs()
const out = resolve(args.out ?? '/tmp/hako-window-shot.png')
const url = args.url ?? 'http://localhost:5173/'
const [w, h] = (args.size ?? '1280x800').split('x').map(Number)
const settleFrames = Number(args.frames ?? 8)
const tick = timer()

const dev = await ensureDev(url, { keep: !!args['keep-dev'] })
let browser
try {
  const opened = await openPage({ width: w, height: h, dpr: Number(args.dpr ?? 1) })
  browser = opened.browser
  const page = opened.page
  page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()))
  page.on('pageerror', (e) => console.error('[pageerror]', e.message))
  // the dev hook only exists in dev builds: fall back to a plain wait for any other URL
  const hasHook = await boot(page, url, 8).then(() => true, () => false)
  if (!hasHook) await page.waitForTimeout(8000)
  if (args.wait) await page.waitForTimeout(Number(args.wait))
  tick('booted')
  if (args.go) { await goTo(page, ...String(args.go).split('/')); tick(`in ${args.go}`) }
  else if (/\blook\(/.test(`${args.eval ?? ''}${args.batch ?? ''}`) && !/enter(Section)?\(/.test(`${args.eval ?? ''}${args.batch ?? ''}`)) console.error('note: no --go <district>, so this shows the overview hub, not the street')
  const settle = async (ms) => {
    if (hasHook) await waitFrames(page, settleFrames)
    if (ms) await page.waitForTimeout(Number(ms))
  }

  for (const step of String(args.keys ?? '').split(',').filter((s) => s && s !== 'true')) {
    const [code, ms] = step.trim().split(':')
    const key = code.trim()
    if (ms) {
      await page.keyboard.down(key)
      await page.waitForTimeout(Number(ms))
      await page.keyboard.up(key)
    } else {
      await page.keyboard.press(key)
    }
    if (hasHook) await waitFrames(page, 2)
    else await page.waitForTimeout(1500)
  }

  if (args.eval) {
    await page.evaluate(args.eval)
    await settle(args.after)
  }

  // --wheel: scroll over the canvas (positive zooms out), then wait for the eased zoom to settle
  if (args.wheel) {
    const total = Number(args.wheel)
    await page.mouse.move(w / 2, h / 2)
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, total / 10)
    if (hasHook) await waitFrames(page, Math.max(settleFrames, 20))
    if (args.settle) await page.waitForTimeout(Number(args.settle))
  }

  if (args.batch) {
    const base = args.out ? dirname(out) : '/tmp'
    for (const item of String(args.batch).split(';;').map((s) => s.trim()).filter(Boolean)) {
      const i = item.indexOf('=')
      const file = item.slice(0, i).trim()
      const path = isAbsolute(file) ? file : join(base, file)
      await page.evaluate(item.slice(i + 1))
      await settle(args.after)
      await page.screenshot({ path, timeout: 180000 })
      console.log(path)
      tick(file)
    }
  } else {
    await page.screenshot({ path: out, timeout: 180000 })
    console.log(out)
    tick('shot')
  }
} finally {
  await browser?.close()
  dev.stop()
}
