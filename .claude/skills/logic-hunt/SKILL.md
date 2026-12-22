---
name: logic-hunt
description: Strict gameplay and code logic hunt. Runs the scripted playtest logic suite (camera pan/clamp/reset, following an NPC and the overheard caption, building cut-aways, NPC route and activity reachability, keys), plus read-only Haiku bug-hunter and placement-auditor agents. Use after camera, store, collision, NPC, activity or input changes, or when asked to "hunt logic bugs" or "stress test the game".
---

# Logic hunt

1. **Scripted suite (no screenshots, about 8 min in one run; run it in the background, or split it with `--section` / `--tests` as in the playtest skill).** You run it alone, with the
   in-page audits in the same boot:
   ```bash
   node .claude/skills/playtest/playtest.mjs --audits --logic --out <scratchpad>/lh-N 2>&1 | grep -E "^\[|PASS|FAIL|logic:"
   ```
   The audits come first and write nothing until the end, so to give the agents in step 2 the `world`
   data, run `--audits --out <scratchpad>/au` first (3-4 min, less when split by section), then start the logic run with `--logic --no-shots`.
   It exits non-zero when anything fails. It covers: WORLD bounds clamp in `resolveMovement`; NPC spots/waypoints of every
   route and schedule (duplicate ids, river, off-world, >= 0.4 m clear of colliders, straight legs clear, reachable by
   `findPath` from the hallway); every activity stand spot reachable by NPC nav; every hobby kind exists; the camera (W
   pans screen-up at yaw 0 and 90 deg, ArrowRight screen-right at 135 deg, focus clamped inside `LAYOUT.diorama`, zooming
   far out frames the case, Home resets focus/zoom/yaw/pitch); watching (`selectNpc` makes the focus converge on the NPC,
   the HUD caption shows their name and one of their lines, Escape in the settings panel only closes it, Escape and a pan
   key release the follow); wanderers actually move; rabbit holes (every walk-in building stays closed from outside at zoom 110; going in with
   `__hako.enter(id)` opens its camera-side walls, hides every other building, and stepping out restores them; I / Esc; the
   camera is held on the room table); photo P / Esc, mute M, title H, WASD while the volume slider has focus; and no console error in the run.
   Any new console error during a test fails that test.
2. **In parallel, read-only Haiku agents** (`model: "haiku"`; never Opus) (they must not start the dev server). Pass
   them the path of `report.json` from the audit run: its `world` field holds every collider in world coordinates, every
   activity spot and NPC route, so they compute clearances instead of reconstructing colliders from source:
   - `bug-hunter`: "Hunt bugs in src/, focused on the latest commit then the rest. Report path:line with a concrete failure scenario."
   - `placement-auditor`: "Audit placement; resolve anonymous collider overlaps to props; report real defects only."
   - `npc-auditor` when `npcData.ts` changed.
3. **Verify every finding** against the code before acting: read the cited lines, reproduce with `--logic` or a one-off `--at`. Haiku findings are often arithmetic guesses; mark them PLAUSIBLE until you have seen the failure.
4. **Add a test when you find a bug** that the suite missed: put a `test('name', ...)` in the `--logic` block of `playtest.mjs` (use `look(x, z, zoom, yaw)`, `cam()`, `st()`, `key()`, `until()`, `waitFrames()`, `expect()`), so it cannot regress.

## Known / deliberate
- The hallway axis landmarks (big tree, statue, light tree) are solid on purpose.
- Opposing rows of stalls are exempt from the facing rule.
- Overlapping colliders inside one prop are intentional chains; only overlaps **between** props, or on the hallway axis/kerb gaps, are defects.
- Headless runs at ~0.3-1 fps and `dt` is capped at 0.05 s per frame, so waits are counted in rendered frames (`waitFrames`, `until`), never in wall-clock time. NPCs walk ~20x slower than in a browser.
- The rabbit-hole tests count opaque meshes reaching wall height (top > 2.3 m) on the camera's side of the footprint; furniture stays below that. If a new tall interior piece stands against a camera-side wall, the test will flag it: move it to a back wall (see docs/features/enterable-buildings.md).

## Extending
`window.__hako` (src/world/core/debug.ts, dev only) exposes `store`, `layout`, `npcs`, `npcPoses`, `activities`, `occupied`, `findPath`, `resolveMovement`, `look(x, z, zoom?, yaw?, pitch?)`, `selectNpc(id)`, `camera()`, `debug.frames` and `debug.scene`. Add what a new test needs there, never to production code paths.

**Model rule:** see "Models" in `docs/agents/models-and-agents.md` (explicit `haiku` or `sonnet` on every Agent call, never `opus`).
