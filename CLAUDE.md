# Hako Window

A 3D miniature in Three.js: a museum diorama in a glass display case that you watch from the outside, like a sim. NPCs walk, follow their schedules and interact with each other and the props; you move a free camera around the case to watch them, and zoom in close enough to see inside the buildings. There is no playable character, no goals, scores or fail states. The point is watching a cozy miniature world go about its evening. The art style is **colored pencil on warm paper**.

**The project will have more maps.** Only one exists so far: **Winter Market** (Fuyu no Ichi), a night-time riverside winter market in three strips: a central **hallway**, a **London** winter market on the west and a **Tokyo** winter market on the east. Everything under `src/world/` was written for that single map. See "Maps" below before adding a second one.

**Naming convention:** the project name pairs two syllables of Japanese with two of English (**Hako Window**: box + window); its maps use Japanese names in Romaji (e.g. `fuyu-no-ichi`). Use lowercase kebab-case for ids and folders, and Title Case for display names. Use English for code identifiers.

## Core theme: a 3D miniature in a museum display case
Every map is a **3D miniature**: a **museum diorama in a glass display case**, viewed with a **freestyle camera**. This is the frame for every decision, on every map:
- **Miniature, not a world.** The map is a handmade model on a wooden plinth with a brass label, under a glass vitrine, standing on a table in a gallery (`scenery/DisplayCase.tsx`, bounds in `LAYOUT.diorama`). Everything drawn, backdrops and sky included, stays inside the case; the sky only shows through the glass (`insideCase()`). Nothing may poke through the glass or hang off the plinth, and there is no "beyond the horizon": distant landmarks are scaled-down set pieces placed inside the case.
- **You watch from outside; there is no player character.** This is an observation sim: the NPCs are the life of the model. They walk their routes, keep their schedules, use the activities (`interact/activities.ts`) and interact with each other, and the visitor watches. Any new feature should give the NPCs something to do or the visitor something to see, not give a player avatar something to do.
- **Freestyle camera is the only point of view.** The visitor moves the camera freely around the model: orbit (Q/R, right-drag sideways), tilt (PageUp/PageDown, right-drag up/down), pan (WASD / arrows, left-drag), reset (Home), zoom from a close-up at figure height out to the whole case on its table, and click a person to follow them. There is no first-person view. Don't add things that only read from one angle or that need a fixed camera; every side of the case gets seen. Zooming out must always land on a framed view of the whole case.
- **Zoom in to see inside.** Buildings are cut-away models: when the camera zooms in close enough, the walls facing the camera and the roof drop away so the interior and the NPCs in it are visible. Visibility is driven by camera zoom and angle, never by a player standing inside.
- **No avatar code left:** the playable character and the first-person view were removed (no WASD walking, click-to-move, emotes, footprints, E prompts or dialogue choices). Code that needs "where the visitor is looking" reads the camera focus, `useWorld.getState().focus` (mutated in place every frame; never subscribe to it), and the person being followed, `watching`.
- **Handmade model look.** Props read as crafted miniatures: colored pencil on warm paper, chunky simple forms, small scale cues. Avoid UI or effects that break the "model under glass" illusion (full-screen skyboxes, infinite ground, fog that hides the case edges from outside).
- New maps get their own display case (their own plinth label and `LAYOUT.diorama`), not a new open world.

`AGENTS.md` is a symlink to this file. Edit `CLAUDE.md` only.

## Git workflow
**Never commit to `main`.** Every change, however small, goes on a new branch (`feat/...`, `fix/...`, `docs/...`) created from `main` before the first edit, and reaches `main` only through a pull request. If you find yourself on `main`, branch first. Run `git branch --show-current` before committing.

## Colour direction
The target look is the **Pastel Comfort** palette (tea green, beige, sage mist, tangerine, clay). The five colours, their `P.*` tokens and usage rules are in [`docs/palette-pastel-comfort.md`](docs/palette-pastel-comfort.md). Read it before choosing or changing any colour.

