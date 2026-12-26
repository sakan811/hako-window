// Shared headless harness for playtest.mjs and screenshot/shot.mjs: dev server, cached chromium, fast-render page setup,
// frame-counted waits and a render pause. Everything here is about wall-clock speed on a GPU-less box (~1 fps).
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'

export const root = resolve(import.meta.dirname, '../../..')

/** The comment at the top of a script: its help text, and the one list of its flags. */
export const helpOf = (file) => (/^(?:#!.*\n)?((?:\/\/.*\n)+)/.exec(readFileSync(file, 'utf8'))?.[1] ?? '').replace(/^\/\/ ?/gm, '').trim()

/**
 * `--flag value` / bare `--flag` (true) into an object. A value starting with `--` is the next flag, not a value.
 * A flag the script's help does not name stops the run: ignored, it would pass a check that never ran.
 */
export function parseArgs(argv = process.argv.slice(2)) {
  const help = helpOf(process.argv[1])
  const known = new Set(['help', ...[...help.matchAll(/--([a-z][\w-]*)/g)].map((m) => m[1])])
  const stop = (what) => { console.error(`${what}. Flags: ${[...known].map((k) => `--${k}`).join(' ')}`); process.exit(2) }
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') continue
    if (!a.startsWith('--')) stop(`unexpected argument "${a}"`)
    const name = a.slice(2)
    if (!known.has(name)) stop(`unknown flag ${a}`)
    const v = argv[i + 1]
    const bare = v === undefined || v.startsWith('--')
    out[name] = bare ? true : v
    if (!bare) i++
  }
  if (out.help) { console.log(help); process.exit(0) }
  return out
}

export function findChromium() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  if (process.platform === 'darwin') {
    const app = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    return existsSync(app) ? app : undefined
  }
  const base = join(homedir(), '.cache/ms-playwright')
  if (!existsSync(base)) return undefined
  const dirs = readdirSync(base).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  for (const d of dirs) for (const sub of ['chrome-linux64', 'chrome-linux-arm64', 'chrome-linux']) {
    const p = join(base, d, sub, 'chrome')
    if (existsSync(p)) return p
  }
}

const up = (url) => fetch(url).then((r) => r.ok).catch(() => false)

/**
 * Reuse a dev server on the URL's port, or start Vite (`pnpm dev`) there. Returns stop(): kills only a server we started, and
 * not at all with keep (so a series of runs pays Vite's cold module transform once; stop it with `kill <pid>` later).
 */
export async function ensureDev(url, { keep = false } = {}) {
  if (await up(url)) return { stop: () => {}, started: false }
  const port = new URL(url).port || '5173'
  // Vite itself, run by this node: a pnpm launcher without a #! line cannot be spawned (ENOEXEC)
  const dev = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), '--port', port, '--strictPort'], { cwd: root, detached: true, stdio: 'ignore' })
  let died = ''
  dev.on('exit', (code, signal) => { died = `Vite stopped at once (${signal ?? `exit ${code}`}); run it by hand to see why: node node_modules/vite/bin/vite.js --port ${port} --strictPort` })
  if (keep) dev.unref()
  for (let i = 0; i < 160 && !died && !(await up(url)); i++) await new Promise((r) => setTimeout(r, 250))
  if (!(await up(url))) throw new Error(`no dev server at ${url}: ${died || 'nothing answered in 40 s'}`)
  if (keep) console.error(`dev server left running (pid ${dev.pid}); stop it with: kill -- -${dev.pid}`)
  return { stop: () => { if (!keep) try { process.kill(-dev.pid, 'SIGTERM') } catch { /* already gone */ } }, started: true }
}

