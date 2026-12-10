# Roadmap

Ideas researched and agreed on, but not built yet. Pick from here when planning the next round of work. Everything here stays true to Hakoniwa's frame: a handmade colored-pencil miniature under glass, watched freely from outside with no playable character, goals, or scores.

*(All planned Winter Market items have been completed — ready for the next round of ideas or the second diorama map!)*

## Done

### Map & Scenery
- **Finish Pastel Comfort prop retargeting.** Retargeted remaining red/white stall awnings, festive trims, bunting, lanterns, and rides across all three strips to `P.tangerine`, `P.beige` and `P.clay` (`docs/palette-pastel-comfort.md`).
- **Museum gallery & plinth details.** Enriched `scenery/DisplayCase.tsx` with engraved brass plaques, subtle vitrine corner reflections & bevel strips, stepped plinth trim, and geological river cross-section edges.
- **Gentle weather ebb and flow.** Added phase-driven snowfall and wind (`weatherAt(t)` in `core/wind.ts`) driving `Snow.tsx`, `Motion.tsx`, and ambient wind—light flurries early, gusty snow swell mid-evening, clearing for late-evening fireworks.
- **Riverside life.** Added a slow-drifting miniature lantern barge along the river inside the case, snow-dusted mooring bollards (`scenery/River.tsx`), and animated bridge pier ripples (`scenery/RiverFx.tsx`).
- **More hidden vignettes.** Expanded `props/Vignettes.tsx` with 6 new zoom-and-orbit discoveries: perched winter owl, steaming windowsill teacups, secret chalet snowman, shrine geta & andon lantern, izakaya alley cat corner, and bridge-pier pebble cairn & message-in-a-bottle.
- **Living prop reactions.** Thickened chimney smoke (`scenery/Smoke.tsx`) when NPCs warm up at fireplaces, added pulsing steam over the ashiyu footbath and oden/stall pots (`props/Ashiyu.tsx`, `fx/Steam.tsx`), and added frost glints on the glass market hall roof (`scenery/Sparkle.tsx`).

### Buildings & Interiors
- **Cut-away Double-Decker Café.** Converted `props/DoubleDecker.tsx` into a cut-away upper-deck café revealing tea tables, warm lamps, and miniature seated visitors sipping hot chocolate upstairs.
- **Cut-away Tokyo Tea Pavilion.** Added a walk-in tatami tea house (`props/TeaPavilion.tsx`, `props/TeaPavilionInterior.tsx`) on the Tokyo strip using `Enterable.tsx` with glowing shoji screens, chabudai tea set, flickering charcoal hibachi, and reachable NPC activities.
- **Richer Market Hall interior.** Furnished `props/MarketHall.tsx` with indoor craft booths, string-lit seating nooks, and a central winter display while keeping closing-time walkways open.
- **Lived-in interior details.** Added flickering hearth/grill embers, a steaming nikuman bun case in the konbini, bar mugs & tabletop clutter, hanging winter coats, and warm floor light pools across `PubInterior`, `KonbiniInterior`, `IzakayaInterior`, `WarmingHutInterior`, and `ChristmasHouseInterior`.
- **Interior lighting & audio crossfade.** Added `activeInteriorAt()` (`core/view.ts`) driving smooth interior lighting warmth (`fx/Lighting.tsx`, `fx/WarmLights.tsx`) and outdoor-wind muffling + indoor hearth/tavern/hall audio crossfades (`audio/ambience.ts`, `fx/AmbientAudio.tsx`).

### NPCs & Simulation
- **New shared scenes.** Added `groupPhoto` by the big tree (with warm flash), `shelterSnow` under awnings during heavy snow, `brazierWarm` at the brazier cart, and `shrineBow` queuing at the shrine (`sim/scenes.ts`).
- **Busker & bandstand mini-crowds.** Upgraded carol singer, buskers, bandstand, and barrel organ to gather swaying listening semi-circles that applaud and toss coins, with `buskerPerformanceAt()` weaving short musical motifs into the music box.
- **Cat & winter wildlife.** Expanded `sim/cat.ts` and `CatModel.tsx` (warm vents, kotatsu naps, koi pond watching, yatai begging, spontaneous petting with heart bursts) and added hopping winter sparrows near the chestnut cart (`scenery/Birds.tsx`).
- **Phase-aware overheard lines & cross-strip visits.** Added `phaseLines` and `linesForPhase()` in `npcData.ts` for 18 residents across all three phases, plus cross-strip affinities and talks in `sim/people.ts` and `sim/life.ts`.
- **Richer held props.** Expanded `HeldItem` (`characters/HeldItem.tsx`, `sim/types.ts`) with steaming cups, paper-wrapped snacks, omikuji fortune slips, and glowing hand lanterns.
- **Coordinated closing-time strolls.** Added `closingStroll` (friends pairing up before heading to the market hall) and `tidyStall` (vendors tidying counters as stalls shutter) in `sim/director.ts` and `sim/scenes.ts`.

