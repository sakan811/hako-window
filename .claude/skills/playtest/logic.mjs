// The scripted logic suite (playtest.mjs --logic): camera, wheel, following people, rooms and keys, one `test(...)` each.
// List the names with: grep -n "await test(" .claude/skills/playtest/logic.mjs
/** Runs the tests whose name matches `only` (null: all) and adds them to report.logic. `at(label)` files console errors under the running test. */
export async function logicSuite({ page, report, only, at, waitFrames, waitUntilRoom, goSection, goHub }) {
  const logicStart = (report.logic ??= []).length
  const key = (k) => page.keyboard.press(k)
  const cam = () => page.evaluate(() => window.__hako.camera())
  const st = () => page.evaluate(() => { const s = window.__hako.store.getState(); return { photo: s.photo, muted: s.muted, watching: s.watching } })
  // snap the camera (applied on the next frame) and let it settle
  const look = async (x, z, zoom, yaw, n = 2) => { await page.evaluate(([a, b, c, d]) => window.__hako.look(a, b, c, d), [x, z, zoom, yaw]); await waitFrames(n) }
  // poll a condition once per rendered frame, up to n frames; returns the last value
  const until = async (fn, n) => { let v = await fn(); for (let i = 0; i < n && !v?.ok; i++) { await waitFrames(1); v = await fn() } return v }
  const realErrors = () => report.console.filter((c) => c.type !== 'warning' && !/ERR_CONNECTION_REFUSED/.test(c.text))
  let ran = 0
  const test = async (name, fn) => {
    if (only && !only.test(name) && !name.startsWith('console:')) return
    if (!name.startsWith('console:')) ran += 1
    at(`logic:${name}`)
    const errs0 = realErrors().length
    let ok = true, detail = ''
    try { detail = (await fn()) ?? '' } catch (e) { ok = false; detail = String(e.message ?? e).slice(0, 400) }
    const newErrs = realErrors().length - errs0
    if (newErrs) { ok = false; detail += ` [${newErrs} console error(s)]` }
    report.logic.push({ name, ok, detail })
    console.error(`${ok ? 'PASS' : 'FAIL'} ${name} ${detail}`)
  }
  const expect = (c, msg) => { if (!c) throw new Error(msg) }

  // ---- pure data / nav checks (no rendering needed) ----
  await test('movement: WORLD bounds clamp (NPCs walk through resolveMovement)', () => page.evaluate(() => {
    const { resolveMovement } = window.__hako
    for (const [x, z] of [[-99, 0], [99, 0], [0, -99], [0, 99]]) {
      const o = resolveMovement(x, z, 0.4)
      if (Math.abs(o.x) > 40.01 || o.z < -86.01 || o.z > window.__hako.world.maxZ + 0.01) return Promise.reject(new Error(`(${x},${z}) -> (${o.x},${o.z})`))
    }
    return 'ok'
  }))
  await test('npcs: spots/waypoints (every schedule) clear of colliders and reachable, in every section', async () => {
    const { npcBad, npcRoutes } = report.checks
    expect(npcRoutes > 0, 'no NPC route was checked')
    expect(!npcBad.length, npcBad.slice(0, 8).join('; '))
    return `${npcRoutes} routes ok`
  })
  await test('activities: every stand spot reachable by NPC nav, in every section', async () => {
    const { unreachable, inRiver, activities } = report.checks
    expect(!unreachable.length && !inRiver.length, `unreachable: ${unreachable.join(', ')} in river: ${inRiver.join(', ')}`)
    return `${activities} activities ok`
  })
  await test('activities: every hobby kind an NPC has exists in ACTIVITIES', () => page.evaluate(() => {
    const { npcs, activities } = window.__hako
    const kinds = new Set(activities.map((a) => a.kind))
    const bad = npcs.flatMap((n) => (n.hobbies ?? []).filter((k) => !kinds.has(k)).map((k) => `${n.id}:${k}`))
    return bad.length ? Promise.reject(new Error(bad.join(', '))) : 'ok'
  }))

  // ---- camera ----
  // screen-up on the ground for a camera yaw (CameraRig: base up (-S, -S) rotated by yaw)
  const screenUp = (yaw) => { const S = Math.SQRT1_2, c = Math.cos(yaw), s = Math.sin(yaw); return [-S * c - S * s, S * s - S * c] }
  const screenRight = (yaw) => { const S = Math.SQRT1_2, c = Math.cos(yaw), s = Math.sin(yaw); return [S * c - S * s, -S * s - S * c] }
  const panTest = (k, yaw, dirOf) => async () => {
    await look(0, 10, 38, yaw, 3)
    const a = await cam()
    expect(Math.abs(a.yaw - yaw) < 0.01, `look() did not set yaw ${yaw} (got ${a.yaw.toFixed(3)})`)
    await page.keyboard.down(k); await waitFrames(5); await page.keyboard.up(k); await waitFrames(1)
    const b = await cam()
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz)
    const [ex, ez] = dirOf(yaw)
    expect(d > 0.5, `focus barely moved (${d.toFixed(2)} m)`)
    const cos = (dx * ex + dz * ez) / d
    expect(cos > 0.97, `moved (${dx.toFixed(2)}, ${dz.toFixed(2)}), expected along (${ex.toFixed(2)}, ${ez.toFixed(2)}) (cos ${cos.toFixed(3)})`)
    return `moved ${d.toFixed(1)} m`
  }
  await test('camera: W pans the focus screen-up at yaw 0', panTest('KeyW', 0, screenUp))
  await test('camera: W pans the focus screen-up at yaw 90 deg', panTest('KeyW', Math.PI / 2, screenUp))
  await test('camera: ArrowRight pans screen-right at yaw 135 deg', panTest('ArrowRight', Math.PI * 0.75, screenRight))
  await test('camera: focus stays clamped inside LAYOUT.diorama', async () => {
    const d = await page.evaluate(() => window.__hako.layout.diorama)
    await look(500, -500, 38, 0, 3)
    let c = await cam()
    expect(Math.abs(c.x - d.maxX) < 0.01 && Math.abs(c.z - d.minZ) < 0.01, `look(500,-500) -> (${c.x}, ${c.z})`)
    await look(d.minX + 1, d.maxZ - 1, 38, 0, 2)
    // screen-down-left at yaw 0 is world (-x, +z)... hold A and S together to push past the corner
    await page.keyboard.down('KeyA'); await page.keyboard.down('KeyS'); await waitFrames(5); await page.keyboard.up('KeyA'); await page.keyboard.up('KeyS'); await waitFrames(1)
    c = await cam()
    expect(c.x >= d.minX - 0.01 && c.x <= d.maxX + 0.01 && c.z >= d.minZ - 0.01 && c.z <= d.maxZ + 0.01, `panned out of the case to (${c.x.toFixed(2)}, ${c.z.toFixed(2)})`)
    return `clamped at (${c.x.toFixed(1)}, ${c.z.toFixed(1)})`
  })
  await test('camera: zooming far out frames the whole display case', async () => {
    const d = await page.evaluate(() => window.__hako.layout.diorama)
    // as far out as this window goes: a small one needs a smaller zoom to fit the case
    await look(30, 30, await page.evaluate(async () => (await import('/src/world/core/rabbit.ts')).overviewFit.zoom), 0, 3)
    const c = await cam()
    const cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2
    expect(Math.hypot(c.x - cx, c.z - cz) < 0.5, `focus (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) not on the case centre (${cx}, ${cz}) at zoom ${c.zoom.toFixed(1)}`)
  })
  // Home goes back to the framing of the layer you are on: the whole case on the hub, the district inside one
  const homeTest = (target) => async () => {
    await page.evaluate(() => window.__hako.look(20, 20, 80, 1.0, 1.2)); await waitFrames(2)
    const p0 = (await cam()).pitch
    await key('Home')
    const at = await target()
    const c = await until(async () => { const c = await cam(); return { ...c, ok: Math.hypot(c.x - at.x, c.z - at.z) < 0.05 && Math.abs(c.zoom - at.zoom) < 1 && Math.abs(c.yaw) < 0.03 && Math.abs(c.pitch - p0) > 0.3 } }, 40)
    expect(c.ok, `after Home: focus (${c.x.toFixed(2)}, ${c.z.toFixed(2)}) zoom ${c.zoom.toFixed(1)} yaw ${c.yaw.toFixed(3)} pitch ${c.pitch.toFixed(3)} (was ${p0.toFixed(3)}), expected (${at.x}, ${at.z}) zoom ${at.zoom}`)
  }
  await test('camera: Home on the overview hub frames the whole case', homeTest(() => page.evaluate(async () => { const m = await import('/src/world/core/rabbit.ts'); return { x: m.OVERVIEW_CENTER_X, z: m.OVERVIEW_CENTER_Z, zoom: m.overviewFit.zoom } })))
  // the glass case itself moves too: a drag shows at the opening zoom, and zooming out brings the whole case back
  await test('hub: dragging moves the case, zooming out centres it again', async () => {
    const size = page.viewportSize()
    await page.setViewportSize({ width: 1440, height: 900 }) // so that the drag starts clear of the HUD
    await waitFrames(6)
    try {
      const hub = await page.evaluate(async () => { const m = await import('/src/world/core/rabbit.ts'); return { x: m.OVERVIEW_CENTER_X, z: m.OVERVIEW_CENTER_Z, zoom: m.overviewFit.zoom } })
      const off = (c) => Math.hypot(c.x - hub.x, c.z - hub.z)
      const { width, height } = page.viewportSize()
      for (const zoom of [hub.zoom, hub.zoom * 1.6]) {
        await look(hub.x, hub.z, zoom, 0, 3)
        await page.mouse.move(width / 2, height / 2)
        await page.mouse.down()
        for (let i = 1; i <= 6; i++) await page.mouse.move(width / 2 + i * 10, height / 2)
        await waitFrames(2)
        const c = await cam()
        await page.mouse.up()
        // 60 px of ground, whatever the zoom
        expect(Math.abs(off(c) - 60 / zoom) < 60 / zoom * 0.2, `a 60 px drag at zoom ${zoom.toFixed(1)} moved ${off(c).toFixed(1)} m, expected ${(60 / zoom).toFixed(1)}`)
      }
      for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 400)
      const c = await until(async () => { const c = await cam(); return { ...c, ok: off(c) < 0.5 } }, 40)
      expect(c.ok, `after zooming out the focus is ${off(c).toFixed(1)} m off the centre`)
    } finally {
      await page.mouse.up()
      await page.mouse.move(2, 2)
      await page.setViewportSize(size)
      await waitFrames(3)
    }
  })
  // the near half of the case lies behind the camera's plane: every tile must still answer the mouse, on its near and far edge
  await test('hub: every district tile answers the mouse, from two sides', async () => {
    const bad = []
    const size = page.viewportSize()
    await page.setViewportSize({ width: 1440, height: 900 }) // the whole case, clear of the HUD
    await waitFrames(6) // the fit follows the new size a few frames later
    const hover = () => page.evaluate(async () => (await import('/src/world/core/rabbit.ts')).useRabbit.getState().hover)
    // world points of the tiles -> page pixels
    const project = (list) => page.evaluate((list) => {
      const { sections, debug } = window.__hako
      const r = document.querySelector('canvas').getBoundingClientRect()
      return list.map(({ id, dx, y, dz }) => {
        const t = sections.find((s) => s.id === id).tile
        const v = debug.cam.position.clone().set(t.x + dx, y, t.z + dz).project(debug.cam)
        return { id, x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }
      })
    }, list)
    const corners = await page.evaluate(() => window.__hako.sections.flatMap((s) => [-0.46, 0.46].map((k) => ({ id: s.id, dx: s.tile.w * k, y: 0.4, dz: s.tile.d * k }))))
    try {
      for (const yaw of [Math.PI, 0]) {
        await page.evaluate(async (y) => {
          const { overviewFit } = await import('/src/world/core/rabbit.ts')
          const d = window.__hako.layout.diorama
          window.__hako.look((d.minX + d.maxX) / 2, (d.minZ + d.maxZ) / 2, overviewFit.zoom, y)
        }, yaw)
        // project only once the camera has stopped, or the points belong to a view that is gone
        for (let last = '', n = 0; n < 20; n++) {
          await waitFrames(3)
          const now = JSON.stringify(await project(corners.slice(0, 2)))
          if (now === last) break
          last = now
        }
        // the Rathaus tower too: a landmark, high above its board
        for (const p of await project([...corners, { id: 'vienna', dx: 0, y: 9, dz: -8 }])) {
          await page.mouse.move(p.x, p.y)
          const got = await hover()
          if (got !== p.id) bad.push(`${p.id} -> ${got || 'nothing'} at (${p.x.toFixed(0)}, ${p.y.toFixed(0)}) yaw ${yaw.toFixed(1)}`)
        }
      }
      // and a real click on the near side opens it
      const [v] = await project([{ id: 'vienna', dx: 14, y: 0.4, dz: 17 }])
      await page.mouse.click(v.x, v.y)
      const next = await page.evaluate(() => window.__hako.rabbit.next.section)
      if (next !== 'vienna') bad.push(`click on vienna -> ${next || 'nothing'}`)
    } finally {
      await page.mouse.move(2, 2)
      await page.setViewportSize(size)
      await waitFrames(3)
    }
    expect(!bad.length, bad.join('; '))
  })
  await goSection('london')
  await test('camera: Home inside a section resets to its framing', homeTest(() => page.evaluate(() => { const d = window.__hako.sections.find((d) => d.id === 'london'); return { x: d.cx, z: d.cz, zoom: d.defaultZoom } })))

  // ---- wheel and touchpad ----
  // the browser sends one kind of event for all of them; `burst` plays one swipe, `wheelDeltaY` set apart as Chrome does
  const burst = async (events) => {
    await page.waitForTimeout(250) // a new swipe
    await page.evaluate((events) => {
      const el = document.querySelector('canvas')
      const r = el.getBoundingClientRect()
      for (const { old, ...init } of events) {
        const e = new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, ...init })
        Object.defineProperty(e, 'wheelDeltaY', { value: old ?? -3 * (init.deltaY ?? 0) })
        Object.defineProperty(e, 'wheelDeltaX', { value: old ?? -3 * (init.deltaX ?? 0) })
        el.dispatchEvent(e)
      }
    }, events)
    await waitFrames(12)
  }
  const swipe = (n, init) => Array.from({ length: n }, () => init)
  const scrollMode = (m) => page.evaluate(async (m) => (await import('/src/world/core/settings.ts')).useSettings.getState().setScrollMode(m), m)
  const wheelTest = (name, events, ok, mode = 'auto') => test(`wheel: ${name}`, async () => {
    const mid = await page.evaluate(() => { const d = window.__hako.sections.find((d) => d.id === 'london'); return [d.cx, d.cz] })
    await look(...mid, 38, 0, 3)
    const a = await cam()
    await scrollMode(mode)
    try { await burst(events) } finally { await scrollMode('auto') }
    const b = await cam()
    const d = { moved: Math.hypot(b.x - a.x, b.z - a.z), zoom: b.zoom / a.zoom, yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch }
    const at = JSON.stringify(d, (_, v) => typeof v === 'number' ? +v.toFixed(3) : v)
    expect(ok(d), at)
    return at
  })
  const still = (d) => Math.abs(d.yaw) < 0.01 && Math.abs(d.pitch) < 0.01
  const onlyZoom = (d) => d.moved < 0.3 && still(d)
  const onlyPan = (d) => d.moved > 1 && Math.abs(d.zoom - 1) < 0.01 && still(d)
  await wheelTest('a mouse notch zooms in (Windows, Linux)', swipe(3, { deltaY: -100, old: 120 }), (d) => d.zoom > 1.3 && onlyZoom(d))
  await wheelTest('a mouse notch zooms on a scaled display', swipe(3, { deltaY: 33.33, old: -120 }), (d) => d.zoom < 0.95 && onlyZoom(d))
  await wheelTest('a mouse notch zooms in line mode (Firefox)', swipe(3, { deltaY: 3, deltaMode: 1 }), (d) => d.zoom < 0.9 && onlyZoom(d))
  await wheelTest('a slow mouse notch zooms on macOS', swipe(12, { deltaY: 4.000244140625, old: -12 }), (d) => d.zoom < 0.97 && onlyZoom(d))
  await wheelTest('a two-finger touchpad scroll pans', swipe(10, { deltaX: 6, deltaY: 9 }), onlyPan)
  await wheelTest('a straight touchpad scroll pans, fast part included', [2, 8, 30, 90, 140, 80, 20].map((deltaY) => ({ deltaY })), onlyPan)
  await wheelTest('a touchpad pinch zooms, and strongly enough', swipe(20, { deltaY: -4, ctrlKey: true }), (d) => d.zoom > 1.8 && onlyZoom(d))
  await wheelTest('Shift + touchpad scroll orbits and tilts', swipe(10, { deltaX: -8, deltaY: -8, shiftKey: true }), (d) => d.yaw > 0.2 && d.pitch > 0.1 && d.moved < 0.3)
  await wheelTest('Shift + mouse wheel only orbits', swipe(3, { deltaY: 100, old: -120, shiftKey: true }), (d) => Math.abs(d.yaw) > 0.5 && Math.abs(d.pitch) < 0.01 && d.moved < 0.3 && Math.abs(d.zoom - 1) < 0.01)
  await wheelTest('the Zoom setting zooms on a touchpad', swipe(10, { deltaX: 1, deltaY: 20 }), (d) => d.zoom < 0.8 && onlyZoom(d), 'zoom')
  await wheelTest('the Move setting pans with a mouse wheel', swipe(3, { deltaY: 100, old: -120 }), onlyPan, 'pan')
  await test('wheel: a Safari pinch and twist zooms and orbits', async () => {
    await look(-20, 12, 38, 0, 3)
    const a = await cam()
    await page.evaluate(() => {
      const el = document.querySelector('canvas')
      const fire = (type, scale, rotation) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { scale, rotation, clientX: innerWidth / 2, clientY: innerHeight / 2 }))
      fire('gesturestart', 1, 0)
      for (let i = 1; i <= 10; i++) fire('gesturechange', 1 + i * 0.05, i * 5)
      fire('gestureend', 1.5, 50)
    })
    await waitFrames(3)
    const b = await cam()
    expect(Math.abs(b.zoom / a.zoom - 1.5) < 0.02 && b.yaw < a.yaw - 0.2, `zoom x${(b.zoom / a.zoom).toFixed(2)}, yaw ${(b.yaw - a.yaw).toFixed(2)}`)
  })
  await test('keys: E orbits, F and V tilt, 0 resets', async () => {
    await look(-20, 12, 60, 0, 3)
    const hold = async (k) => { const a = await cam(); await page.keyboard.down(k); await waitFrames(5); await page.keyboard.up(k); await waitFrames(5); const b = await cam(); return { yaw: b.yaw - a.yaw, pitch: b.pitch - a.pitch } }
    const e = await hold('KeyE'), f = await hold('KeyF'), v = await hold('KeyV')
    expect(e.yaw > 0.1 && f.pitch > 0.1 && v.pitch < -0.1, JSON.stringify({ e, f, v }))
    await key('0')
    const r = await until(async () => { const c = await cam(); return { ...c, ok: Math.abs(c.yaw) < 0.03 } }, 40)
    expect(r.ok, `yaw ${r.yaw} after 0`)
  })

  // ---- watching a person ----
  // pick the wanderer nearest the middle of the district: the camera stops at its edge, so someone outside is never reached
  const subject = await page.evaluate(() => {
    const { npcs, npcPoses, sections, rabbit, sim } = window.__hako
    const d = sections.find((s) => s.id === rabbit.section)
    const far = (n) => { const p = npcPoses.get(n.id); return Math.hypot(p.x - (d.minX + d.maxX) / 2, p.z - (d.minZ + d.maxZ) / 2) }
    // not someone in a scene with others: the camera then frames the group, not the person
    const free = npcs.filter((n) => npcPoses.get(n.id) && !sim.agents.get(n.id)?.gone && !((sim.agents.get(n.id)?.script?.cast.length ?? 0) > 1))
    const wander = free.filter((n) => n.route.kind === 'wander')
    const n = (wander.length ? wander : free).sort((a, b) => far(a) - far(b))[0]
    return n && { id: n.id, name: n.name }
  })
  await test('watch: selectNpc follows the person (focus converges on their pose)', async () => {
    expect(subject, 'no NPC has a pose')
    const pose0 = await page.evaluate((id) => window.__hako.npcPoses.get(id), subject.id)
    await look(pose0.x > 0 ? -30 : 30, 30, 60, 0, 2)
    await page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
    const r = await until(() => page.evaluate((id) => {
      const { npcPoses, camera } = window.__hako
      const p = npcPoses.get(id), c = camera()
      const d = Math.hypot(p.x - c.x, p.z - c.z)
      return { ok: d < 0.8 && c.watching === id, d, watching: c.watching }
    }, subject.id), 60)
    expect(r.ok, `focus ${r.d.toFixed(2)} m from ${subject.id}, watching ${r.watching}`)
    return `${subject.id} within ${r.d.toFixed(2)} m`
  })
  await test('watch: HUD caption shows the watched person and their lines', async () => {
    // in a live conversation the caption shows whoever is speaking, with that line (sim agent `convo`)
    const name = await page.waitForSelector('.hud-caption .hud-name', { timeout: 20000 }).then((e) => e.textContent())
    const convo = await page.evaluate((id) => window.__hako.sim.agents.get(id)?.convo ?? null, subject.id)
    if (convo) return `in conversation: ${convo.speaker}`
    expect(name === subject.name, `caption speaker "${name}" != "${subject.name}"`)
    await page.waitForFunction(() => (document.querySelector('.hud-caption .hud-text')?.textContent ?? '').length > 3, null, { timeout: 30000 })
    const want = await page.evaluate((id) => { const n = window.__hako.npcs.find((n) => n.id === id); return [...n.lines, ...Object.values(n.phaseLines ?? {}).flat(), ...(n.repeat ?? []).flat()] }, subject.id)
    const shown = await page.$eval('.hud-caption .hud-text', (e) => e.textContent)
    expect(want.includes(shown), `caption text is not one of ${subject.id}'s lines: "${shown.slice(0, 60)}"`)
  })
  await test('watch: Escape in the settings panel closes it but keeps following', async () => {
    await page.click('.hud-settings-toggle')
    await page.focus('.hud-settings input[type=range]')
    await key('Escape'); await page.waitForTimeout(300)
    expect(!(await page.$('.hud-settings')), 'Escape did not close settings')
    expect((await st()).watching === subject.id, 'Escape in the settings panel also stopped following')
  })
  await test('watch: Escape releases the follow and hides the caption', async () => {
    await page.evaluate(() => document.activeElement?.blur?.())
    await key('Escape')
    expect((await st()).watching === null, 'still watching after Escape')
    await page.waitForFunction(() => !document.querySelector('.hud-caption'), null, { timeout: 10000 }).catch(() => {})
    expect(!(await page.$('.hud-caption')), 'caption still shown')
  })
  await test('watch: a nudge of the touchpad keeps following, a scroll lets go, its momentum cannot undo a pick', async () => {
    const pick = () => page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
    await pick()
    await burst(swipe(3, { deltaX: 1, deltaY: 2 }))
    expect((await st()).watching === subject.id, 'a nudge stopped following')
    await burst(swipe(10, { deltaX: 6, deltaY: 9 }))
    expect((await st()).watching === null, 'still watching after a scroll')
    await page.waitForTimeout(250)
    const kept = await page.evaluate((id) => {
      const el = document.querySelector('canvas')
      const scroll = () => { for (let i = 0; i < 10; i++) el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: 6, deltaY: 9 })) }
      scroll()
      window.__hako.selectNpc(id)
      scroll()
      return window.__hako.store.getState().watching === id
    }, subject.id)
    expect(kept, 'the momentum of a scroll dropped the person picked during it')
    await key('Escape')
  })
  await test('watch: a pan key releases the follow', async () => {
    await page.evaluate((id) => window.__hako.selectNpc(id), subject.id)
    await key('KeyD')
    expect((await st()).watching === null, 'still watching after panning')
  })
  // someone in another district: theirs opens, and the camera arrives with them still followed
  const followed = (id, section) => until(() => page.evaluate(([id, section]) => {
    const { rabbit, sim, camera } = window.__hako
    const a = sim.agents.get(id), c = camera()
    const d = Math.hypot(a.x - c.x, a.z - c.z)
    return { ok: rabbit.phase === 'steady' && rabbit.section === section && c.watching === id && d < 3, at: `${rabbit.section || 'hub'}/${rabbit.phase}, watching ${c.watching}, ${d.toFixed(1)} m away, zoom ${c.zoom.toFixed(0)}` }
  }, [id, section]), 80)
  const someoneIn = (section) => page.evaluate((section) => [...window.__hako.sim.agents.values()].find((a) => !a.gone && !a.moving && (a.script?.cast.length ?? 0) < 2 && window.__hako.sectionAt(a.x, a.z) === section)?.id, section)
  await test('watch: following someone in another district opens it', async () => {
    const id = await someoneIn('tokyo')
    await page.evaluate((id) => window.__hako.selectNpc(id), id)
    const r = await followed(id, 'tokyo')
    expect(r.ok, `${id}: ${r.at}`)
    return `${id}: ${r.at}`
  })
  await test('watch: following someone indoors goes into their room, and out again with them', async () => {
    const spots = await page.evaluate(() => { const L = window.__hako.layout; return { room: [L.pub.x, L.pub.z], street: [-20, 12] } })
    const id = await someoneIn('london')
    // hold them in place: their own errands would walk them off
    const hold = (at) => page.evaluate(([id, at]) => { clearInterval(window.__hold); if (!at) return; const f = () => { const a = window.__hako.sim.agents.get(id); a.x = at[0]; a.z = at[1] }; f(); window.__hold = setInterval(f, 5) }, [id, at])
    const layer = (room) => until(() => page.evaluate(([id, room]) => { const { rabbit, camera } = window.__hako; return { ok: rabbit.phase === 'steady' && rabbit.section === 'london' && rabbit.id === room && camera().watching === id, at: `${rabbit.section}/${rabbit.id}/${rabbit.phase}, watching ${camera().watching}` } }, [id, room]), 80)
    try {
      await hold(spots.room)
      await page.evaluate((id) => window.__hako.selectNpc(id), id)
      const inside = await layer('pub')
      expect(inside.ok, `${id} in the pub: ${inside.at}`)
      await hold(spots.street)
      const out = await layer('')
      expect(out.ok, `${id} back outside: ${out.at}`)
    } finally { await hold(null) }
    return id
  })
  await test('watch: a saved view opens the layer that shows it', async () => {
    await goHub()
    const arrived = (section, id, x, z) => until(() => page.evaluate(([section, id, x, z]) => {
      const { rabbit, camera } = window.__hako, c = camera(), d = x === undefined ? 0 : Math.hypot(c.x - x, c.z - z)
      return { ok: rabbit.phase === 'steady' && rabbit.section === section && rabbit.id === id && d < 1, at: `${rabbit.section || 'hub'}/${rabbit.id}/${rabbit.phase}, ${d.toFixed(1)} m off` }
    }, [section, id, x, z]), 80)
    const L = await page.evaluate(() => { const { shrine, pond, marketHall } = window.__hako.layout; return { shrine: [(shrine.x + pond.x) / 2, (shrine.z + pond.z) / 2], hall: [marketHall.x, marketHall.z] } })
    // the desktop guide stays open after a pick, the compact sheet closes itself
    const domClick = (sel, text = '') => page.evaluate(([sel, text]) => [...document.querySelectorAll(sel)].find((b) => b.textContent.includes(text)).click(), [sel, text])
    const card = async (label) => { await domClick('.hud-pamphlet-toggle'); await page.waitForSelector('.hud-sights .hud-dir-item'); await domClick('.hud-sights .hud-dir-item', label); await waitFrames(2); if (await page.$('.hud-sights .hud-dir-item')) await domClick('.hud-pamphlet-toggle') }
    const out = []
    const step = async (what, go, ...want) => { await go(); const r = await arrived(...want); expect(r.ok, `${what}: ${r.at}`); out.push(what) }
    await step('shrine from the overview', () => card('Shrine'), 'tokyo', '', ...L.shrine)
    await step('pub from Tokyo', () => key('Digit5'), 'london', 'pub')
    await step('market hall from the pub', () => key('Digit6'), 'hall', '', ...L.hall)
    await step('whole case', () => key('Digit1'), '', '')
    return out.join(', ')
  })
  await test('watch: a resident picked in the guide on the overview opens their district', async () => {
    await goHub()
    const id = await someoneIn('prague')
    await page.click('.hud-pamphlet-toggle')
    await page.getByRole('button', { name: /^residents$/i }).click()
    const name = await page.evaluate((id) => window.__hako.npcs.find((n) => n.id === id).name, id)
    await page.locator('.hud-dir-item', { has: page.getByText(name, { exact: true }) }).first().click()
    const r = await followed(id, 'prague')
    expect(r.ok, `${id}: ${r.at}`)
    await key('Escape')
    return `${id}: ${r.at}`
  })
  await page.evaluate(() => window.__hako.selectNpc(null))
  await goSection('london')
  await test('npcs: wanderers actually walk', async () => {
    const snap = () => page.evaluate(() => Object.fromEntries([...window.__hako.npcPoses].map(([id, p]) => [id, [p.x, p.z]])))
    const a = await snap()
    await waitFrames(8)
    const b = await snap()
    const moved = Object.keys(b).filter((id) => a[id] && Math.hypot(b[id][0] - a[id][0], b[id][1] - a[id][1]) > 0.05)
    expect(moved.length >= 3, `only ${moved.length} NPC(s) moved over 8 frames`)
    return `${moved.length} moved`
  })

  // ---- cut-away buildings ----
  // Opaque, effectively visible meshes reaching wall height (top above 2.3 m, so curbs and furniture do not count) inside
  // a building's footprint, split by whether they sit on the camera's side of the building (from camYaw) or the far side.
  const tallParts = ({ x, z, hw, hd, rotY, minY = 2.3 }) => page.evaluate(({ x, z, hw, hd, rotY, minY }) => {
    const scene = window.__hako.debug.scene
    scene.updateMatrixWorld(true)
    const yaw = window.__hako.store.getState().camYaw
    // horizontal direction from the focus toward the camera (CameraRig: (c + s, c - s))
    const cdx = (Math.cos(yaw) + Math.sin(yaw)) / Math.SQRT2, cdz = (Math.cos(yaw) - Math.sin(yaw)) / Math.SQRT2
    const shown = (o) => { for (let n = o; n; n = n.parent) { if (!n.visible || n.name === 'character') return false } return true }
    const cr = Math.cos(rotY), sr = Math.sin(rotY)
    let near = 0, far = 0
    const ex = []
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || !shown(o)) return
      const m = Array.isArray(o.material) ? o.material[0] : o.material
      if (!m || m.transparent || m.visible === false) return
      o.geometry.computeBoundingBox()
      const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
      if (bb.max.y < minY || bb.max.y - bb.min.y > 30) return
      const dx = (bb.min.x + bb.max.x) / 2 - x, dz = (bb.min.z + bb.max.z) / 2 - z
      // world offset -> building-local (inverse of a rotY rotation)
      const lx = dx * cr - dz * sr, lz = dx * sr + dz * cr
      if (Math.abs(lx) > hw + 0.3 || Math.abs(lz) > hd + 0.3) return
      if (dx * cdx + dz * cdz > 0.6 * Math.min(hw, hd)) { near++; if (ex.length < 3) ex.push(`(${(x + dx).toFixed(1)},${(z + dz).toFixed(1)}) y ${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)}`) } else far++
    })
    return { near, far, ex }
  }, { x, z, hw, hd, rotY, minY })
  const buildings = await page.evaluate(() => {
    const L = window.__hako.layout
    return [
      { id: 'pub', x: L.pub.x, z: L.pub.z, hw: 4, hd: 3, rotY: L.pub.rotY },
      { id: 'konbini', x: L.konbini.x, z: L.konbini.z, hw: 4, hd: 3, rotY: L.konbini.rotY },
      { id: 'xmas-cottage', x: L.christmasHouse.x, z: L.christmasHouse.z, hw: L.christmasHouse.width / 2, hd: L.christmasHouse.depth / 2, rotY: 0 },
      { id: 'warming-hut', x: L.warmingHut.x, z: L.warmingHut.z, hw: 2.4, hd: 2.0, rotY: L.warmingHut.rotY },
      { id: 'flagship-izakaya', x: L.flagshipIzakaya.x, z: L.flagshipIzakaya.z, hw: 3.8, hd: 2.2, rotY: L.flagshipIzakaya.rotY },
      { id: 'tea-pavilion', x: L.teaPavilion.x, z: L.teaPavilion.z, hw: 2.5, hd: 2.5, rotY: L.teaPavilion.rotY },
      { id: 'double-decker', x: L.doubleDecker.x, z: L.doubleDecker.z, hw: 4.5, hd: 1.25, rotY: L.doubleDecker.rotY, minY: 3.25 },
    ]
  })
  // From outside every building is a closed box at any zoom; inside, only that room is drawn and its camera-side walls are cut away.
  const roomId = { 'xmas-cottage': 'christmasHouse', 'warming-hut': 'warmingHut', 'flagship-izakaya': 'flagshipIzakaya', 'tea-pavilion': 'teaPavilion', 'double-decker': 'doubleDecker' }
  const shownRoot = (id) => page.evaluate((id) => {
    let g = null
    window.__hako.debug.scene.traverse((o) => { if (!g && o.userData.interiorId === id) g = o })
    for (let n = g; n; n = n.parent) if (!n.visible) return false
    return g !== null
  }, id)
  for (const b of buildings) {
    const id = roomId[b.id] ?? b.id
    for (const yaw of b.id === 'pub' ? [0, Math.PI] : [0]) {
      const tag = yaw ? ` (orbited ${Math.round((yaw * 180) / Math.PI)} deg)` : ''
      await test(`rabbit: ${b.id} stays closed from outside, however close${tag}`, async () => {
        await goSection(await page.evaluate(([x, z]) => window.__hako.sectionAt(x, z), [b.x, b.z]))
        await look(b.x, b.z, 110, yaw, 2)
        await waitFrames(6)
        const t = await tallParts(b)
        expect(t.near >= 3, `only ${t.near} tall part(s) on the camera side: the walls dropped without going inside`)
        return `camera side ${t.near}, far side ${t.far}`
      })
      await test(`rabbit: ${b.id} opens once you go inside${tag}`, async () => {
        await page.evaluate((id) => window.__hako.enter(id), id)
        expect(await waitUntilRoom(id), 'never reached the room')
        await look(b.x, b.z, 100, yaw, 2)
        const r = await until(async () => { const t = await tallParts(b); return { ...t, ok: t.near <= 2 } }, 30)
        expect(r.ok, `${r.near} tall part(s) still standing on the camera side, e.g. ${r.ex.join('; ')}`)
        expect(r.far >= 3, `the far walls dropped too (${r.far} tall parts left)`)
        return `camera side ${r.near}, far side ${r.far}`
      })
      await test(`rabbit: ${b.id} hides the rest of the world while inside, and shows it again outside${tag}`, async () => {
        const other = { pub: 'doubleDecker', konbini: 'teaPavilion', flagshipIzakaya: 'konbini', teaPavilion: 'konbini' }[id] ?? 'pub' // a neighbour in the same section
        expect(!(await shownRoot(other)), `${other} is still drawn while inside ${id}`)
        const bodies = await page.evaluate(() => [...window.__hako.sim.agents.values()].filter((a) => !a.gone).length)
        expect(bodies > 0, 'no people to check')
        await page.evaluate(() => window.__hako.leave())
        expect(await waitUntilRoom(''), 'never came back out')
        expect(await shownRoot(other), `${other} stayed hidden after stepping out`)
        expect(await shownRoot(id), `${id} stayed hidden after stepping out`)
        const f = await page.evaluate(() => window.__hako.camera())
        expect(Math.hypot(f.x - b.x, f.z - b.z) < 8, `the camera is not by the building after stepping out (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`)
      })
    }
  }
  await test('rabbit: Esc and the I key climb back out, I goes in near a building', async () => {
    await goSection('london')
    await look(-27, -4.2, 50, 0, 2)
    await key('KeyI')
    expect(await waitUntilRoom('pub'), 'I did not go into the pub')
    await key('Escape')
    expect(await waitUntilRoom(''), 'Esc did not step back out')
  })
  await test('rabbit: inside, the camera stays on the room table and cannot zoom out to the void', async () => {
    await page.evaluate(() => window.__hako.enter('pub')); await waitUntilRoom('pub')
    await look(-27, -4.2, 6, 0, 2)
    await waitFrames(4)
    let c = await cam()
    expect(c.zoom >= 30, `zoomed out to ${c.zoom.toFixed(1)} inside a room`)
    await look(0, 10, 50, 0, 3) // a scripted look far away is pulled back onto the table
    c = await cam()
    expect(Math.hypot(c.x + 27, c.z + 4.2) <= 9.5, `the focus wandered ${Math.hypot(c.x + 27, c.z + 4.2).toFixed(1)} m from the room`)
    await page.evaluate(() => window.__hako.leave()); await waitUntilRoom('')
  })

  // ---- keys ----
  await goHub()
  await test('controls: photo mode P toggles and Escape leaves', async () => {
    await look(0, 10, 38, 0, 1)
    await key('KeyP'); expect((await st()).photo, 'P did not enter photo')
    expect(await page.$eval('.hud', (e) => e.classList.contains('is-photo')), 'HUD not hidden in photo mode')
    await key('Escape'); expect(!(await st()).photo, 'Escape did not leave photo')
  })
  await test('controls: M mutes and unmutes', async () => {
    const a = (await st()).muted
    await key('KeyM'); expect((await st()).muted !== a, 'M did nothing')
    await key('KeyM'); expect((await st()).muted === a, 'M did not restore')
  })
  await test('controls: H toggles the title card', async () => {
    const collapsed = () => page.$eval('.hud-title', (e) => e.classList.contains('is-collapsed'))
    const a = await collapsed()
    await key('KeyH'); await page.waitForTimeout(200); expect((await collapsed()) !== a, 'H did nothing')
    await key('KeyH'); await page.waitForTimeout(200); expect((await collapsed()) === a, 'H did not restore')
  })
  await test('controls: WASD still pans while the volume slider has focus', async () => {
    await look(0, 10, 38, 0, 2)
    await page.click('.hud-settings-toggle')
    await page.focus('.hud-settings input[type=range]')
    const a = await cam()
    await page.keyboard.down('KeyW'); await waitFrames(4); await page.keyboard.up('KeyW'); await waitFrames(1)
    const b = await cam()
    await key('Escape')
    expect(Math.hypot(b.x - a.x, b.z - a.z) > 0.5, 'W ignored while the slider had focus')
  })
  await test('console: no errors during the whole run', async () => {
    const errs = realErrors()
    expect(!errs.length, `${errs.length} error(s): ${errs.slice(0, 3).map((e) => `[${e.at}] ${e.text}`).join(' | ')}`)
  })
  if (!ran) throw new Error(`--tests ${only.source} matches no test`)
  // the audits above only push their failures; add this suite's tests (passes and failures) to the same summary
  const mine = report.logic.slice(logicStart)
  report.logicSummary ??= { total: 0, failed: 0 }
  report.logicSummary.total += mine.length
  report.logicSummary.failed += mine.filter((t) => !t.ok).length
}
