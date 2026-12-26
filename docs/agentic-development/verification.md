# Verification (screenshots and playtests)

Read on demand. Applies to Claude Code and any agent that reads `AGENTS.md`.

## The fast loop
`pnpm verify` (about 2 s: conventions, docs, typecheck, lint; prints one line when all is well) after every edit; `pnpm verify:full` (about 3.5 min: plus `playtest.mjs --audits` and `sim.mjs`, both in all nine sections; `--section <id>` runs either in just one) before pushing changes to colliders, props, NPCs or `sim/`. Keep the loop fast: a slow check gets skipped. Cap fix attempts at 2 rounds per failure, then report instead of looping. Failures that recur become a rule in `scripts/check-conventions.mjs` (code) or `scripts/check-docs.mjs` (docs).

## The merge gate
There is no hosted CI: `node .claude/skills/ship/gate.mjs` is it. It maps the files changed against `origin/main` to checks (docs: `verify` only; `src/ui/`, `src/audio/`: build, logic and two phones; the rest of `src/`: those plus audits and sim), runs the browser ones three at a time, and fails on audit findings that `playtest.mjs` only prints (void, unsupported, rail leaks, z-fights, collider overlaps, console errors). A pass stamps the git tree, and `--check` refuses to ship any other tree or one that is behind `main`. It needs port 5173 free. Used by `/ship` and `/pipeline`; when you add a check, add its row to `RULES` there.

## Verifying visually
There is no GPU in the headless environment (≈1–2 fps), so movement in screenshots looks slow. Use `node .claude/skills/screenshot/shot.mjs --go <district> --out /tmp/shot.png [--eval "__hako.look(x, z, zoom, yaw)"] [--frames 16]` to frame a spot, or `--eval "__hako.selectNpc('id')"` to follow an NPC with their caption. Waits are counted in rendered frames; take several views in one boot with `--batch "a.png=expr ;; b.png=expr"`. Both scripts pin the render scale to 1x (`--dpr`) and share `.claude/skills/playtest/harness.mjs`. It runs the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl` and starts `pnpm dev` if needed. Then open the PNG.

**Where a shot lands.** The app boots on the overview hub (the whole case with one tile per section), so a plain `__hako.look(x, z, zoom)` shot frames the hub. Pass `--go prague` (ids in `core/sections.ts`) or `--go london/pub` (rooms in `core/interiors.ts`) to open a district or room first. The scripts open `http://localhost:5173/`: if another dev server already holds that port, they reuse it and test whatever tree that server serves, not your worktree. Stop it or free the port first.

## Naming rules agents must follow
- **Project and map names use the same pattern: two syllables of Japanese (Romaji) plus two syllables of English.** The project is **Hako Window** (box + window); the current map is **Fuyu Market** (winter + market, id `fuyu-market`).
- Count the syllables before naming a map (Fu-yu + Mar-ket). One Japanese word and one English word, two syllables each; no `no`/`of` connectors and no three-word names.
- Ids and folders are lowercase kebab-case (`fuyu-market`, later `src/maps/fuyu-market/`); display names are Title Case. Code identifiers are English.
- When you add or rename a map, update `core/mapConfig.ts` (`id`, `displayName`, `plinthSubtitle`), `index.html`, the HUD and photo-mode marks, `README.md` and `docs/features/maps.md` in the same change. The rule's source of truth is `CLAUDE.md` ("Naming convention").

## Against made-up names
Agents invent plausible names: a flag, an id, a `LAYOUT` key. Each place where one could slip through fails and lists the real ones:
- **Script flags:** `parseArgs` (`harness.mjs`) accepts only the flags in the comment at the top of the script. An unknown one stops the run instead of quietly skipping the check it meant.
- **Ids in the page:** `__hako.enterSection`, `enter`, `selectNpc`, `playSight`, `fireBeat` and `look` throw on an unknown id or a value that is not a number, with the nearest matches.
- **Docs:** `scripts/check-docs.mjs` fails on a file, script, flag, `LAYOUT` / `P` / `__hako` key or code identifier that a doc, skill or agent file names and the repo lacks. It also holds the size budgets of `CLAUDE.md`, the skills and the docs.

## Hooks and permissions (`.claude/settings.json`)
Rules that must never depend on the model's judgment are enforced by the harness, not by prose:
- **Stop hook** runs `pnpm verify`; a failure (exit 2) sends the agent back to fix it before it can finish.
- **PreToolUse hook** (`.claude/hooks/block-main-commit.sh`) denies `git commit` and `git push` while on `main`.
- **PreToolUse hook** (`.claude/hooks/guard-big-read.mjs`) stops a whole read (or a bare `cat`) of a source file over 30 KB and answers with its outline; a read with an offset or limit passes.
- **Permissions:** `pnpm verify`, `pnpm where`, `check:rules`, `lint` and the typecheck are pre-allowed; force pushes ask first; `.env*` reads are denied.
Add a hook (not another line in `CLAUDE.md`) when the same mistake happens twice and has no exceptions. Subagent frontmatter supports `isolation: worktree`, but it branches from the default branch, so this repo keeps creating worktrees by hand from the working branch.