/** Headless chromium: ANGLE over Metal on macOS, over EGL elsewhere (the only GL setup that renders on the GPU-less box). */
export async function launchBrowser() {
  const executablePath = findChromium()
  if (!executablePath) throw new Error('No browser. Install Google Chrome (macOS) or run: pnpm exec playwright-core install chromium; or set CHROME_PATH.')
  const gl = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-gl=angle', '--use-angle=gl-egl']
  return chromium.launch({
    executablePath,
    args: [...gl, '--ignore-gpu-blocklist', '--no-sandbox', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--mute-audio'],
  })
}

/**
 * Launch the browser and open a page prepared for speed:
 *  - render scale pinned to `dpr` (default 1) through the app's own settings key, instead of App's auto start at 2x,
 *    which costs 4x the pixels for a screenshot taken at 1x anyway;
 *  - volume 0 (no audio graph work);
 *  - a controllable document.hidden, so pauseRendering() can stop R3F's frameloop (App renders 'never' while hidden)
 *    and give the CPU to in-page audits;
 *  - draw: false (runs that take no picture) turns the WebGL draw calls into no-ops. Without a GPU nearly all the time goes
 *    into painting pixels nobody looks at; the scene graph, sim, HUD and shader compile checks all still run.
 */
export async function openPage({ width = 960, height = 600, dpr = 1, draw = true } = {}) {
  const browser = await launchBrowser()
  const page = await browser.newPage({ viewport: { width, height } })
  await page.addInitScript((resolution) => {
    try { localStorage.setItem('hako-window.settings.v1', JSON.stringify({ volume: 0, resolution })) } catch { /* ignore */ }
    window.__ptHidden = false
    Object.defineProperty(Document.prototype, 'hidden', { configurable: true, get: () => window.__ptHidden === true })
    Object.defineProperty(Document.prototype, 'visibilityState', { configurable: true, get: () => (window.__ptHidden ? 'hidden' : 'visible') })
  }, dpr)
  if (!draw) await noDraw(page)
  return { browser, page }
}

/** Turn this page's WebGL draw calls into no-ops (see draw: false above). Call before the page loads. */
export const noDraw = (page) => page.addInitScript(() => {
  for (const fn of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap'])
    WebGL2RenderingContext.prototype[fn] = () => {}
})

/** Stop (true) or resume (false) rendering. Frame-counted waits never advance while paused. */
export const pauseRendering = (page, on) => page.evaluate((v) => { window.__ptHidden = v; document.dispatchEvent(new Event('visibilitychange')) }, on)

/** Frames rendered so far (CameraRig increments __hako.debug.frames every frame). */
export const frames = (page) => page.evaluate(() => window.__hako.debug.frames)

/**
 * Wait for n more rendered frames, and at least 100 ms each: the app caps its time step at 0.05-0.3 s a frame, so with
 * draw: false (60 fps instead of ~2) frames alone would pass before the camera or a loading card has moved.
 * Drawn headless frames run at ~1-3 fps, so the timeout scales with n.
 */
export async function waitFrames(page, n, timeout = Math.max(40000, n * 8000)) {
  const f0 = await frames(page)
  await page.waitForFunction(([t, at]) => window.__hako.debug.frames >= t && performance.now() >= at, [f0 + n, (await page.evaluate(() => performance.now())) + n * 100], { timeout, polling: 50 }).catch(() => {})
}

/** Load the app and wait until the dev hook exists and `n` frames have rendered. */
export async function boot(page, url, n) {
  await page.goto(url)
  await page.waitForFunction(() => window.__hako?.debug, null, { timeout: 180000, polling: 200 })
  await page.waitForFunction(() => window.__hako.debug.frames > 0, null, { timeout: 180000, polling: 200 })
  if (n > 1) await waitFrames(page, n - 1)
}

/**
 * Go to a layer of the miniature and wait until it is drawn: a district (`hall`), a room of one (`london`, `pub`) or, with
 * no section, the overview hub. Nobody is drawn on the hub, so anything about people needs a district.
 */
export async function goTo(page, section = '', room = '', ms = 90000) {
  let at
  for (const t0 = Date.now(); Date.now() - t0 < ms; ) {
    at = await page.evaluate(([section, room]) => {
      const { rabbit, debug, enterSection, enter, stepOut } = window.__hako
      if (rabbit.phase === 'steady') {
        if (rabbit.section === section && rabbit.id === room && (!section || debug.scene?.getObjectByName(`section-${section}`))) return 'there'
        if (rabbit.id || !section) stepOut()
        else if (rabbit.section !== section) enterSection(section)
        else if (room) enter(room)
      }
      return `${rabbit.section || 'hub'}/${rabbit.id}/${rabbit.phase}`
    }, [section, room])
    if (at === 'there') return waitFrames(page, 2)
    await waitFrames(page, 1)
  }
  throw new Error(`never reached ${section || 'the hub'}${room && `/${room}`} (last seen: ${at})`)
}

/** `[  12.3s] label` on stderr: where a run spends its time. */
export function timer() {
  const t0 = Date.now()
  return (label) => console.error(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s] ${label}`)
}
