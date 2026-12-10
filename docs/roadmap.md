# Roadmap

Ideas researched and agreed on, but not built yet. Pick from here when planning the next round of work. Everything here stays true to Hakoniwa's frame: a handmade colored-pencil miniature under glass, watched freely from outside with no playable character, goals, or scores.

## Map & Scenery

- **Finish Pastel Comfort prop retargeting.** Retarget remaining red/white stall awnings and festive trims to `P.tangerine`, `P.beige` and `P.clay`, and audit figure-ground contrast across all three strips (`docs/palette-pastel-comfort.md`).
- **Museum gallery & plinth details.** Enrich the display case framing (`scenery/DisplayCase.tsx`) with an engraved brass plaque look, subtle vitrine corner reflections, and handmade model cues along the plinth and river cross-section edge.
- **Gentle weather ebb and flow.** Vary snowfall and wind across the three evening phases—light flurries early on, a soft gusty snow swell mid-evening with stronger lantern/noren sway, clearing to crisp starlight for the late-evening fireworks.
- **Riverside life.** Add a slow-drifting miniature lantern barge or narrowboat gliding along the river inside the case, plus snow-dusted mooring bollards and gentle ripples around the bridge piers.
- **More hidden vignettes.** Expand `props/Vignettes.tsx` with tiny zoom-and-orbit discoveries tucked under the bridge arch, on eaves, behind the shrine, and in alley corners (a perched winter owl, teacups on a windowsill, a tiny snowman tucked behind a chalet).
- **Living prop reactions.** Thicken chimney smoke when someone warms up at a fireplace, add soft steam pulses over the ashiyu footbath and oden pot, and add subtle frost glints on the glass market hall roof.

## Buildings & Interiors

- **Cut-away Double-Decker Café.** Convert `props/DoubleDecker.tsx` into a cut-away interior so zooming in reveals upper-deck tea tables, warm window lamps, and visitors sipping hot chocolate upstairs.
- **Cut-away Tokyo Tea Pavilion.** Add a small walk-in tatami tea house or open-sided shrine rest room on the Tokyo strip with low tables, glowing shoji screens, and a charcoal brazier, using `props/Enterable.tsx`.
- **Richer Market Hall interior.** Furnish the south-end glass market hall (`props/MarketHall.tsx`) with visible indoor craft booths, warm string-lit seating nooks, and a central winter display so it rewards zooming in—especially at closing time when visitors gather inside.
- **Lived-in interior details.** Add small animated touches inside existing cut-aways (`PubInterior`, `KonbiniInterior`, `IzakayaInterior`, `WarmingHutInterior`, `ChristmasHouseInterior`): flickering hearth embers, steaming nikuman case, bar mugs, hanging coats by the door, and warm floor light pools.
- **Interior lighting & audio crossfade.** When the camera zooms past `CUTAWAY_ZOOM` into a building, smoothly warm the interior fill and shift ambience from outdoor wind to muffled indoor murmur, hearth crackle, or tavern clatter.

## NPCs & Simulation

- **New shared scenes.** Add multi-person scenes in `sim/scenes.ts`: friends posing for a quick group photo by the big tree (brief warm flash), ducking under an awning during heavier snow, warming hands together at the brazier cart, and bowing in turn at the shrine.
- **Busker & bandstand mini-crowds.** Let the carol singer, buskers, and barrel organ gather small listening semi-circles that sway, applaud, and toss a coin, with short musical motifs weaving into the ambient music box.
- **Cat & winter wildlife.** Expand `sim/cat.ts` so the market cat naps by warm vents and the kotatsu, watches the koi pond, begs near the yatai, and gets petted by passing kids; add a couple of winter sparrows hopping near the chestnut cart.
- **Phase-aware overheard lines & cross-strip visits.** Give residents lines tied to the evening phase (arriving fresh, admiring the sky lanterns or fireworks, sleepy closing-time chatter) and let occasional regulars cross strips (London locals trying oden, Tokyo locals visiting the pub).
- **Richer held props.** Expand `HeldItem` so strolling NPCs visibly carry steaming cups, paper-wrapped snacks, omikuji slips, or small warm hand lanterns.
- **Coordinated closing-time strolls.** Have friends find each other late in phase 2 before heading to the market hall together, while vendors visibly tidy their counters as stalls shutter.

