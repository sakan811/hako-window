# Agents, skills and model routing

Read on demand. Applies to Claude Code and any agent that reads `AGENTS.md`. Verification workflow: [`../agentic-development/verification.md`](../agentic-development/verification.md).

- **Other agents:** `AGENTS.md` (Antigravity, Codex, Cursor, Copilot, OpenCode...) is a symlink to `CLAUDE.md`; `.agents/skills` points at `.claude/skills`. The skills are plain node scripts plus a `SKILL.md`, so any agent can run them. The model routing below applies to Claude Code only; other agents just follow `CLAUDE.md`.
- **Skills:** `check` (typecheck, lint, build), `screenshot`, `playtest` (camera tour via `__hako.look` + logic suite), `visual-hunt`, `logic-hunt`, `stress-test` (both hunts, fix, verify), `pipeline` (plan, build with the agent for each task, gate, review, fix, ship, repeat), `ship` (gate, commit, PR, merge), `add-npc`, `add-prop`.
- **Models:** use the cheapest model that does the work well. The main session can run on any of them; Sonnet is a good default, Opus for hard or open-ended work.
  - **Haiku** for lookups and run-and-report work with a clear right answer: search and scoping, typecheck/lint/build, log and diff summaries, screenshots, pattern scans, visual review shards. Keep each task tightly scoped. It over-reports when a task needs judgement.
  - **Sonnet** for anything that writes (code, NPCs, props, docs, fixes with a known cause) and for audits against written rules.
  - **Opus** for work where the hard part is judgement: finding unknown bugs, performance analysis that has to measure and find causes, shader, lighting and visual quality, and bugs that survived a first fix.
  - **General-purpose agents** (the built-in `general-purpose` type, or any agent without a pinned `model:`) must always be given an explicit `model` on the Agent call, chosen by the task as above. Never leave it unset (it would inherit the parent).
  - Set `model:` and `effort:` in each agent's frontmatter (`.claude/agents/*.md`; `pnpm check:rules` fails without a pinned model). Override per call with the Agent tool's `model` when one task is clearly easier or harder than usual.
  - Agents have narrow tool allowlists and **no `Agent` tool**, so they cannot spawn workers. The main thread verifies every finding before acting on it, whichever model reported it.
- **Agents:** use them to keep logs and lookups out of the main context.
  - Haiku: `checker` (runs the checks, returns failures as `path:line`), `scout` ("where is X", "is (x, z) free?"), `screenshotter`, `palette-auditor` (finds colours that are not in `P` or clash with the Pastel Comfort doc).
  - Sonnet, writing: `npc-writer` (adds or edits NPCs in `characters/npcs/`), `map-builder` (adds props and layout entries), `bug-fixer` (fixes reported bugs), `docs-writer` (updates README and docs/ to match the code), `map-researcher` (web research and proposals).
  - Sonnet, read-only audits: `auditor` (pre-publish: secrets, personal info; run before pushing), `docs-auditor` (docs against the code), `npc-auditor`, `placement-auditor`, `layout-auditor`.
  - Opus: `bug-hunter` (logic errors, React/R3F misuse, leaks), `perf-auditor` (draw calls, instancing, per-frame work), `visual-polisher` (palette, lighting, shader and prop looks).
- When you change a convention above, update the matching skill too.
