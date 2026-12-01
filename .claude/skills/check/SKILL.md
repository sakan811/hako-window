---
name: check
description: Run the repo's typecheck, lint and production build and summarise the failures. Use before committing, after any code change, or when asked if the project "builds", "passes", or is "clean".
---

# Check the project

Run these from the repo root, in order, and stop at the first step that fails:

```bash
pnpm exec tsc -b --noEmit   # typecheck (strict, verbatimModuleSyntax)
pnpm lint                   # oxlint
pnpm build                  # tsc -b + vite build
```

Always use pnpm. Never use npm or npx, and never create a `package-lock.json`.

## Reading the results
- **Expected lint warnings:** fast-refresh warnings in `src/world/props/parts.tsx` only. Anything else is new.
- **`verbatimModuleSyntax` errors** ("... is a type and must be imported using a type-only import"): use `import type { X }`, or `import { type X }` when mixed with values.
- **Bundle-size warnings** from vite (chunk > 500 kB) are expected, because three.js is large. Don't "fix" them unless asked.

## Reporting
Report each problem as `path:line`, then the error code and a one-line message, grouped by step. If everything passes, say so in one line. Don't paste the full logs.
