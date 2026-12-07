---
name: logic-hunt
description: Strict gameplay and code logic hunt. Runs the scripted playtest logic suite (interactables, every idle NPC dialogue, controls, collision, click-to-move, reachability), plus read-only Haiku bug-hunter and placement-auditor agents. Use after gameplay, store, collision, NPC or input changes, or when asked to "hunt logic bugs" or "stress test the game".
---

# Logic hunt

1. **Scripted suite (no screenshots, about 5 to 8 min).** You run it alone:
   ```bash
   node .claude/skills/playtest/playtest.mjs --logic --no-shots --out <scratchpad>/lh-N 2>&1 | grep -E "PASS|FAIL|logic:"
   ```
   It exits non-zero when anything fails. It covers: colliders push a point out, WORLD bounds clamp, NPC spots/waypoints (duplicate ids, river, off-world, on colliders, reachable from spawn), every interactable (prompt shows, E responds, benches seat and stand up), every idle NPC (prompt, dialogue opens with the right speaker, all lines and questions play through, dialogue closes), emotes 1/2/3, photo P, street view V, mute M, click-to-move, and the river edge. Any new console error during a test fails that test.
2. **In parallel, read-only Haiku agents** (`model: "haiku"`; never Opus) (they must not start the dev server):
   - `bug-hunter`: "Hunt bugs in src/, focused on the latest commit then the rest. Report path:line with a concrete failure scenario."
   - `placement-auditor`: "Audit placement; resolve anonymous collider overlaps to props; report real defects only."
   - `npc-auditor` when `npcData.ts` changed.
3. **Verify every finding** against the code before acting: read the cited lines, reproduce with `--logic` or a one-off `--at`. Haiku findings are often arithmetic guesses; mark them PLAUSIBLE until you have seen the failure.
4. **Add a test when you find a bug** that the suite missed: put a `test('name', ...)` in the `--logic` block of `playtest.mjs` (use `go(x, z)`, `st()`, `key()`, `expect()`), so it cannot regress.

## Known / deliberate
- The hallway axis landmarks (big tree, statue, light tree) are solid on purpose.
- Opposing rows of stalls are exempt from the facing rule.
- Overlapping colliders inside one prop are intentional chains; only overlaps **between** props, or on the hallway axis/kerb gaps, are defects.
- NPCs with hobbies claim activities in `occupied`, and the player's prompt skips claimed ones. The interact tests reserve free activities with a `playtest-hold`, release one per test, and for one an NPC still holds (headless NPCs walk ~20x slow) check that the prompt stays hidden. "in use by X: prompt hidden" is a pass, not a skip.
- `npc:` tests also fail when a nearby activity wins the E key from every approach (`__hako.interactableWins()`): keep activity spots well clear of idle NPCs.

## Extending
`window.__hako` (src/world/core/debug.ts, dev only) exposes `store`, `layout`, `npcs`, `findPath`, `resolveMovement`, `teleport(x, z)` and `debug.frames`. Add what a new test needs there, never to production code paths.

**Model rule:** every `general-purpose` agent (or any agent without a pinned `model:`) gets an explicit `model` on the Agent call: `haiku` for read-only scanning or run-and-report work, `sonnet` for anything that writes or judges. Never leave it unset and never `opus`.
