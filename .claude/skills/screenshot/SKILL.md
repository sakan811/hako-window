---
name: screenshot
description: Take a headless screenshot of the diorama (optionally pointing the camera somewhere or following an NPC) to check rendering. Use after any visual change (props, scenery, lighting, shader, NPCs, HUD) or when asked to "look at", "check", or "screenshot" the world.
---

# Screenshot the world

There is no GPU in the headless environment, so the scene runs at about 1–2 fps. The script launches the cached Playwright chromium with `--use-gl=angle --use-angle=gl-egl`, which is the only setup that renders correctly here.

```bash
node .claude/skills/screenshot/shot.mjs --out /tmp/shot.png
node .claude/skills/screenshot/shot.mjs --out <scratchpad>/x.png --batch "a.png=__hako.look(0,10,38) ;; b.png=__hako.look(-27,-4.2,90)" --frames 16
```

Waits are counted in rendered frames (`__hako.debug.frames`), not fixed delays. Booting costs ~30 s (more on a cold dev
server); each frame then costs ~1-3 s at 1280x800. So **batch several views into one call** rather than paying the boot
per view, and pass `--keep-dev` when you will call the script again soon.

| Flag | Default | Meaning |
| --- | --- | --- |
| `--out` | `/tmp/hako-window-shot.png` | where the PNG goes (use the session scratchpad when you have one) |
| `--frames` | `8` | frames rendered after `--eval` / each `--batch` item / `--wheel` before the shot. `16` for a zoomed-in cut-away, `24` for a follow to converge |
| `--batch` | none | several shots in one boot: `file=expr` pairs separated by `;;` (relative files go next to `--out`) |
| `--dpr` | `1` | render scale. The shot is taken at 1x, so higher only costs time |
| `--keep-dev` | off | leave a dev server the script started running, so the next call skips Vite's cold start |
| `--wait` | none | extra ms after boot (boot already waits for 8 rendered frames) |
| `--keys` | none | comma-separated steps: `KeyW:2000` holds W for 2 s (pans the camera), a bare `KeyZ` taps it (snap-orbit) |
| `--eval` | none | JS run in the page after the keys, e.g. `"__hako.look(-27, -4.2, 90)"` or `"__hako.selectNpc('baker')"` |
| `--after` | none | extra ms after `--eval` / each batch item, on top of `--frames` |
| `--size` | `1280x800` | viewport |
| `--wheel` | none | wheel delta scrolled over the canvas after the keys (positive zooms out; `4000` reaches the full display-case view, `1200` the case edges) |
| `--settle` | none | extra ms after `--wheel` (which already waits for max(`--frames`, 20) frames) |
| `--url` | `http://localhost:5173/` | page to open |

- If nothing is listening on :5173, the script starts `pnpm dev` itself and stops it afterwards. If you already run a dev server there, the script reuses it and leaves it running.
- It prints the PNG path to stdout. Browser console errors and page errors go to stderr, so read them: a shader compile error shows up there long before it is obvious in the image.
- Then **open the PNG with the Read tool** and actually look at it.
- **The app boots on the overview hub.** A plain `__hako.look(...)` shot frames the hub, not a district. Enter the section first (`__hako.enterSection('prague')`, ids in `core/sections.ts`), wait about 20 s (`--after 20000`), then `look(...)`, or go in a building with `__hako.enter(id)` (ids in `core/interiors.ts`).
- If another dev server already runs on :5173, the script reuses it, so the shot shows that server's tree, not yours.

## Pointing the camera at what you changed

There is no player: the camera is free and starts at `LAYOUT.cameraStart` (0, 10). The easiest way to frame something is
the dev hook `window.__hako` (`src/world/core/debug.ts`) through `--eval`:

- `__hako.look(x, z, zoom?, yaw?, pitch?)` snaps the camera onto (x, z) on the next frame. `zoom` is 6..120 (38 is the
  default view, below ~20 the view eases onto the whole display case, above 55 a walk-in building within 12 m of the focus
  cuts away to show its interior). `yaw` orbits in radians (0 = default south-east view, `Math.PI` looks from the
  north-west); `pitch` tilts (about 0.26..1.4 rad).
- `__hako.selectNpc('id')` follows an NPC (as clicking them does) and shows their overheard caption; `null` releases.
- `__hako.camera()` returns `{ x, z, zoom, yaw, pitch, watching }`.

Examples:

```bash
node .claude/skills/screenshot/shot.mjs --out <scratchpad>/pub.png --eval "__hako.look(-27, -4.2, 90)" --frames 16   # pub, cut away
node .claude/skills/screenshot/shot.mjs --out <scratchpad>/back.png --eval "__hako.look(22, -4.5, 45, Math.PI)"       # Nakamise from the north
node .claude/skills/screenshot/shot.mjs --out <scratchpad>/npc.png --eval "__hako.selectNpc('couple')" --frames 24    # follow + caption
```

Keys also work (`--keys`): WASD / arrows pan screen-relative (Shift faster), Q / R orbit, Z / X snap-orbit 90 deg,
PageUp / PageDown tilt, Home resets, Esc stops following, P photo mode, H hides the title card. At ~1 fps a hold moves
only a little, so prefer `--eval` for anything more than a nudge.

## What to check
- Outlines are wobbly and dark, not missing or doubled.
- Hatching is sparse. If dark areas look like a net, the `uHatch` threshold in `src/world/fx/PencilEffects.tsx` is too high.
- Glow items bloom, but nothing blows out to white.
- Nothing near the camera (+x / +z side) hides what is behind it; zoomed in, walk-in buildings show their interior.
- The HUD title card is visible at the top-left (it collapses after ~11 s or on a key press; H toggles it).
