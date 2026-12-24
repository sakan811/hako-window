---
name: check
description: Run the repo's typecheck, lint and production build and summarise the failures. Use before committing, after any code change, or when asked if the project "builds", "passes", or is "clean".
---

# Check the project

Run this from the repo root, in one call. It stops at the first step that fails:

```bash
pnpm lint && pnpm build     # oxlint, then tsc -b (typecheck, strict, verbatimModuleSyntax) + vite build
```

Each step takes a second or two (TS 7, incremental `tsc -b`). `pnpm build` already typechecks, so don't also run
`pnpm exec tsc -b --noEmit` before it; use that alone only when you want a typecheck without a build.

Always use pnpm. Never use npm or npx, and never create a `package-lock.json`.

## Reading the results
- **Expected lint warnings:** fast-refresh warnings in `src/world/props/parts.tsx` and the `*Room.tsx` files only. Anything else is new.
- **`verbatimModuleSyntax` errors** ("... is a type and must be imported using a type-only import"): use `import type { X }`, or `import { type X }` when mixed with values.
- **Bundle-size warnings** from vite (chunk > 500 kB) are expected, because three.js is large. Don't "fix" them unless asked.

## Reporting
Report each problem as `path:line`, then the error code and a one-line message, grouped by step. If everything passes, say so in one line. Don't paste the full logs.
