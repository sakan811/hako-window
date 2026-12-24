# Architecture and file map

Read on demand, not every session. Core rules live in [`CLAUDE.md`](../../CLAUDE.md).

```
src/App.tsx                 Canvas (orthographic, iso camera at +x+y+z), composes everything
src/world/core/             shared contracts: read these first
  palette.ts                P: the ONLY source of colours
  materials.ts              lightPoolMaterial(map, color, opacity, ...): shared factory for the lamp / lantern light pools; pencil(color): cached toon material with 4-step gradient, plus a world-space surface pass
                            (triplanar pencil tooth, warm/cool hue-shifted ramp, ground-contact darkening, dusted tops)
                            tuned via the shared `pencilSurface` uniforms
                            glow(color, k): unlit, toneMapped:false, >1 colour so it blooms
  layout.ts                 LAYOUT: single source of truth for where everything sits on the map
  store.ts                  useWorld zustand store, WORLD (x ±40, z -86..122) and NO_GO, resolveMovement() (circle colliders + WORLD bounds);
                            collider adds/removes in one tick are batched into one store update (queueCollider)
  sections.ts               SECTIONS: the nine districts (bounds, camera start, zoom, overview tile); rabbit.ts layers: hub, district, room
  useCollider.ts            useCollider(x, z, r): registers a static ground-plane circle collider
src/world/scenery/          ground/paths, river and embankment, twin-tower bridge backdrop, lamps, festoon strings,
                            hallway (hedge kerbs, floor), bunting + paper-lantern strings, big Christmas tree, hall
                            trees, bare trees, yukitsuri pines, bamboo groves, pagoda + Tokyo Tower + domed hall
                            backdrops, gold-lit trees, snow
src/world/props/            shared: glass market hall, sleigh, bells, benches, statue, spiral light tree, pavilions,
                            cocoa hut + standing tables, star flyer (37.0, 13.5, 9.5 m mast: south-east green, clear of the Nakamise lane's sight line)
                            west (London): Elizabeth Tower, chalets (MarketStall), pub, double-decker café, black cabs,
                            phone + pillar boxes, ferris wheel, carousel, ice rink + igloo, snowman, festive arch
                            east (Tokyo): Kaminarimon, yatai (Nakamise stalls), shrine + stone lanterns, koi pond, kadomatsu,
                            izakaya alley, vending machines, konbini, illumination tunnel, torii
                            enterable: Enterable.tsx (generic walk-in shell: walls with a door gap, perimeter colliders; a rabbit hole: click it (InteriorDoor.tsx) and core/rabbit.ts
                            hides the rest of the world and drops you into the room, where core/view.ts isCutaway drops the camera-facing walls (from camYaw)
                            and squashes the roof; `annex` rooms (Annex.tsx, PubAnnex / KonbiniAnnex / IzakayaAnnex) exist only inside; ChristmasHouse and
                            DoubleDecker are bespoke versions with the same cut-away)
                            extras: ema wall, bandstand, reindeer pen, signboards, imagawayaki cart, warming hut, path lanterns, pergola, snowman family
                            (parts.tsx = Box/Cyl/Dots/Collide helpers)
src/world/sim/              the people simulation, headless (no React, no three): happening.ts (the chats and performances going on now, for the HUD),
                            core.ts (agents, needs, walking, generator scripts),
                            life.ts (what someone does on their own: `choose()` scores every errand by need, distance and luck), scenes.ts (things
                            people do together: chat, buy, audience, invite, snowballs, tag, meetings, story steps), director.ts (ticks it all, starts
                            meetings and stories), cat.ts (the market cat), people.ts (data: roles, friends, talks, meetings, stories), types.ts
src/world/characters/mergeBody.ts  draws a figure as one skinned mesh: the groups Character.tsx poses are its bones, colours are per vertex. A part the animation moves by its own ref needs
                            `userData={MOVES}`; one that swaps its shape or comes and goes needs `LOOSE`. `?batch=off` (dev) draws the parts one by one
src/world/characters/       Character (chibi mesh + anim; CharacterParts, HeldItem), CatModel, Npcs (draws sim agents, no behaviour), npcData.ts (names,
                            overheard lines, outfits, routes, schedules, hobbies; click a person to follow them), CameraRig (the free camera: pan, orbit, tilt, zoom,
                            follow the watched NPC; writes useWorld.getState().focus every frame)
src/world/fx/               Lighting (moon + hemisphere + fog; the shadow map is fitted to the room, section or case on show; the wall behind a district brightens with the day), PencilEffects (Bloom, then a
                            custom PencilEffect: wobbly Sobel outlines, paper grain, pencil
                            tooth streaks, sparse hatching in deep shadow whose strokes follow nearby luminance contours, pastel grade, vignette,
                            depth-based miniature focus blur around the camera focus that scales with zoom and is off at the whole-case view).
                            Bloom intensity eases down with zoom. Characters draw a soft contact-shadow disc (Character.tsx)
src/audio/ambience.ts       procedural Web Audio (wind, crowd murmur, caption blips, a music box that plays traditional carols between loose notes and ducks while a caption plays); started on first key/click, M mutes
src/audio/carols.ts         the carols as [MIDI note, beats] pairs (public-domain tunes only); near carol singers they play back to back
src/world/fx/PencilEffects.tsx  trimNormalPass(): the outline pass skips points, `userData.noNormalPass` and parts under 3 pen strokes across, and shows `normalPassOnly` meshes
src/world/fx/AoPass.tsx     corner shading (n8ao) in a chunk of its own: touch screens never download it, desktops fetch it beside the scene and low tiers switch it off. The `treeshake` rule in vite.config.ts keeps it out of the first load
src/world/fx/               also AmbientAudio (starts audio, mixes by the camera focus)
src/world/scenery/FarBankRocks.tsx  instanced jittered low-poly boulders (snow caps) and faceted pines on the far bank (LAYOUT.farBank, tier-scaled)
src/world/scenery/DisplayCase.tsx  (also draws thin soil strata bands on the plinth edge)  the map is a museum diorama: wooden plinth with a brass label, glass vitrine, table and gallery floor (bounds in
                            LAYOUT.diorama). Its backdrop writes stencil 1; Sky materials use insideCase() (displayCaseShared.ts) so the night sky only shows
                            through the glass. Camera-side panes fade in below zoom CASE_ZOOM_SHOW. On the overview CameraRig lets the visitor pan at every zoom (HUB_PAN_FIT keeps the case on screen) and eases back to the case centre when they zoom all the way out
src/world/scenery/Fireflies.tsx  glowing motes over the koi pond and bamboo; Snow.tsx runs on the GPU (vertex shader patched into PointsMaterial)
src/world/core/regions.ts regionAt(x, z): named areas from LAYOUT.regions (first rect wins, strip fallback); the HUD title card shows the area at the camera focus
src/world/core/nav.ts       grid A* built from the colliders: findPath(), and steerTarget(follower, ...) used by NPC routes and hobby outings
src/world/core/camInput.ts  camera commands from the HUD (held zoom / orbit / tilt, reset, snap, cycle, zoomTo), read by CameraRig every frame
src/world/core/view.ts      isCutaway(x, z): true for the building you have gone into (walk-in buildings open up only then); activeInteriorAt() feeds interior light and audio (only while you are inside a room)
src/world/core/rabbit.ts    the rabbit hole: enterInterior / leaveInterior / toggleInterior, the veil timeline (tickRabbit, from CameraRig), isolate() / restore() of the scene, ROOM_ZOOM / ROOM_PAN, roomZoom(id) (a room's zoom, stepped back on small screens), viewSize; useRabbit store for the HUD (ui/RabbitUi.tsx: loading card, hover hint)
src/world/core/interiors.ts INTERIORS (ids, names, kinds; `InteriorId` is typed from it), ANNEX_RECTS (floor of each building's annex rooms, which count as indoors only while you are inside), the floor-plan registry (registerFootprint, interiorAt, insideFootprint, doorFront, nearestInterior)
src/world/core/tour.ts      the guided tour: useTour store (off / playing / paused / away), framing of each stop, tickTour (called by fx/EventFx.tsx); dev: __hako.tour. See `docs/features/guided-tour.md`
src/world/core/tourStops.ts TOUR_STOPS: the itinerary, one stop per named area and room plus district openers and the two looks at the whole case
src/world/sim/ids.ts        ids of people the sim treats specially (skaters, the pigeon feeder); warns in dev if one is missing from NPCS
src/world/sections/         one lazy-loaded chunk per district (HallSection, LondonSection, TokyoSection, StrasbourgSection, NurembergSection, PragueSection, ViennaSection, RiverSection, GroveSection); index.tsx (`ActiveSection`) mounts only the entered one
src/world/scenery/OverviewHub.tsx, SectionStage.tsx  the overview table with a clickable tile per section, and the plinth a district stands on
src/world/scenery/RoomStage.tsx  the round table a room stands on while you are inside
src/world/scenery/StaticBatch.tsx merges the props below it that never move into one mesh per material, shadow setting and 26 m square; the originals stay hidden in the tree.
                            A group that moves or drops as one (a ride's wheel, a lamp, a building's roof) is marked `userData={RIGID}` (core/batches.ts) and merged inside itself; a part that moves on its own is marked `LIVE` or `name="animated"`. Hide what goes away in a RIGID group, never unmount it. `?batch=off` (dev) draws every prop on its own, as the audits do.
                            One more merged mesh per square (`normalPassOnly`) stands in for them in the outline pass; core/batches.ts tells fx/PencilEffects.tsx to look again
src/world/scenery/Swept.tsx frees every geometry below it when it unmounts; wraps each section and each room's inside-only parts
src/world/core/mapConfig.ts the current map as data (id, name, bounds, strips, regions): the groundwork for a second map, see `docs/features/maps.md`
src/world/core/footbridge.ts height of the footbridge deck under a point; Npcs.tsx lifts walkers by it (the nav grid is flat)
src/world/sim/dog.ts, characters/DogModel.tsx  the visitor's dog on its lead: state in the sim, drawing in characters/
src/world/sim/lamplight.ts  the lamplighter's hand-off between the sim and scenery/Lamps.tsx
src/world/core/math.ts      clamp01, lerp, ease, smoothstep, easeTo: the one copy of these number helpers (import, never redefine)
src/world/core/debug.ts     window.__hako (dev only): look(x, z, zoom?, yaw?, pitch?), selectNpc(id), camera(), store, layout, findPath, npcs, activities, debug.scene
src/world/core/quality.ts   quality.level (0-2) set by App's PerformanceMonitor; Snow and Fireflies draw PARTICLE_SHARE[level] of their particles
src/world/core/tierHold.ts  settles the PerformanceMonitor on the lower tier when a machine keeps switching between two (per section)
src/world/core/motion.ts    motion.reduced is prefers-reduced-motion or the "calm motion" setting (calms gusts, snow and rides, stops camera coasting; `calm-motion` class on <html> for CSS); App pauses the frameloop while the tab is hidden
src/world/core/wind.ts      gust(t): shared 0..1 wind swell driving snow drift, breath puffs and the wind audio bed
src/world/core/settings.ts  useSettings: volumes, mute (read and set it through useWorld), render scale (auto | 1..3x), particles, camera inertia, captions, calm motion, random events (`surprises`), Christmas mode (only 'on' is kept) and follow people when idle, persisted in localStorage; `reset()` puts them all back; edited in the HUD's settings panel. App reads it for dpr,
                            AmbientAudio feeds the volume to audio/ambience.ts setVolume()
src/world/core/phase.ts     marketPhase(t): 3 phases of 90 s for NPC schedules and beats (not the light)
src/world/core/christmas.ts isChristmas(): Christmas mode, on by itself on 24 and 25 December (visitor's calendar) or by the settings switch (dev date: ?xmas=1 / ?xmas=0). In it the market waits at dusk
                            (18:00) through the visitor's daylight hours, bulbs stay lit by day (daycycle.ts), and midnight rings the bells (events.ts 'midnight')
src/world/core/moments.ts   CHRISTMAS_MOMENTS: the hours a visitor can jump to in Christmas mode (the guide's Events tab); playMoment sets the day clock and the market clock just before
                            the beats of that hour
src/world/core/daycycle.ts  the day / night clock: follows the visitor's local time at real speed; 6 phases (evening 17:30, night 19:30, pre-dawn 03:30,
                            sunrise 05:30, day 07:30, golden hour 15:30). The settings panel sets a time, jumps to a phase, holds it or
                            syncs back (setDayHour, selectDayPhase, setDayLocked, syncDayToReal); dev: __hako.pinDay(u)
src/world/core/events.ts    evening beats keyed to the phase (phase chime + lamp glow, hall bell, lantern release, fireworks over the river);
                            tickEvents(t) per frame, fx/EventFx.tsx draws them. Dev: __hako.fireBeat(id), skipToPhase, pinPhase, holdEvents
src/world/core/sights.ts    SIGHTS: the 29 events a visitor can pick (the guide's Events tab), each with its hours, place and what it starts: something overhead (`sky`),
                            a scene for the townspeople (`scene`, via sim/cues.ts) or a clock beat (`beat`). playSight(s, t) sets the clock, goes there and starts it;
                            tickSights(t) starts one that suits the hour every 50-80 s (settings `surprises`). Dev: __hako.sights, playSight(id), holdEvents({ sight: 0..1 })
src/world/core/lightSources.ts  LIGHT_SOURCES: the one list of warm lights (ground pool, light on surfaces, and the room it belongs to); scenery/LightPools.tsx draws the pools, fx/WarmLights.tsx feeds the wash. Add a lamp or lit room here
src/world/fx/WarmLights.tsx fake warm lamp light: picks the active section's lamps/lanterns/interiors (core/lightSources.ts) nearest the camera focus each frame
                            and feeds them to the pencil surface pass (uPmLight* in core/materials.ts); no real pointLights
src/world/props/PocketProps.tsx  small fillers on formerly empty grass (LAYOUT.pockets): park benches (Tokyo one with tea cups), snow-capped planters, kid snowmen, a chestnut roaster and an east snowman; benches and the roaster are ACTIVITIES
src/world/props/LawnScenes.tsx  six themed corner-lawn scenes on the base-board margin beyond the fence (LAYOUT.lawnScenes): SW London picnic, sledge pile, woodpile; SE Tokyo jizo row with red bibs, bamboo fence and stepping stones, tea bench + stone lantern. Each scene also carries accent props (parasol, pennant pole, snowman; mini torii, lantern pole, pinwheels). Not walkable; Trees.tsx clears pines 5.2 x 4.6 m round them (`LAWN_CLEAR_*`); people look at them from viewing spots just inside the fence (`lawn-*` in `interact/activities.ts`)
src/world/scenery/NorthStreet.tsx  the North main street (z -80..-42.4), mounted in both Strasbourg and Nuremberg: cobbles, hedge kerbs with side openings, piers, lanterns and the closing hedge at z -80, with colliders
src/world/scenery/StrasbourgStreet.tsx  ground of the Strasbourg half: cobbled lanes, the Christmas square and tree inlay, the frozen canal, snow dusting (LAYOUT.strasbourg)
src/world/props/Cathedral.tsx  Notre-Dame of Strasbourg: pink sandstone facade with rose window, two towers, nave, and the single ~25 m spire on the west tower; footprint colliders (`StrasbourgCathedral`)
src/world/props/PetiteFrance.tsx  tall half-timbered houses (LAYOUT.strasbourg.houses; `NurembergHouses` reuses the builder for LAYOUT.nuremberg.houses) built as instancedMeshes (plaster, timber, steep roofs, lit windows, shutters, flower boxes, dormers, chimneys) plus the stork nest on one chimney
src/world/props/StallBacks.tsx  the outside of the chalets' back walls in Strasbourg, Nuremberg, Prague and Vienna (plank lines, closed shutters, a wreath on every second one), instanced per market
src/world/props/AlsaceStalls.tsx  the ring of 12 chalets round the giant tree (`StrasbourgMarket`: MarketStall for toys / scarves / sweets / wine, `AlsaceChalet` for bredele, vin chaud, bretzel, pain d'epices, baubles) and the tarte flambee oven cart (`FlammekuecheCart`); keepers in characters/staffData.ts, ACTIVITIES `sb-*`
src/world/props/StrasbourgTree.tsx, NativityCrib.tsx  the ~14 m giant Christmas tree on its planter (bulb spiral, baubles, star, presents) and the small nativity crib
src/world/scenery/NurembergStreet.tsx  ground of the Nuremberg half: cobbled lanes (stall aisle, way into the Hauptmarkt, church forecourt, quay), the Hauptmarkt square with its inlay ring, snow dusting (LAYOUT.nuremberg); the main street is NorthStreet's
src/world/props/NurembergMarket.tsx  the 16 red-and-white striped Christkindlesmarkt stalls (instanced roofs, valances, gables and bulbs; per-stall bodies and goods for lebkuchen, Rostbratwurst, Zwetschgenmaennle, Feuerzangenbowle, toys, glass) and the `BratwurstGrill` cart; keepers in characters/staffData.ts, ACTIVITIES `nb-*`
src/world/props/SchoenerBrunnen.tsx, Frauenkirche.tsx, Kaiserburg.tsx  the ~10 m gilded Gothic fountain with its fence and wish ring; the Frauenkirche front (stepped gable, clock and Maenleinlaufen, porch-balcony with the Christkind); the Kaiserburg castle backdrop (round and pentagonal towers, wall) with footing colliders
src/world/scenery/SouthStreet.tsx  the way south (LAYOUT.south): the cobbled boulevard (z 45.2) behind the old south fence with its north and south hedges (openings at the two south gates, x +-18 beside the hall, the Prague / Vienna lanes), links through the pine row, the main street's kerbs along x +-5.3 (z 47.3..90.2, side openings, piers, lanterns), open to the Christmas Grove at its south end. Mounted in Prague and Vienna, clipped by `bounds`
src/world/scenery/GroveClearing.tsx  ground of the Christmas Grove (LAYOUT.grove): the lane, the round plaza and the pine wood round it
src/world/props/GreatTree.tsx, TreeTrain.tsx  the ~20 m great tree (instanced boughs, snow, ornaments, lights, star, planter, presents, railing and its collider) and the toy train that circles its foot
src/world/props/TallinnCorner.tsx  the south-west corner of the grove (LAYOUT.tallinn): the Raeapteek pharmacy front, its marzipan table (keeper `tn-piret`) and a small PragueTree; ACTIVITIES `tn-*`
src/world/props/GroveProps.tsx  the grove's pine arch, log benches, fire bowls, stalls, singers' podium, wish letterbox and snowmen
src/world/scenery/Boundary.tsx  the post-and-rail fence round the walkable area and along the old south edge (z 41.5, with its own colliders), clipped by `bounds`
src/world/scenery/PragueSquare.tsx  ground of Prague (LAYOUT.prague): the cobbled Old Town Square, the lane from the boulevard, inlay rings round the monument and the tree, setts and snow dusting
src/world/props/TynChurch.tsx, TownHall.tsx  the twin-spired Tyn church (spire tips ~24 m) and the Old Town Hall with its ~25 m tower and the animated Astronomical Clock (dial ring, hand, sun); footprint colliders
src/world/props/HusMonument.tsx, PragueTree.tsx, PragueMarket.tsx, PragueCrib.tsx  the Jan Hus monument, the ~12 m spruce, the 14 wooden stalls (`PragueStall`: trdelnik with spinning spits, klobasa, medovina, toys, glass; keepers in staffData.ts, ACTIVITIES `pg-*`), the nativity crib (NativityCrib with `at`) and the animal pen (sheep, lamb, goat); `PragueHouses` in PetiteFrance.tsx reuses the house builder with `plain` (no timber frame) for 14 pastel burgher houses
src/world/scenery/ViennaSquare.tsx  ground of Vienna (LAYOUT.vienna): the cobbled Rathausplatz, forecourt and apron, the lane, the Rathauspark lawn and the winding ice trail (a ribbon mesh along `trail.points`: snowy border, ice, skate scratches; layers >= 10 mm apart), setts and snow dusting
src/world/props/Rathaus.tsx  the neo-Gothic Rathaus (front +z): lit arcade and pointed windows (instanced), steep copper-green roof, two lower towers and the ~26 m central tower with a clock, belfry, spire and the gilded Rathausmann; grid and tower-foot colliders
src/world/props/ViennaMarket.tsx, KinderchorStage.tsx, ViennaCarousel.tsx, Riesenrad.tsx  the 14 market huts (`ViennaStall`: Punsch, Kaesekrainer, Maroni, Lebkuchen, glass baubles, Krippe figures; keepers in staffData.ts, ACTIVITIES `vn-*`), the Children's Choir stage (five swaying singers; the conductor is the NPC `vn-anton`), the small round carousel pavilion (turning horses and sleighs) and the ~15 m Wiener Riesenrad (slow wheel, upright cabins, foot colliders). The park tree is `PragueTree` with `at` / `scale`, the Krippe is `NativityCrib` with `at`, and `ViennaHouses` in PetiteFrance.tsx builds the Ringstrasse townhouses. The Rathauspark skater (`vn-liesl`) glides on the trail (sim/life.ts)
src/world/props/Vignettes.tsx  tiny hidden scenes (LAYOUT.vignettes) placed out of the default view, to reward zooming and orbiting
src/world/scenery/Sparkle.tsx, flicker.ts   snow glints; useFlicker() for instanced glow meshes (lamps, paper lanterns)
src/world/scenery/Smoke.tsx, RiverMist.tsx, RiverFx.tsx   chimney/stall smoke + embers, drifting river mist, ice floes + moon glints
src/world/props/Motion.tsx  <Sway>: pivoted wind/idle swing for signs, noren, lanterns (reads gust(t), honours motion.reduced)
src/world/fx/SleighFlight.tsx   Santa's sleigh, once per market phase (events.ts 'sleigh')
src/world/fx/skyPath.ts     the loops things fly over each district and over the overview; LOOPS keeps them clear of the towers
src/world/fx/Sights.tsx     draws the overhead events of core/sights.ts: balloons, rainbow, paper cranes, starlings, shooting stars, river lanterns
src/world/fx/Sky.tsx, SkyLanterns.tsx   stars + aurora + moon + shooting stars (camera-attached), rising sky lanterns
src/world/interact/bursts.ts  spawn({kind: heart|steam|note|sparkle|snow|ripple|ember}); drained by BurstEffects.tsx's pool
src/world/fx/Breath.tsx     NPC breath puffs near the camera focus; App.tsx PerformanceMonitor scales dpr and MSAA
src/world/interact/         activities.ts: ACTIVITIES, the one table of things people do (bells, benches, reindeer, cocoa, fires, tables...); NPCs
                            with `hobbies` (npcData.ts, wanderers only) walk to free ones, do them for a while (emote, sound, burst) and carry on.
                            BurstEffects.tsx draws the bursts. Add new things to do there.
src/world/fx/               also PhotoMode (P, Enter saves PNG), Whispers (stall phrases)
                            Controls: the table in `README.md` is the single list (input handling lives in CameraRig and Hud). Recenter and the touch zoom / orbit / tilt pad are fed through core/camInput.ts
src/ui/Hud.tsx              DOM overlay: title card, Back and Go inside buttons, toolbar (Tour, Places, Postcards, Photo, reset, mute, settings, `?` controls panel; one panel at a
                            time), first-visit welcome card, hovered NPC name, typewriter caption of the followed NPC's overheard lines. Touch or narrow screens get a
                            compact layout (bottom dock, bottom sheets, one-time welcome card with the gestures; parts in ui/TouchHud.tsx); keep touch targets at 44 px
                            or more. The pamphlet (Places) has tabs Districts, Interiors (every enterable building from `INTERIORS`, goes inside with `enterInterior`),
                            Residents and Events (`SIGHTS`, Christmas by the hour, and who to follow now from sim/happening.ts). Settings holds settings only; anything to start or visit goes in the guide
src/ui/TourUi.tsx           the tour's cards: TourCard (stop text, progress, controls), TourAway (the way back), TourPanel (start, carry on, join at a district), WelcomeCard
src/ui/useTourInput.ts      tour keys (T, Space, [ ], Esc) and stepping off the tour on camera input; holds the tour while a panel is open
src/ui/HubLabels.tsx        name tags over the districts on the overview; clicks pass through them
src/ui/icons.tsx            the HUD's line icons (formerly inside Hud.tsx)
src/ui/useIdleTour.ts       "follow people when idle" (a setting, off by default): after 45 s without input it follows one person after another (`followPerson` in `core/rabbit.ts`
                            opens their district, or the room they are in, first); any input ends it (dev: __hako.debug.tourIdleS shortens the wait). Not the guided tour, and off while that runs
```
