# Verification (screenshots and playtests)

Read on demand. Applies to Claude Code and any agent that reads `AGENTS.md`.

## Verifying visually
There is no GPU in the headless environment (≈1–2 fps), so movement in screenshots looks slow. Use `node .claude/skills/screenshot/shot.mjs --out /tmp/shot.png [--eval "__hako.look(x, z, zoom, yaw)"] [--frames 16]` to frame a spot (zoom 90 near a walk-in building shows it cut away), or `--eval "__hako.selectNpc('id')"` to follow an NPC with their caption. Waits are counted in rendered frames; take several views in one boot with `--batch "a.png=expr ;; b.png=expr"`. Both scripts pin the render scale to 1x (`--dpr`) and share `.claude/skills/playtest/harness.mjs`. It runs the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl` and starts `pnpm dev` if needed. Then open the PNG.

## Naming rules agents must follow
- **Project and map names use the same pattern: two syllables of Japanese (Romaji) plus two syllables of English.** The project is **Hako Window** (box + window); the current map is **Fuyu Market** (winter + market, id `fuyu-market`).
- Count the syllables before naming a map (Fu-yu + Mar-ket). One Japanese word and one English word, two syllables each; no `no`/`of` connectors and no three-word names.
- Ids and folders are lowercase kebab-case (`fuyu-market`, later `src/maps/fuyu-market/`); display names are Title Case. Code identifiers are English.
- When you add or rename a map, update `core/mapConfig.ts` (`id`, `displayName`, `plinthSubtitle`), `index.html`, the HUD and photo-mode marks, `README.md` and `docs/features/maps.md` in the same change. The rule's source of truth is `CLAUDE.md` ("Naming convention").
