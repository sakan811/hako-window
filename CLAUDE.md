# Hako Window

A 3D miniature in Three.js: a museum diorama in a glass display case that you watch from the outside, like a sim. NPCs walk, keep their schedules and interact with each other and the props; you move a free camera around the case, zoom in close and go inside the buildings. No playable character, no goals, scores or fail states. The art style is **colored pencil on warm paper**.

One map exists: **Fuyu Market** (`fuyu-market`), a night-time winter market in nine sections. More are planned; read [`docs/features/maps.md`](docs/features/maps.md) before adding a second one.

**Before writing or reviewing code in `src/`, read [`src/CLAUDE.md`](src/CLAUDE.md)** (stack, coordinates, placing, colour, collision, performance). Each `AGENTS.md` is a symlink to the `CLAUDE.md` beside it, `.agents/skills` to `.claude/skills`: edit `CLAUDE.md` and `.claude/` only.

## Find things cheaply
- **`pnpm where <word>`** answers "where is X" as `path:line` from the source itself (NPCs, talks, `LAYOUT` keys, activities, events, rooms, districts, exports, files). Run it before grepping, and before naming an id, a token or an export you have not seen.
- **`pnpm where --outline <file>`** lists what a file defines with line ranges. Read the range, not the file: a hook refuses to open a source file over 30 KB whole and answers with this outline.
- **Positions, counts and ids come from the code**, not from docs or from memory. If a doc and the code disagree, the code is right: fix the doc.
- **An error that names what exists is the answer.** Scripts stop on a flag they do not have, `window.__hako` throws on an id it does not know, and `pnpm verify` fails on a doc that names something the code lacks. Use the name it gives; do not work around it.
- Every script under `.claude/skills/` prints its flags with `--help`.

## Commands
- **`pnpm verify`**: conventions, docs, typecheck, lint (about 2 s; one line when all is well, no expected warnings). Run it before every commit.
- `node .claude/skills/ship/gate.mjs`: the merge gate; runs only what the changed files need (`--plan` lists it).
- `node .claude/skills/playtest/playtest.mjs --audits --no-shots --section london,hall`: walkable void, floating solids, rail leaks, z-fights. Run it after moving anything, for the sections you touched.
- `node .claude/skills/playtest/sim.mjs`: what people do over two evenings. Run it after touching `sim/`, NPCs or activities.
- `pnpm dev`, `pnpm build`, `pnpm verify:full` (verify plus both of the above, about 3.5 minutes).
- When you correct the same mistake twice, add a rule to `scripts/check-conventions.mjs` (code) or `scripts/check-docs.mjs` (docs) instead of prose here.

## Working agreements
- **Never commit to `main`** (a hook blocks it). Every change goes on a new branch (`feat/...`, `fix/...`, `docs/...`) from `main` and through a pull request. To ship or merge use the `ship` skill (one change) or `pipeline` (plan to merged).
- **Ask before changing the dependency set or the architecture** (a package, a new top-level folder, splitting into `src/maps/`).
- **Bounded retries:** still failing after 2 fix rounds means stop and report the output and what you tried.
- **Verify against the real app**, not only types: [`docs/agentic-development/verification.md`](docs/agentic-development/verification.md).
- **Separate writing from review:** a read-only agent or another independent pass looks at the diff before a PR is marked ready.
- **Parallel agents get separate git worktrees.** Keep diffs small; revert a bad experiment rather than layering fixes on it.
- **Agent models:** Haiku for lookups and run-and-report, Sonnet for writing and rule-based audits, Opus for hard judgement; always pass `model` explicitly.

## Read when you need it
| Need | File |
|---|---|
| What each source file does | [`docs/src/architecture.md`](docs/src/architecture.md) (links to people, props, fx and UI) |
| People sim, visitors, events, adding an NPC | [`docs/features/simulation.md`](docs/features/simulation.md) |
| Walk-in buildings | [`docs/features/enterable-buildings.md`](docs/features/enterable-buildings.md) |
| Strasbourg, Nuremberg, Prague, Vienna | [`docs/features/north-south-sections.md`](docs/features/north-south-sections.md) |
| Guided tour | [`docs/features/guided-tour.md`](docs/features/guided-tour.md) |
| Colours: read before choosing or changing any | [`docs/visuals/palette-pastel-comfort.md`](docs/visuals/palette-pastel-comfort.md) |
| Planned work and what was decided against | [`docs/repo/roadmap.md`](docs/repo/roadmap.md) |
| Agents, skills, model routing | [`docs/agents/models-and-agents.md`](docs/agents/models-and-agents.md) |
| Controls | the table in [`README.md`](README.md) |

When you change a convention, update the matching skill and doc.

## Core theme: a 3D miniature in a museum display case
- **Miniature, not a world.** A handmade model on a wooden plinth under a glass vitrine, on a table in a gallery (`scenery/DisplayCase.tsx`, bounds in `LAYOUT.diorama`). Everything drawn, backdrops and sky included, stays inside the case; the sky shows only through the glass (`insideCase()`). Distant landmarks are scaled-down set pieces.
- **No player character.** New features give the NPCs something to do or the visitor something to see. For "where the visitor is looking" read `useWorld.getState().focus` (mutated every frame; never subscribe to it), and `watching` for the person being followed.
- **Freestyle camera only.** Orbit, tilt, pan, zoom from figure height to the whole case. Nothing may depend on one angle: every side gets seen. Zooming out always lands on the whole case.
- **Buildings are rabbit holes** (`core/rabbit.ts`): closed boxes from outside; clicked, everything else is hidden and the camera drops into that room, so a room may be bigger than its outside (`annex`).
- **Handmade look.** Chunky simple forms, small scale cues. No full-screen skybox, infinite ground, or fog that hides the case edges.
- **Map names** are one two-syllable Japanese word in Romaji plus one two-syllable English word (Fuyu Market). Ids and folders in kebab-case, display names in Title Case, code in English.
