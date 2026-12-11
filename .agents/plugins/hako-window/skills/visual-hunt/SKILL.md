---
name: visual-hunt
description: Strict visual bug hunt over the whole map. Runs the playtest screenshot tour, shards the PNGs across Haiku reviewer agents, then verifies and ranks what they report. Use after visual changes, before releases, or when asked to "hunt visual bugs" or "look over the whole map".
---

# Visual hunt

1. **Tour (you run it, once, alone).** Parallel runs fight over port 5173, so never let a subagent start the dev server while a tour is running.
   ```bash
   node .claude/skills/playtest/playtest.mjs --out <scratchpad>/vh-N > <scratchpad>/vh-N.log 2>&1   # run_in_background, 15-20 min headless (57 stops)
   ```
   Then read `report.json`: any non-noise `console` entry (ignore `GPU stall`, `THREE.Clock`, `PCFSoftShadowMap`) is a bug already.
2. **Shard the PNGs** into 4 groups of about 15 by region and spawn one `general-purpose` agent per group with `model: "haiku"` (never Opus), in parallel, read-only (no edits, no dev server):
   - centre + river: `start big-tree hall-statue light-tree market-hall hall-south-end hall-bench-w river-w river-e tower-bridge elizabeth-tower pub double-decker cabs phone-boxes`
   - London west: `london-eye carousel ice-rink igloo warming-hut chalet-street festive-arch xmas-cottage bandstand snowman-family reindeer-pen sw-plaza w-edge sw-corner`
   - Tokyo east: `kaminarimon nakamise shrine ema-wall cocoa-hut koi-pond star-flyer tunnel gold-trees izakaya torii vending konbini imagawayaki e-edge se-corner`
   - orbits, overview and interiors: `hallway-from-sw london-from-nw tokyo-from-ne nakamise-from-n case-overview case-overview-orbit pub-inside pub-inside-orbit konbini-inside konbini-inside-orbit xmas-cottage-inside xmas-cottage-inside-orbit`
   Keep the stop list in sync with `STOPS` in `playtest.mjs` (`--list`).
3. **Reviewer prompt** must include: the PNG directory, the file list, "the camera focus (filename = location) is at screen centre; `*-inside*` shots are zoomed in with camera-facing walls and roof cut away on purpose; `*-from-*` / `*-orbit` shots look from another side", what to look for (z-fighting, floating/buried props, clipping, wrong facing, black or untextured meshes, stretched geometry, glow/bloom overshoot, shader artifacts, HUD overlap or clipping, trees/walls hiding people or buildings, cut-away interiors that do not read: walls left standing on the camera side, empty or clipped furniture), the **known and deliberate list** to skip (see below), and the report format: file, screen position, what is wrong, confidence high/med/low, "none" for clean shots.
4. **Verify before fixing.** Haiku over-reports. Open every med+ finding's PNG yourself (Read tool), and re-shoot it with `playtest.mjs --only <stop>` or `--at x,z` after a change. Drop what you cannot see. Cross-check recurring findings against the code (the cone on the bus roof was an intentional tree, for instance).
5. **Rank** (visible in the default view and recurring first) and report with stop name and coordinates. Fixes go through `stress-test` step 5 or a normal edit; always re-run the affected stops after.

## Known / deliberate (skip these)
- Near rows (chalet row B, yatai row B, izakaya row B) show their backs to the default camera.
- The ground slab floats over a dark void at the south, west and east edges (open question, not a regression).
- The big tree, statue and light tree are solid on the hallway axis.
- Zoomed-in shots of the pub, konbini and Xmas cottage show them cut away (low curbs on the camera side, no roof): intended.
- HUD title card collapses to a small bar after about 11 s or on a key press; H toggles it.

## Pitfalls
- The camera focus is at the centre of each shot; there is no player character.
- 1 fps headless: shots show the scene after about 7 frames (16 for zoomed-in stops), so NPCs may be mid-stride; do not report animation as a bug.
- Do not run `pkill -f playtest.mjs` from the shell tool: it matches its own command line and kills the shell.

**Model rule:** every `general-purpose` agent (or any agent without a pinned `model:`) gets an explicit `model` on the Agent call: `haiku` for read-only scanning or run-and-report work, `sonnet` for anything that writes or judges. Never leave it unset and never `opus`.
