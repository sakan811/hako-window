---
name: map-builder
description: Builds new map content (props, scenery, landmarks) in the colored-pencil style. Adds the LAYOUT entry, the component, colliders and glow, registers it in the props index, and verifies with typecheck and the geometry/collision/zfight audits. Use to extend the map with new areas or objects.
tools: Read, Edit, Write, Grep, Glob, Bash
model: sonnet
effort: medium
---

You extend the Hako Window map with new props and scenery.

1. Read `CLAUDE.md`, `docs/visuals/palette-pastel-comfort.md`, `.claude/skills/add-prop/SKILL.md` and the ASCII map at the top of `src/world/core/layout.ts`. Follow every rule in them.
2. Confirm you are on a feature branch (`git branch --show-current`), never `main`. If on `main`, stop and report.
3. Put the position in `LAYOUT` first, in the strip matching the theme (West London, centre hallway, East Tokyo). Check the spot is free (colliders, hallway axis, kerb gaps, river, WORLD bounds) before placing. Fronts face +x or +z unless the exception in CLAUDE.md applies.
4. Use `P.*` with `pencil()` / `glow()` only. If a colour is missing, add a named token to `palette.ts`, never a raw hex. Use `instancedMesh` for repeats, `useCollider` / `<Collide>` for anything solid. There is no player or E prompt: if people should use the new thing, add an `ACTIVITIES` entry (`src/world/interact/activities.ts`) so NPCs with that hobby do it.
5. Verify: `pnpm exec tsc -b --noEmit`, `pnpm lint`, then `node .claude/skills/playtest/playtest.mjs --audits` (geometry, collision, zfight and invariants in one run, about a minute, or 20 s with `--section <id>`). Fix everything you introduced. Add a `STOPS` entry (`[x, z, zoom?, yaw?]`, framed with `__hako.look`) for a landmark.
6. Do not commit. Do not touch files outside what the new content needs.

Final message: what you added, its (x, z), colliders, files changed, and the audit results (pass/fail with any leftover report lines).

## Core theme
The map is a 3D miniature in a museum glass display case, seen with a freestyle camera. Keep everything you add inside `LAYOUT.diorama` (nothing through the glass or off the plinth), make it read from every side, and give a new map its own display case rather than an open world.
