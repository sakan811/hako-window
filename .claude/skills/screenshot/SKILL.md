---
name: screenshot
description: Take a headless screenshot of the iso world (optionally after walking or talking) to check rendering. Use after any visual change (props, scenery, lighting, shader, NPCs, HUD) or when asked to "look at", "check", or "screenshot" the world.
---

# Screenshot the world

There is no GPU in the headless environment, so the scene runs at about 1–2 fps. The script launches the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl`, which is the only setup that renders correctly here.

```bash
node .claude/skills/screenshot/shot.mjs --out /tmp/shot.png
```

| Flag | Default | Meaning |
| --- | --- | --- |
| `--out` | `/tmp/hakoniwa-shot.png` | where the PNG goes (use the session scratchpad when you have one) |
| `--wait` | `8000` | ms to wait after the canvas appears, before any keys. 8–10 s is enough for the first frame with bloom and the pencil pass |
| `--keys` | none | comma-separated steps: `KeyW:2000` holds W for 2 s (walk), a bare `KeyE` taps it (talk / next line) |
| `--size` | `1280x800` | viewport |
| `--wheel` | none | wheel delta scrolled over the canvas after the keys (positive zooms out; `4000` reaches the full display-case view, `1200` the case edges) |
| `--settle` | `15000` | ms to wait after `--wheel` for the eased zoom to settle |
| `--url` | `http://localhost:5173/` | page to open |

- If nothing is listening on :5173, the script starts `pnpm dev` itself and stops it afterwards. If you already run a dev server there, the script reuses it and leaves it running.
- It prints the PNG path to stdout. Browser console errors and page errors go to stderr, so read them: a shader compile error shows up there long before it is obvious in the image.
- Then **open the PNG with the Read tool** and actually look at it.

## Moving the camera to what you changed

The camera follows the player, who spawns at `LAYOUT.playerSpawn` (0, 10). Screen directions map to world directions like this:

- `KeyW`: screen-up = world (-1, 0, -1), toward the river and the bridge
- `KeyS`: screen-down, toward the market hall
- `KeyA`: screen-left = world (-x, +z)
- `KeyD`: screen-right = world (+x, -z)
- Hold `ShiftLeft` to run. At ~1–2 fps a 2 s hold moves the player only a little, so use longer holds (4–8 s) to cross the map.

To talk to an NPC, walk next to them and add `KeyE` (tap it again to advance a line). Example: `--keys "KeyW:3000,KeyE"`.

## What to check
- Outlines are wobbly and dark, not missing or doubled.
- Hatching is sparse. If dark areas look like a net, the `uHatch` threshold in `src/world/fx/PencilEffects.tsx` is too high.
- Glow items bloom, but nothing blows out to white.
- Nothing near the camera (+x / +z side) hides the player.
- The HUD title and hint box is visible at the top-left.
