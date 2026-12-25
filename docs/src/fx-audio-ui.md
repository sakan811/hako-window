# Screen effects, sound and HUD (`fx/`, `audio/`, `ui/`)

Read on demand. Controls: the table in [`../../README.md`](../../README.md) is the single list. For "where is X", run `pnpm where X` first.

- `src/world/fx/`: Lighting (moon + hemisphere + fog; the shadow map is fitted to the room, section or case on show; the wall behind a district brightens with the day), PencilEffects (Bloom, then a custom PencilEffect: wobbly Sobel outlines, paper grain, pencil tooth streaks, sparse hatching in deep shadow whose strokes follow nearby luminance contours, pastel grade, vignette, depth-based miniature focus blur around the camera focus that scales with zoom and is off at the whole-case view). Bloom intensity eases down with zoom. Characters draw a soft contact-shadow disc (Character.tsx)
- `src/audio/ambience.ts`: procedural Web Audio (wind, crowd murmur, caption blips, a music box that plays traditional carols between loose notes and ducks while a caption plays); started on first key/click, M mutes
- `src/audio/carols.ts`: the carols as [MIDI note, beats] pairs (public-domain tunes only); near carol singers they play back to back
- `src/world/fx/PencilEffects.tsx`: trimNormalPass(): the outline pass skips points, `userData.noNormalPass` and parts under 3 pen strokes across, and shows `normalPassOnly` meshes
- `src/world/fx/AoPass.tsx`: corner shading (n8ao) in a chunk of its own: touch screens never download it, desktops fetch it beside the scene and low tiers switch it off. The `treeshake` rule in vite.config.ts keeps it out of the first load
- `src/world/fx/`: also AmbientAudio (starts audio, mixes by the camera focus)
- `src/world/fx/WarmLights.tsx`: fake warm lamp light: picks the active section's lamps/lanterns/interiors (core/lightSources.ts) nearest the camera focus each frame and feeds them to the pencil surface pass (uPmLight* in core/materials.ts); no real pointLights
- `src/world/fx/SleighFlight.tsx`: Santa's sleigh, once per market phase (events.ts 'sleigh')
- `src/world/fx/skyPath.ts`: the loops things fly over each district and over the overview; LOOPS keeps them clear of the towers
- `src/world/fx/Sights.tsx`: draws the overhead events of core/sights.ts: balloons, rainbow, paper cranes, starlings, shooting stars, river lanterns
- `src/world/fx/Sky.tsx,`: SkyLanterns.tsx   stars + aurora + moon + shooting stars (camera-attached), rising sky lanterns
- `src/world/fx/Breath.tsx`: NPC breath puffs near the camera focus; App.tsx PerformanceMonitor scales dpr and MSAA
- `src/world/fx/`: also PhotoMode (P, Enter saves PNG), Whispers (stall phrases) Controls: the table in `README.md` is the single list (input handling lives in CameraRig and Hud). Recenter and the touch zoom / orbit / tilt pad are fed through core/camInput.ts
- `src/ui/Hud.tsx` puts the overlay together; its parts: `src/ui/Guide.tsx` (the Places panel), `src/ui/SettingsPanel.tsx`, `src/ui/Overheard.tsx` (the caption), `src/ui/HudPanels.tsx` (legend, touch buttons, postcards, whispers), `src/ui/hudHooks.ts` (hooks and helpers): DOM overlay: title card, Back and Go inside buttons, toolbar (Tour, Places, Postcards, Photo, reset, mute, settings, `?` controls panel; one panel at a time), first-visit welcome card, hovered NPC name, typewriter caption of the followed NPC's overheard lines. Touch or narrow screens get a compact layout (bottom dock, bottom sheets, one-time welcome card with the gestures; parts in ui/TouchHud.tsx); keep touch targets at 44 px or more. The pamphlet (Places) has tabs Districts, Interiors (every enterable building from `INTERIORS`, goes inside with `enterInterior`), Residents and Events (`SIGHTS`, Christmas by the hour, and who to follow now from sim/happening.ts). Settings holds settings only; anything to start or visit goes in the guide
- `src/ui/TourUi.tsx`: the tour's cards: TourCard (stop text, progress, controls), TourAway (the way back), TourPanel (start, carry on, join at a district), WelcomeCard
- `src/ui/useTourInput.ts`: tour keys (T, Space, [ ], Esc) and stepping off the tour on camera input; holds the tour while a panel is open
- `src/ui/HubLabels.tsx`: name tags over the districts on the overview; clicks pass through them
- `src/ui/icons.tsx`: the HUD's line icons
- `src/ui/useIdleTour.ts`: "follow people when idle" (a setting, off by default): after 45 s without input it follows one person after another (`followPerson` in `core/rabbit.ts` opens their district, or the room they are in, first); any input ends it (dev: __hako.debug.tourIdleS shortens the wait). Not the guided tour, and off while that runs
