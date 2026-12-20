# Agents, skills and model routing

Read on demand. Applies to Claude Code and any agent that reads `AGENTS.md`. Verification workflow: [`../agentic-development/verification.md`](../agentic-development/verification.md).

- **Other agents:** `AGENTS.md` (Codex, Cursor, Copilot, OpenCode...) and `GEMINI.md` (Antigravity, Gemini CLI) are symlinks to `CLAUDE.md`; `.agents/skills` and `.agent/skills` (Antigravity's workspace folder) point at `.claude/skills`. The skills are plain node scripts plus a `SKILL.md`, so any agent can run them. The model routing below applies to Claude Code only; other agents just follow `CLAUDE.md`.
- **Skills:** `check` (typecheck, lint, build), `screenshot`, `playtest` (camera tour via `__hako.look` + logic suite), `visual-hunt`, `logic-hunt`, `stress-test` (both hunts, fix, verify), `add-npc`, `add-prop`.
- **Models (no Opus, ever):** run the main session on **Sonnet 5.5** (medium effort) and never switch it to Opus. Subagents are **Haiku 5.5** or **Sonnet 5.5** only; never set `model: opus`, never pass `model: "opus"` to the Agent tool, and never inherit Opus. The routing:
  - **Haiku** for mechanical, read-only or run-and-report work: search and scoping, audits, log/diff summaries, typecheck/lint/build, screenshots, visual review shards. Agents inherit nothing implicitly: they have narrow tool allowlists and **no `Agent` tool**, so they cannot spawn workers. Keep each Haiku task tightly scoped (well under 100K tokens of input); Haiku pricing jumps about 5x above that.
  - **Sonnet** for anything that writes or judges: code edits (including fix-pass workers), multi-file changes, NPC writing, open-ended research. Haiku over-reports and botches nuanced multi-file edits, and the rework costs more than it saves.
  - **General-purpose agents** (the built-in `general-purpose` type, or any agent without a pinned `model:`) must always be given an explicit `model` on the Agent call, chosen by the task: `haiku` for read-only, mechanical or run-and-report work, `sonnet` for anything that writes or judges. Never leave it unset (it would inherit the parent) and never `opus`.
  - The main Sonnet thread verifies every subagent finding before acting on it.
  - Set `model:` in each agent's frontmatter (`.claude/agents/*.md`); override per call with the Agent tool's `model` only to `haiku` or `sonnet`.
- **Agents:** use them to keep logs and lookups out of the main context.
  - Haiku: `checker` (runs the checks, returns failures as `path:line`), `screenshotter`, `auditor` (read-only pre-publish audit; run before pushing), `docs-auditor` (checks docs against the code), `scout` ("where is X", "is (x, z) free?"), `bug-hunter`, `placement-auditor`, `layout-auditor`, `npc-auditor`.
  - Sonnet: `npc-writer` (adds or edits NPCs in `npcData.ts`), `map-researcher` (web research and proposals), `map-builder` (adds props and layout entries), `bug-fixer` (fixes reported bugs), `visual-polisher` (palette and lighting changes), `docs-writer` (updates README, docs/ to match the code).
  - Haiku: `palette-auditor` (finds colours that are not in `P` or clash with the Pastel Comfort doc), `perf-auditor` (instancing, per-frame allocations, light and draw-call counts).
- When you change a convention above, update the matching skill too.
