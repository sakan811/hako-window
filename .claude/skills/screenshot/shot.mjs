#!/usr/bin/env node
// Screenshot the running world with Playwright (headless, no GPU: ANGLE over EGL).
//
//   node .claude/skills/screenshot/shot.mjs [--out file.png] [--url URL] [--wait ms]
//        [--keys "KeyW:1500,KeyQ:800"] [--size 1280x800] [--wheel 2400]
//        [--eval "__hako.look(-24, 7, 80)"] [--after 6000]
//
// --keys: comma-separated steps run after the scene loads. "Code:ms" holds a key for ms
//         (WASD pans the camera, Q/R orbit), a bare "Code" taps it.
// --eval: a JS expression run in the page after the keys (dev hook window.__hako: look(x, z, zoom?, yaw?, pitch?),
//         selectNpc(id)); then waits --after ms (default 6000) for it to render.
// Starts `pnpm dev` on :5173 if nothing is listening there, and stops it afterwards.
// Prints the output path; browser console errors go to stderr.
import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
)
const out = resolve(args.out ?? '/tmp/hakoniwa-shot.png')
const url = args.url ?? 'http://localhost:5173/'
const wait = Number(args.wait ?? 8000)
const [w, h] = (args.size ?? '1280x800').split('x').map(Number)
const root = resolve(import.meta.dirname, '../../..')

function findChromium() {
  const base = join(homedir(), '.cache/ms-playwright')
  if (!existsSync(base)) return undefined
  const dirs = readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  for (const d of dirs) {
    for (const sub of ['chrome-linux64', 'chrome-linux-arm64', 'chrome-linux']) {
      const p = join(base, d, sub, 'chrome')
      if (existsSync(p)) return p
    }
  }
}

const up = async () => fetch(url).then((r) => r.ok).catch(() => false)

let dev
if (!(await up())) {
  dev = spawn('pnpm', ['dev', '--port', '5173', '--strictPort'], { cwd: root, detached: true, stdio: 'ignore' })
  for (let i = 0; i < 60 && !(await up()); i++) await new Promise((r) => setTimeout(r, 500))
}
const stopDev = () => dev && process.kill(-dev.pid, 'SIGTERM')

const executablePath = findChromium()
if (!executablePath) {
  console.error('No cached chromium in ~/.cache/ms-playwright. Run: pnpm exec playwright-core install chromium')
  stopDev()
  process.exit(1)
}

let browser
try {
  browser = await chromium.launch({
    executablePath,
    args: ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--no-sandbox'],
  })
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()))
  page.on('pageerror', (e) => console.error('[pageerror]', e.message))
  await page.goto(url)
  await page.waitForSelector('canvas', { timeout: 60000 })
  await page.waitForTimeout(wait)

  for (const step of (args.keys ?? '').split(',').filter(Boolean)) {
    const [code, ms] = step.trim().split(':')
    const key = code.trim()
    if (ms) {
      await page.keyboard.down(key)
      await page.waitForTimeout(Number(ms))
      await page.keyboard.up(key)
    } else {
      await page.keyboard.press(key)
    }
    await page.waitForTimeout(1500)
  }

  if (args.eval) {
    await page.evaluate(args.eval)
    await page.waitForTimeout(Number(args.after ?? 6000))
  }

  // --wheel: scroll over the canvas (positive zooms out), then wait for the eased zoom to settle
  if (args.wheel) {
    const total = Number(args.wheel)
    await page.mouse.move(w / 2, h / 2)
    for (let i = 0; i < 10; i++) await page.mouse.wheel(0, total / 10)
    await page.waitForTimeout(Number(args.settle ?? 15000))
  }

  await page.screenshot({ path: out, timeout: 180000 })
  console.log(out)
} finally {
  await browser?.close()
  stopDev()
}
