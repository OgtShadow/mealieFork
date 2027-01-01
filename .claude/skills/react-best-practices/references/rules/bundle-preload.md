---
title: Preload Based on User Intent
impact: MEDIUM
tags: bundle, preload, user-intent, touch
---

## Preload Based on User Intent

Load the code of the next page when the user shows intent. Phones have no hover, so handle press and focus too:

```jsx
<NavLink to="/shopping-lists" onPointerEnter={loadShopping} onPointerDown={loadShopping} onFocus={loadShopping}>
```

A repeated `import()` of the same module does nothing, so no guard is needed. Preloading is only an optimization: the page must also work without it.