## UX & Camera

- **Curated postcard vantage points.** Add smooth camera glides to favourite angles (Whole Case, London Chalets, Nakamise Lane, Shrine & Koi Pond, Pub Interior, Market Hall) via number keys (`1`–`6`) or a quiet collapsible postcard strip, keeping freestyle pan/orbit/zoom primary.
- **Smarter follow-cam.** Frame both speakers when following someone in a conversation, add `[` / `]` cycling to hop between active scenes or friends, and gently ease zoom in when a followed NPC walks inside a cut-away building.
- **Photo mode upgrades.** Expand `fx/PhotoMode.tsx` with a pause-moment toggle, adjustable miniature tilt-shift focus strength, and an optional warm-paper postcard frame with a subtle Hakoniwa stamp.
- **Touch & first-visit polish.** Replace the long single-line control hint with a quiet, dismissible legend that adapts to desktop vs. touch, and tune pinch-zoom, two-finger twist-orbit, and tilt inertia on trackpads and tablets.
- **Comfort & accessibility settings.** Add toggles in `core/settings.ts` for camera inertia, particle density, caption text size, and higher-contrast caption backing alongside `prefers-reduced-motion`.

## UI & Audio

- **Pastel Comfort CSS variables.** Move hand-aligned hex colours in `src/ui/Hud.css` onto CSS custom properties synced to `P.*`, and unify paper cards, borders, icons, and the minimal vitrine logo (`public/logo.png`).
- **Subtle evening phase emblem.** Add a small, non-intrusive phase mark (early dusk / warm night / late market) on the title card—no clocks, progress bars, or gamey meters.
- **Quiet event whispers.** When a timed beat fires (hall bells, lantern release, river fireworks), show a brief handwritten whisper that visitors can click to glide the camera toward the moment.
- **Museum pamphlet directory.** An optional, minimal drawer listing the strips, enterable buildings, and residents currently out in the market; clicking an entry glides the camera straight there.
- **Area-specific procedural soundscapes.** Layer focus-mixed beds in `audio/ambience.ts`: soft skate scrapes near the ice rink, water trickle and shrine bells by the koi pond, griddle sizzle along Nakamise, hearth crackle indoors, plus separate ambience and music-box volume sliders in Settings.

## Polish, Performance & Multi-Map Prep

- **Instancing & zoom LOD pass.** Instance remaining repeated small meshes and cull tiny interior clutter when zoomed out to the whole-case view so higher resolutions stay smooth.
- **Pencil shader zoom tuning.** Refine outline thickness, paper grain, and depth-of-field blur across zoom levels so whole-case views stay crisp and close-ups feel like hand-tinted storybook plates.
- **Second diorama groundwork.** Keep shared systems (`core/`, `Hud`, `CameraRig`, `DisplayCase`, `PencilEffects`) map-agnostic so a second map (e.g. a spring hanami or autumn onsen diorama) can slot cleanly into `src/maps/<romaji-id>/` with its own plinth label and palette.

## Done

- **Seasonal mood per phase.** Moon, hemisphere, ambient, warm fill and fog ease smoothly between phases 0, 1 and 2 (`fx/Lighting.tsx`, `core/phase.ts`).
- **Skaters on the ice.** Kasper and Elsie glide on the rink, hold hands on corners (`skatePair`), and tumble and help each other up (`skateFall`).
- **Riding the rides.** Visitors queue for and ride the carousel, the Ferris wheel and the star flyer (`props/rideState.ts`, `sim/scenes.ts`).
- **Closing time.** Late in phase 2 outdoor stalls shutter one by one and people head for the market hall, then reopen when leaving phase 2.
- **Friendships that show.** Pair talk counts weight who chats and strolls together and unlock warmer `TALKS` (`minTalks`).
- **Groups of three.** Passing free friends join active two-person chats (`group3`).
- Ambient occlusion, pairs who meet up, stories across the phases, the market cat and the delivery worker (December 2026).
