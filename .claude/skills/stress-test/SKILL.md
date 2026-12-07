---
name: stress-test
description: Full playtest stress test of the game for visuals AND logic, with Haiku agents for read-only scanning and Sonnet agents for fixes (never Opus), then a fix pass, re-verification and commit. Use when asked for a "stress test", "full playtest", "hunt all bugs", or before shipping a big change.
---

# Stress test

Orchestrate the two hunts, fix what is real, and prove it. Keep the dev server single-user: **only you run `playtest.mjs`**; subagents are read-only or typecheck-only.

1. **Baseline.** `pnpm exec tsc -b --noEmit && pnpm lint` (only the `parts.tsx` warnings are expected). Fix or note failures first. Fast pre-check: `node .claude/skills/playtest/playtest.mjs --checks-only`.
2. **Logic** (`/logic-hunt`): run the scripted suite in the background and, while it runs, spawn the Haiku `bug-hunter` and `placement-auditor` (read-only).
3. **Visuals** (`/visual-hunt`): after the logic run ends (not before; port 5173 is shared), run the screenshot tour, then 4 Haiku reviewers in parallel over the shards.
4. **Triage.** Merge both lists. Verify each med+ finding yourself (read the code, open the PNG). Rank: visible in the default view and behaviour-breaking first, then correctness, then cosmetic. State what you are *not* fixing and why.
5. **Fix pass with Sonnet agents** (`model: "sonnet"`; code edits are not Haiku work and Opus is never used), one per disjoint set of files, in parallel. Each prompt: exact file:line, the failure, the intended fix, "edit ONLY these files", "do not run the dev server or playtest", "verify with `pnpm exec tsc -b --noEmit` and `pnpm lint`", "do not commit", "report changes". Two agents must never edit the same file. If an agent reports a denied command, do not run it for them; tell the user.
6. **Verify.** Typecheck and lint, then re-run `--logic` and the tour (or `--only` the touched stops for small changes). Read the screenshots of everything that changed. A fix is not done until you have seen it.
7. **Commit** (when the user asked for it) with the repo's attribution trailer, and report: bugs found, fixed, left alone, and any new test you added to the logic suite.

## Rules of thumb
- Never trust a subagent's "verified" without evidence; a hung playtest produced "unverified" reports once, and a reviewer mistook an intentional bus-roof tree for clipping.
- One playtest at a time. Dev server on :5173 is started and stopped by the script if it is not already running.
- Update `STOPS` in `playtest.mjs` and the shard lists in `visual-hunt` when you add a landmark.

**Model rule:** every `general-purpose` agent (or any agent without a pinned `model:`) gets an explicit `model` on the Agent call: `haiku` for read-only scanning or run-and-report work, `sonnet` for anything that writes or judges. Never leave it unset and never `opus`.