### UX & Camera
- **Curated postcard vantage points.** Added 6 `POSTCARDS` (`core/store.ts`) with smooth `glideTo()` camera glides via number keys `1`–`6` (`CameraRig.tsx`) and a collapsible postcard strip (`ui/Hud.tsx`).
- **Smarter follow-cam.** Framed multi-person conversations at their midpoint, added `[` / `]` cycling between active scenes and friends, and gently eased zoom in when a followed NPC enters a cut-away building (`CameraRig.tsx`).
- **Photo mode upgrades.** Added pause/resume (`Space` / `photoPaused`), adjustable miniature tilt-shift focus blur (`0..2`), and an optional warm-paper postcard frame with `"HAKONIWA · 箱庭"` stamp (`fx/PhotoMode.tsx`).
- **Touch & first-visit polish.** Replaced the single-line control hint with a quiet, dismissible desktop/touch-adaptive legend (`ui/Hud.tsx`) and tuned pinch-zoom, twist-orbit, and release inertia (`CameraRig.tsx`).
- **Comfort & accessibility settings.** Added persisted toggles in `core/settings.ts` for camera inertia, particle density (`core/quality.ts`), caption text size, and higher-contrast caption backing.

### UI & Audio
- **Pastel Comfort CSS variables.** Synced `:root` CSS custom properties in `ui/Hud.css` and `index.css` directly from `P.*`, unifying paper cards, borders, icons, and the vitrine logo (`public/logo.png`).
- **Subtle evening phase emblem.** Added a quiet phase mark (`Early Dusk` / `Warm Night` / `Late Market`) with minimal SVG glyphs on the title card (`ui/Hud.tsx`).
- **Quiet event whispers.** Connected timed beats (`core/events.ts`) to clickable handwritten-style whispers (`ui/Hud.tsx`) that glide the camera toward the moment.
- **Museum pamphlet directory.** Added an optional minimal drawer listing strips, enterable buildings, and residents currently out in the market (`ui/Hud.tsx`).
- **Area-specific procedural soundscapes.** Layered focus-mixed ice rink skate scrapes, koi pond water trickle & shrine bells, Nakamise griddle sizzle, busker musical motifs, and separate ambience/music-box volume sliders (`audio/ambience.ts`, `fx/AmbientAudio.tsx`, `ui/Hud.tsx`).

### Polish, Performance & Multi-Map Prep
- **Instancing & zoom LOD pass.** Culled cut-away interior meshes when zoomed out (`Enterable.tsx`, `ChristmasHouse.tsx`) and shared static geometries (`ChristmasHouse.tsx`).
- **Pencil shader zoom tuning.** Refined outline weight, outline scale, paper grain, and DoF miniature blur across zoom levels (`fx/PencilEffects.tsx`, `fx/pencilEffect.ts`).
- **Second diorama groundwork.** Added `core/mapConfig.ts` (`DioramaMapConfig` / `ACTIVE_MAP`) and wired `DisplayCase.tsx`, `core/regions.ts`, and `App.tsx` to read map metadata from it.

### Earlier Completed Work
- **Seasonal mood per phase.** Moon, hemisphere, ambient, warm fill and fog ease smoothly between phases 0, 1 and 2 (`fx/Lighting.tsx`, `core/phase.ts`).
- **Skaters on the ice.** Kasper and Elsie glide on the rink, hold hands on corners (`skatePair`), and tumble and help each other up (`skateFall`).
- **Riding the rides.** Visitors queue for and ride the carousel, the Ferris wheel and the star flyer (`props/rideState.ts`, `sim/scenes.ts`).
- **Closing time.** Late in phase 2 outdoor stalls shutter one by one and people head for the market hall, then reopen when leaving phase 2.
- **Friendships that show.** Pair talk counts weight who chats and strolls together and unlock warmer `TALKS` (`minTalks`).
- **Groups of three.** Passing free friends join active two-person chats (`group3`).
- Ambient occlusion, pairs who meet up, stories across the phases, the market cat and the delivery worker (December 2026).
