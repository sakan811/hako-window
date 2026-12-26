# Palette: Pastel Comfort

Soft sage, pale cream, dusty green, peachy orange and clay: warm, nostalgic coziness. This is the target colour direction for the map. The tokens live in `src/world/core/palette.ts` (`P.*`); this file records the intent. Never hard-code hex values in the scene, always go through `P`.

| Name | Hex | Token | Role |
|---|---|---|---|
| Tea Green (yellow-leaning) | `#D4E09B` | `P.teaGreen` | Lit grass, bamboo, new leaves, soft highlights on foliage |
| Beige | `#F6F4D2` | `P.beige` | Paper, snow, plaster walls, paper lanterns, UI text |
| Tea Green (blue-leaning) | `#CBDFBD` | `P.sageMist` | Frosted glass, hedge tops, mist, cool fill on shaded foliage |
| Tangerine Dream | `#F19C79` | `P.tangerine` | Accent: lantern glow, scarves, stall awnings, doors, warm lamp light |
| Reddish Brown | `#A44A3F` | `P.clay` | Brick, roof tiles, wood, torii and shrine posts, clay pots |

## How to use it
- **Mood:** gentle and nostalgic. Keep the night setting but lift the darks toward dusty green and warm clay rather than blue-black, so shadows feel like pencil on warm paper.
- **Ratio:** about 60% neutrals (beige, sage mist, existing snow and paper), 30% greens and clay (ground, buildings), 10% tangerine (the accent that draws the eye: lanterns, doors, signs).
- **Accent rule:** tangerine is the only bright warm colour. Do not put it next to the existing `red` / `vermilion` on the same object; prefer replacing the old red on props that are not festive.
- **Contrast:** text and gameplay-critical shapes need a readable contrast against ground. Do not put `teaGreen` props on `teaGreen` ground. Use `clay` or a darker shade to separate.
- **Glow:** `glow()` colours may be pushed above 1 to bloom, but start from `tangerine` or `beige`, not pure white. Glows dim with the lamps by day; `P.flame` and `P.ember` burn all day, and `glow(color, k, { always: true })` does the same for anything else that must.
- **Light by the hour** (`core/daycycle.ts` `LOOKS`): at night the sky light is `dusk` and the fill `warmLight`, so snow stays pale and the lamps are the only orange; by day the key is `coolLight` from the side (`SUN_HIGH`) over a `stone` ground light, so walls show a lit and a shaded side. The posterise step in `fx/pencilEffect.ts` works on brightness, not per channel, or dark colours turn red and olive.
- **Derived shades:** if a darker or lighter variant is needed, add a named token to `P` (e.g. `clayDeep`) instead of inlining a hex.

## Status
Ground greens were desaturated so the big lawns read calmer: `P.grass` is `#92aa78` and `P.grassDark` is `#718b5f` (the drift and far-bank discs use them).

Applied map-wide by retargeting the values of the existing `P` tokens (night and sky to dusty green, reds to the clay family, blues and iron to warm dusty green-greys, snow beige-tinged). Extra tokens: `clayDeep`, `clayLight`, `dustyGreen`. Per-prop retargeting of red/white awnings, trims, bunting and lanterns to tangerine, beige and clay is done, and the HUD colours live in `:root` CSS custom properties (`--p-*` in `src/ui/Hud.css`, `src/index.css`). Those variables are hand-aligned to `P`, so resync them when `P` changes.
