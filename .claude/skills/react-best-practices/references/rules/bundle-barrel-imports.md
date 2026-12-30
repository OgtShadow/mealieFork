---
title: Barrel File Imports
impact: MEDIUM
tags: bundle, imports, tree-shaking, barrel-files
---

## Barrel File Imports

The original rule targets servers that load unbundled packages. Our Vite build removes unused exports from ES modules, so named imports from `@mantine/core`, `@mdi/js` and `react-router` are correct.

- Do not add our own `index.js` files that re-export a whole feature. Import from the source file, so a lazy page does not pull in its neighbors.
- Do not write `import * as icons`, and do not look icons up by a dynamic name. Both keep the whole package in the bundle.
- When you add a dependency, compare the size of `pnpm build` before and after.