## Stack
- pnpm (package manager; don't use npm or commit a package-lock.json), Vite 8, React 19, TypeScript 7 (strict, `verbatimModuleSyntax`: use `import type` for types)
- `@react-three/fiber` 9 as the framework, `@react-three/drei` 10 for helpers, `three` 0.187
- `@react-three/postprocessing` 3 / `postprocessing` 6 for bloom and the custom pencil shader
- `zustand` 5 for world state (camera focus and yaw, colliders, the followed NPC, photo / mute)

## Commands
- `pnpm dev`: dev server
- `pnpm build`: typecheck (`tsc -b`) and production build
- `pnpm exec tsc -b --noEmit`: typecheck only
- `node .claude/skills/playtest/playtest.mjs --audits`: scene-wide audits (about a minute) found by raycasting and bounding boxes (walkable void/water, floating or unsupported solids, ground steps, rail leaks, walkable solids, coplanar z-fight). Run after moving anything; fix reports rather than eyeballing.
- `pnpm lint`: oxlint. The only expected warnings are fast-refresh warnings in `props/parts.tsx`.

## Layout
```
src/App.tsx                 Canvas (orthographic, iso camera at +x+y+z), composes everything
src/world/core/             shared contracts: read these first
  palette.ts                P: the ONLY source of colours
  materials.ts              pencil(color): cached toon material with 4-step gradient, plus a world-space surface pass
                            (triplanar pencil tooth, warm/cool hue-shifted ramp, ground-contact darkening, dusted tops)
                            tuned via the shared `pencilSurface` uniforms
                            glow(color, k): unlit, toneMapped:false, >1 colour so it blooms
  layout.ts                 LAYOUT: single source of truth for where everything sits on the map
  store.ts                  useWorld zustand store, resolveMovement() (circle colliders + WORLD bounds)
  useCollider.ts            useCollider(x, z, r): registers a static ground-plane circle collider
src/world/scenery/          ground/paths, river and embankment, twin-tower bridge backdrop, lamps, festoon strings,
                            hallway (hedge kerbs, floor), bunting + paper-lantern strings, big Christmas tree, hall
                            trees, bare trees, yukitsuri pines, bamboo groves, pagoda + Tokyo Tower + domed hall
                            backdrops, gold-lit trees, snow
src/world/props/            shared: glass market hall, sleigh, bells, benches, statue, spiral light tree, pavilions,
                            cocoa hut + standing tables, star flyer
                            west (London): Elizabeth Tower, chalets (MarketStall), pub, double-decker café, black cabs,
                            phone + pillar boxes, ferris wheel, carousel, ice rink + igloo, snowman, festive arch
                            east (Tokyo): Kaminarimon, yatai (Nakamise stalls), shrine + stone lanterns, koi pond, kadomatsu,
                            izakaya alley, vending machines, konbini, illumination tunnel, torii
                            enterable: Enterable.tsx (generic walk-in shell: walls with a door gap, perimeter colliders; zoomed in near it, core/view.ts isCutaway
                            drops the camera-facing walls (from camYaw) and squashes the roof; used by Pub + PubInterior and Konbini + KonbiniInterior;
                            ChristmasHouse is the older bespoke version with the same cut-away)
                            extras: ema wall, bandstand, reindeer pen, signboards, imagawayaki cart, warming hut, path lanterns, pergola, snowman family
                            (parts.tsx = Box/Cyl/Dots/Collide helpers)
src/world/sim/              the people simulation, headless (no React, no three): happening.ts (the chats and performances going on now, for the HUD),
                            core.ts (agents, needs, walking, generator scripts),
                            life.ts (what someone does on their own: `choose()` scores every errand by need, distance and luck), scenes.ts (things
                            people do together: chat, buy, audience, invite, snowballs, tag, meetings, story steps), director.ts (ticks it all, starts
                            meetings and stories), cat.ts (the market cat), people.ts (data: roles, friends, talks, meetings, stories), types.ts
src/world/characters/       Character (chibi mesh + anim; CharacterParts, HeldItem), CatModel, Npcs (draws sim agents, no behaviour), npcData.ts (names,
                            overheard lines, outfits, routes, schedules, hobbies; click a person to follow them), CameraRig (the free camera: pan, orbit, tilt, zoom,
                            follow the watched NPC; writes useWorld.getState().focus every frame)
src/world/fx/               Lighting (moon + hemisphere + fog), PencilEffects (Bloom, then a
                            custom PencilEffect: wobbly Sobel outlines, paper grain, pencil
                            tooth streaks, sparse hatching in deep shadow whose strokes follow nearby luminance contours, pastel grade, vignette,
                            depth-based miniature focus blur around the camera focus that scales with zoom and is off at the whole-case view).
                            Bloom intensity eases down with zoom. Characters draw a soft contact-shadow disc (Character.tsx)
src/audio/ambience.ts       procedural Web Audio (wind, crowd murmur, caption blips, a sparse generative music box that ducks while a caption plays); started on first key/click, M mutes
src/world/fx/               also AmbientAudio (starts audio, mixes by the camera focus)
src/world/scenery/DisplayCase.tsx  the map is a museum diorama: wooden plinth with a brass label, glass vitrine, table and gallery floor (bounds in
                            LAYOUT.diorama). Its backdrop writes stencil 1; Sky materials use insideCase() (displayCaseShared.ts) so the night sky only shows
                            through the glass. Camera-side panes fade in below zoom CASE_ZOOM_SHOW, where CameraRig also eases the view onto the case centre
src/world/scenery/Fireflies.tsx  glowing motes over the koi pond and bamboo; Snow.tsx runs on the GPU (vertex shader patched into PointsMaterial)
src/world/core/regions.ts regionAt(x, z): named areas from LAYOUT.regions (first rect wins, strip fallback); the HUD title card shows the area at the camera focus
src/world/core/nav.ts       grid A* built from the colliders: findPath(), and steerTarget(follower, ...) used by NPC routes and hobby outings
src/world/core/camInput.ts  camera commands from the HUD (held zoom / orbit / tilt, reset, snap, cycle, zoomTo), read by CameraRig every frame
src/world/core/view.ts      isCutaway(x, z, zoom): true when the camera zoom is past CUTAWAY_ZOOM (55) and the focus is within CUTAWAY_RANGE (12 m); walk-in buildings open up
src/world/core/debug.ts     window.__hako (dev only): look(x, z, zoom?, yaw?, pitch?), selectNpc(id), camera(), store, layout, findPath, npcs, activities, debug.scene
src/world/core/quality.ts   quality.level (0-2) set by App's PerformanceMonitor; Snow and Fireflies draw PARTICLE_SHARE[level] of their particles
src/world/core/motion.ts    motion.reduced is prefers-reduced-motion or the "calm motion" setting (calms gusts, snow and rides, stops camera coasting; `calm-motion` class on <html> for CSS); App pauses the frameloop while the tab is hidden
src/world/core/wind.ts      gust(t): shared 0..1 wind swell driving snow drift, breath puffs and the wind audio bed
src/world/core/settings.ts  useSettings: volumes, render scale (auto | 1..3x), particles, camera inertia, captions, calm motion and the idle tour, persisted in localStorage; edited in the HUD's settings panel. App reads it for dpr,
                            AmbientAudio feeds the volume to audio/ambience.ts setVolume()
src/world/core/phase.ts     marketPhase(t): 3 phases of 90 s for NPC schedules and beats (not the light)
src/world/core/daycycle.ts  the day / night clock: 6 phases (evening, night, pre-dawn, sunrise, day, golden hour) of 10 real minutes each; the settings
                            panel can jump to a phase or hold it (selectDayPhase, setDayLocked); dev: __hako.pinDay(u)
src/world/core/events.ts    evening beats keyed to the phase (phase chime + lamp glow, hall bell, lantern release, fireworks over the river);
                            tickEvents(t) per frame, fx/EventFx.tsx draws them. Dev: __hako.fireBeat(id), skipToPhase, pinPhase, holdEvents
src/world/fx/WarmLights.tsx fake warm lamp light: picks the nearest lamps/lanterns/interiors (from LAYOUT) to the camera focus each frame
                            and feeds them to the pencil surface pass (uPmLight* in core/materials.ts); no real pointLights
src/world/props/Vignettes.tsx  tiny hidden scenes (LAYOUT.vignettes) placed out of the default view, to reward zooming and orbiting
src/world/scenery/Sparkle.tsx, flicker.ts   snow glints; useFlicker() for instanced glow meshes (lamps, paper lanterns)
src/world/scenery/Smoke.tsx, RiverMist.tsx, RiverFx.tsx   chimney/stall smoke + embers, drifting river mist, ice floes + moon glints
src/world/props/Motion.tsx  <Sway>: pivoted wind/idle swing for signs, noren, lanterns (reads gust(t), honours motion.reduced)
src/world/fx/Sky.tsx, SkyLanterns.tsx   stars + aurora + moon + shooting stars (camera-attached), rising sky lanterns
src/world/interact/bursts.ts  spawn({kind: heart|steam|note|sparkle|snow|ripple|ember}); drained by BurstEffects.tsx's pool
src/world/fx/Breath.tsx     NPC breath puffs near the camera focus; App.tsx PerformanceMonitor scales dpr and MSAA
src/world/interact/         activities.ts: ACTIVITIES, the one table of things people do (bells, benches, reindeer, cocoa, fires, tables...); NPCs
                            with `hobbies` (npcData.ts, wanderers only) walk to free ones, do them for a while (emote, sound, burst) and carry on.
                            BurstEffects.tsx draws the bursts. Add new things to do there.
src/world/fx/               also PhotoMode (P, Enter saves PNG), Whispers (stall phrases)
                            Keys: WASD / arrows pan, + / - zoom, Q/R orbit, Z/X snap-orbit, PgUp/PgDn tilt, wheel zoom, Home reset, Esc stop following,
                            1-6 postcard vantage points, [ / ] follow the previous / next person, P photo (Enter saves, Space pauses, Esc leaves), M mute, H hide the title card. Mouse: left-drag pans (so does middle), right- or Shift-drag orbits and tilts, double-click zooms in / out. Touch: one finger drags (with fling), pinch zooms, twist orbits, a two-finger vertical swipe tilts, double-tap zooms, tapping near a person follows them (all in CameraRig); Recenter and an optional zoom / orbit / tilt pad are fed through core/camInput.ts
src/ui/Hud.tsx              DOM overlay: region title card + controls hint, sound / settings buttons, hovered NPC name, typewriter caption
                            of the followed NPC's overheard lines. Touch or narrow screens get a compact layout (bottom dock, bottom sheets,
                            one-time gesture card; parts in ui/TouchHud.tsx); keep touch targets at 44 px or more. The pamphlet has a "Now" tab (sim/happening.ts)
src/ui/useIdleTour.ts       optional (off by default) hands-free tour: after 45 s without input it follows one person after another; any input
                            ends it (dev: __hako.debug.tourIdleS shortens the wait)
```

## Conventions
- **Coordinates:** XZ ground plane with Y up, 1 unit ≈ 1 m. The camera looks from (+x, +y, +z), so -Z is far (top of screen) and +Z is near. At the default camera yaw, screen-up is world (-1, 0, -1); the camera orbits, so the default view is what layout rules aim at.
- **Map:** river and bridge at z ≈ -16 (not walkable; `WORLD` clamps z ≥ -11), `WORLD` is x ±40, z -11..41. Everything drawn, backdrops included, must stay inside the display case (`LAYOUT.diorama`: x ±56, z -42..47, glass top y 30); the river, bridge, grass and far bank run edge to edge of it. Three strips side by side:
  - **Centre = hallway** (|x| < 5, z -10.5..33): a straight promenade lined by low hedge kerbs (`scenery/Hallway.tsx`) with openings onto side lanes (`LAYOUT.hallway.gaps`), two lamp rows and festoons strung across. Big tree (0, -3), statue (0, 7) and light tree (0, 18) stand on its axis; the glass market hall closes the south end (0, 36.5). Keep the axis walkable and the kerb gaps clear.
  - **West = London winter market**: Elizabeth Tower, pub, red double-decker café, black cabs, phone and pillar boxes (north); London-Eye-style wheel and carousel; ice rink + igloo; Winter Wonderland chalet street with a festive arch and bunting (south). The Greenwich dome backdrop sits beyond the west edge and Tower Bridge spans the river.
  - **East = Tokyo winter market**: Kaminarimon gate leading down the Nakamise lane (yatai under paper lanterns) to a south-facing shrine; cocoa/amazake hut, koi pond, star flyer; an illumination tunnel; an izakaya alley with a torii; vending machines and a konbini in the south-east. A pagoda and Tokyo Tower stand across the river (north-east).
  - Things facing the camera should face **+z or +x**: the default view looks from the south-east, so a shrine or stall front that faces -x or -z shows only its back. Deliberate exceptions: rows that face each other across a lane (chalet row at z 24.8, yatai row at z -1.1, izakaya row B) so one row always shows its back, and the market hall's open front (-z). Single pieces (benches, signboards) should face +x or +z.
  Put new things in `LAYOUT` first, in the strip that matches their theme.
- **Colour and materials:** always use `P.*` with `pencil()` / `glow()`. Don't create ad-hoc materials unless you need transparency (e.g. the hall glass). Pick a surface preset with `pencil(P.x, { kind })` or `kind="..."` on `Box`/`Cyl`: `snow` (snow caps, drifts, ice; `Box`/`Cyl` in `P.snow` get it automatically), `foliage` (pine, hedges, garlands, bushes, leaf tufts), `paper` (noren, awnings, bunting, shide, canopies); leave the rest `default`. Steam and smoke stay `default`. If you clone a pencil material and set your own `onBeforeCompile` (wind sway), call `applyPencilSurface(shader, kind)` first and set a `customProgramCacheKey`, as `scenery/windSway.ts` does.
- **Collision:** anything solid calls `useCollider` (or `<Collide>` / `<Collider>`). Long objects use several circles, spaced so an NPC (radius 0.4, as `resolveMovement(x, z, 0.4)` in `Npcs.tsx`) cannot slip between two (rule of thumb: spacing <= 2 * (r + 0.4) - 0.5, and a fence chain of r 0.3 every 0.8 m). Keep gates >= 2 m wide. Run `playtest.mjs --audits` after adding fences or buildings: it fails on rails an NPC can cross and on sealed pockets. Standing NPCs register a 0.4 m collider; wanderers do not, but they still go through `resolveMovement`. NPCs (routes and hobby outings) path around colliders with `core/nav.ts`; keep waypoints off colliders, because a waypoint inside one is snapped to the nearest free cell.
- **Layering flat things:** ground decals, rugs, slabs and sheens that overlap must sit >= 10 mm apart in y or they z-fight (flicker) on weak GPUs. `playtest.mjs --zfight --no-shots` (or `--audits`) lists coplanar overlaps.
- **Performance:** use `instancedMesh` for repeated small items (bulbs, baubles, cobbles) and `useMemo` geometries. Few real `pointLight`s; glow + bloom fake the rest. Per-frame logic goes in `useFrame` with refs; read the store with `useWorld.getState()`, never with React re-renders.
- **Walls near the camera** (+x / +z sides) must stay low, or they hide what's behind them.
- **Pencil shader tuning:** uniforms `uOutline`, `uHatch`, `uGrain` in `fx/PencilEffects.tsx` (screen space); surface tooth and the warm/cool ramp live in `pencilSurface` in `core/materials.ts` (world space, sticks to meshes). Don't raise both streak layers at once or they double up. The night scene is mostly dark, so keep hatching thresholds low or it covers everything like a net.

## People simulation (`src/world/sim/`)
- **The sim decides, characters/ draws.** `tickSim` runs once per frame (from `Npcs.tsx`); `Person` components only read their `Agent`. Never put behaviour in a component, or React / three imports in `sim/`.
- **Behaviour is generator scripts.** `yield` waits one tick, `yield* wait(s)`, `yield* goTo(a, x, z, speed)`. A `Script` owns its `cast`; `run(name, cast, make)` takes people from their `life` script and `join` / `leave` change the cast. Put releases (claims, queue places) in `finally`: a script that is cut short still runs it. Only recruit people with `a.free`. Never `run()` a scene from inside a cast member's own script: set `a.next` and return.
- **Needs** (warmth, food, fun, company, rest; 0..1) drain over time, and errands fill them. They only steer what people choose; never show them as scores or bars.
- **Adding a scene:** write the generator in `scenes.ts`, offer it in `choose()` (life.ts) or start it in `director.ts`, and add a check to `.claude/skills/playtest/sim.mjs`.
- **Colliders:** people who can leave their spot (`roams`, wanderers, scheduled) have none, so the nav grid is not rebuilt as they move; `stepElbows` keeps them apart.
- **Visitors:** NPCs with `visitor?: { stay?: [min, max] }` in `npcData.ts` start `gone` (not drawn, clicked, recruited or counted by any loop: every `sim.agents` loop must skip `a.gone`). `director.ts` `stepVisitors` brings each back at a staggered time through a random `LAYOUT.gates` entry (`arrive` script: `walkStraight` from `out` to the threshold, which ignores colliders and the world clamp, then `goTo` inward, then `life`). After the stay a `leave` script walks to the nearest gate and out, and its `finally` scrubs queues, audiences, ride queues, `occupied` and `reserved`, releases the camera follow, and sets `gone`. With no gates, visitors simply stay out. Never use `walkStraight` inside the map.
- **Testing:** `node .claude/skills/playtest/sim.mjs [--verbose]` fast-forwards two evenings without drawing and checks what people did. In the console: `__hako.ff(secs)`, `__hako.simReport()`.

## Maps
- **Now:** one map (Winter Market, with its London / hallway / Tokyo strips). `LAYOUT`, `WORLD` bounds, `scenery/`, `props/`, `npcData.ts`, the lighting mood and the HUD title all belong to it.
- **Later:** each map gets its own folder named by its Romaji id (e.g. `src/maps/fuyu-no-ichi/`) holding its layout, bounds, scenery, props, NPCs and mood (lighting, fog, palette accents). Shared code (`core/` materials, store, colliders, view, `characters/Character`, CameraRig, `fx/PencilEffects`, the HUD) stays map-agnostic.
- Don't do this split up front. Do it when the second map is actually added. Until then, avoid new hard-coded Winter Market assumptions in shared code (e.g. read positions from `LAYOUT`, not literals).

## Enterable buildings
Walk-in buildings: Xmas cottage (bespoke), Pub and Konbini (via `props/Enterable.tsx`). NPCs walk in and use them (pub bar and fire, konbini oden, cottage fireplace); the visitor sees inside by zooming in: when the camera zoom passes `CUTAWAY_ZOOM` and the focus is within `CUTAWAY_RANGE` of the building (`core/view.ts` `isCutaway`), the walls facing the camera (decided per frame from `camYaw`, so it works at every orbit) ease down to a curb and the roof squashes flat; zoomed out they stand again. To make another building enterable, render `<Enterable x z rotY W D wallH wall trim floor windows roof interior>` (rotY a multiple of PI/2), put everything above the walls (upper floor, roof, sign band) in `roof` and furniture in `interior`, and register furniture with `LocalColliders`. Rules:
- Walls get 0.3 m collider circles (r 0.3), the door gap is 2 m. Walls are thick, so the walkable interior is about 0.7 m smaller on every side: size the footprint accordingly (pub 8 x 6, konbini 8 x 6).
- NPCs and activity spots must stand on open floor, not in pockets behind a counter or between shelves: nav pads colliders by 0.4 and an NPC is itself a collider, so a spot with less than ~1.6 m clear around it fails the `npcs: reachable` check.
- The interior must read from the camera when zoomed in: whichever walls face the camera drop, so from the default view the +x / +z walls go; keep tall furniture (shelves, bar back, fireplace) against the back (-x/-z in the world) walls and below ~2.3 m, and leave the camera-side floor open so the NPCs inside are visible. The logic suite's `cutaway:` tests count tall parts on the camera side.
- Add an `-inside` `STOPS` entry in `playtest.mjs` for each interior (zoom 90, plus an orbited one) and add the building to the `cutaway:` tests.

## Adding an NPC
Add an entry to `src/world/characters/npcData.ts` (name, outfit, `lines` and optional `repeat` conversations, optional `schedule` per phase, optional `hobbies` for wanderers, either a fixed spot or waypoints). Lines are **overheard**: when the visitor clicks the NPC, the camera follows them and the HUD caption types their lines out in a loop, so write them as small talk to a companion or neighbour, never addressed to the visitor; there are no questions or choices. Every NPC also needs a `PEOPLE` entry in `src/world/sim/people.ts` (role, friends, needs; what a vendor sells), and friends deserve a `Talk` of their own there. NPCs then chat, shop, watch buskers, play and walk off to activities by themselves. Keep waypoints off colliders and out of the river. Full rules are in the `add-npc` skill.

## Verifying visually
There is no GPU in the headless environment (≈1–2 fps), so movement in screenshots looks slow. Use `node .claude/skills/screenshot/shot.mjs --out /tmp/shot.png [--eval "__hako.look(x, z, zoom, yaw)"] [--frames 16]` to frame a spot (zoom 90 near a walk-in building shows it cut away), or `--eval "__hako.selectNpc('id')"` to follow an NPC with their caption. Waits are counted in rendered frames; take several views in one boot with `--batch "a.png=expr ;; b.png=expr"`. Both scripts pin the render scale to 1x (`--dpr`) and share `.claude/skills/playtest/harness.mjs`. It runs the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl` and starts `pnpm dev` if needed. Then open the PNG.

## Claude tooling (`.claude/`)
- **Skills:** `check` (typecheck, lint, build), `screenshot`, `playtest` (camera tour via `__hako.look` + logic suite), `visual-hunt`, `logic-hunt`, `stress-test` (both hunts, fix, verify), `add-npc`, `add-prop`.
- **Models (no Opus, ever):** run the main session on **Sonnet 5.5** (medium effort) and never switch it to Opus. Subagents are **Haiku 5.5** or **Sonnet 5.5** only; never set `model: opus`, never pass `model: "opus"` to the Agent tool, and never inherit Opus. The routing:
  - **Haiku** for mechanical, read-only or run-and-report work: search and scoping, audits, log/diff summaries, typecheck/lint/build, screenshots, visual review shards. Agents inherit nothing implicitly: they have narrow tool allowlists and **no `Agent` tool**, so they cannot spawn workers. Keep each Haiku task tightly scoped (well under 100K tokens of input); Haiku pricing jumps about 5x above that.
  - **Sonnet** for anything that writes or judges: code edits (including fix-pass workers), multi-file changes, NPC writing, open-ended research. Haiku over-reports and botches nuanced multi-file edits, and the rework costs more than it saves.
  - **General-purpose agents** (the built-in `general-purpose` type, or any agent without a pinned `model:`) must always be given an explicit `model` on the Agent call, chosen by the task: `haiku` for read-only, mechanical or run-and-report work, `sonnet` for anything that writes or judges. Never leave it unset (it would inherit the parent) and never `opus`.
  - The main Sonnet thread verifies every subagent finding before acting on it.
  - Set `model:` in each agent's frontmatter (`.claude/agents/*.md`); override per call with the Agent tool's `model` only to `haiku` or `sonnet`.
- **Agents:** use them to keep logs and lookups out of the main context.
  - Haiku: `checker` (runs the checks, returns failures as `path:line`), `screenshotter`, `auditor` (read-only pre-publish audit; run before pushing), `docs-auditor` (checks docs against the code), `scout` ("where is X", "is (x, z) free?"), `bug-hunter`, `placement-auditor`, `layout-auditor`, `npc-auditor`.
  - Sonnet: `npc-writer` (adds or edits NPCs in `npcData.ts`), `map-researcher` (web research and proposals), `map-builder` (adds props and layout entries), `bug-fixer` (fixes reported bugs), `visual-polisher` (palette and lighting changes), `docs-writer` (updates README, docs/ and CHANGELOG.md to match the code).
  - Haiku: `palette-auditor` (finds colours that are not in `P` or clash with the Pastel Comfort doc), `perf-auditor` (instancing, per-frame allocations, light and draw-call counts).
- When you change a convention above, update the matching skill too.
