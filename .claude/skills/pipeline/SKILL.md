---
name: pipeline
description: Agentic dev pipeline that takes a request, a list of tasks or a roadmap item from plan to merged on main, unattended. Splits it into small slices, gives each task to the matching agent, loops build - gate - review - fix like CI/CD, then commits, opens the PR and merges at once with /ship before starting the next slice. Use when asked to "run the pipeline", "build and ship X", or to work through a backlog hands-off.
---

# Pipeline

```
plan ─► slice ─► build (agents) ─► gate ─► review (other agents) ─► ship: commit, PR, merge ─► next slice
                    ▲                │             │
                    └──── fix ◄──────┴─────────────┘   at most 2 rounds, then draft PR and stop
```

Being asked for `/pipeline` is the go-ahead for the agents below and for merging each slice when it passes; don't stop to ask between
slices. **You are the orchestrator:** you plan, hand out work, check it and run git. Agents never commit, push or start the dev server
on port 5173 while the gate runs.

If this session has no agents to call, do each role yourself in the same order, and do the review as a separate pass over
`git diff origin/main` after the writing is finished.

## 1. Plan
Read the request, `src/CLAUDE.md` and the docs it points to for the area. Use `scout` for "where is X" questions. Write down as a task list:
- **Slices:** each one useful and mergeable by itself, about one subject and under roughly 400 changed lines. Order them so each builds on `main` after the last.
- **Per slice:** the files, the agent for each task (step 2), and what must be true when it is done, as something you can check.

Ask the user only now, in one go, and only for what `CLAUDE.md` says to ask about (dependencies, architecture, a new top-level folder) or a
request that could mean two different things. Everything else: choose, and say what you chose in the pull request.

## 2. Build: the agent by task
Models are pinned in each agent's file; see "Models" in `docs/agents/models-and-agents.md` for general-purpose agents.

| Task | Writes | Reviews (read-only) |
|---|---|---|
| Prop, landmark, scenery, layout | `map-builder` (`/add-prop`) | `placement-auditor`, `palette-auditor` |
| Paths, new area, density | `map-builder`, after `map-researcher` if it needs ideas | `layout-auditor` |
| People, lines, routes, schedules | `npc-writer` (`/add-npc`) | `npc-auditor` |
| Colour, light, shader, mood | `visual-polisher` | `screenshotter`, `palette-auditor` |
| Known bug with a `path:line` | `bug-fixer` | `bug-hunter` |
| Unknown bug | `bug-hunter` finds it, then `bug-fixer` | a second `bug-hunter` on the diff |
| Speed | `perf-auditor` finds it, then `bug-fixer` | `perf-auditor` on the diff |
| Sim, camera, HUD, core logic, scripts | you, or `general-purpose` with an explicit `model` | `bug-hunter` |
| Docs, skills, agent files | `docs-writer` | `docs-auditor` |

Give every writer: the goal and the check that proves it, the files it may edit ("ONLY these"), the docs or skill to follow, "do not commit",
and "report what you changed and what you could not verify". Tasks that depend on each other run in order. Independent ones run in parallel,
each in its own worktree (`git worktree add ../hako-<task> -b <branch>-<task>`, then `pnpm install --frozen-lockfile` in it, and give the agent
that absolute path and a port of its own: every `playtest.mjs`, `sim.mjs` and `shot.mjs` call there needs `--url http://localhost:<port>`, or it tests whichever
tree holds 5173). Commit each finished worktree yourself, merge it into the slice's branch, and remove the worktree. One small task: skip the worktree.

## 3. Gate
Inner loop after each edit: `pnpm verify` (2 s) and the one check for what you touched, such as `playtest.mjs --audits --section <id>`.
When the slice is complete, run the whole gate in the background: `node .claude/skills/ship/gate.mjs`. If it prints `LOOK`, take screenshots
of what changed when it has finished (both use port 5173) and open them yourself.

## 4. Review
While the gate runs, start the slice's read-only reviewers in one message (`screenshotter` only after it: it needs the port), on `git diff origin/main` plus untracked files. A reviewer is never the agent that wrote the
code. Ask for `path:line`, a concrete failure, and nothing about style. Check every finding against the code before acting on it;
drop the ones that are wrong and note why.

## 5. Fix, at most 2 rounds
Round = gate failures and confirmed findings together, to `bug-fixer` or back to the writer, then the gate again (it must be the last thing to
run before shipping). A cause that is still unclear goes up a model for round 2. A test that should have caught the bug is added in the same slice.
Still red after round 2: push what you have as a **draft** pull request with the failing output, and go on only with slices that don't depend on it.

## 6. Ship and go round again
Follow `/ship` from step 1: commit, pull request, merge at once, prove it landed. Then start the next slice from the new `main`:
```bash
git fetch origin main && git switch -c <next branch> origin/main
```
If the session must stay on one branch, `git merge --no-edit origin/main` into it instead: right after a squash merge that is clean and needs no force-push.
Before each new slice, look at the plan again: drop, reorder or add slices according to what the last one taught you. Update
`docs/repo/roadmap.md` in the slice that finishes one of its items. Stop when the list is empty, the user says stop, or two slices in a row end as drafts.

## Report
One table at the end: slice, pull request link, merged or draft, gate result. Then what was left out and what nobody has checked
(for example real devices, or looks at a zoom you did not open).

## Variants
- `/pipeline <request> --no-merge`: the same, but each pull request stays open, and the next slice branches from the last one.
- `/pipeline roadmap`: take the first planned item in `docs/repo/roadmap.md` that needs no answer from the user.
- Only a change you already have in the working tree: use `/ship`.
