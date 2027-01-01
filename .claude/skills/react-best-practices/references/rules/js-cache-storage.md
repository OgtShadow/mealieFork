---
title: Read Storage Once
impact: LOW-MEDIUM
tags: javascript, localStorage, storage
---

## Read Storage Once

`localStorage` is synchronous. Read it once into state (`useState(() => read())` or `useLocalStorage` from `@mantine/hooks`), not on every render or in a loop.

**Never cache these in a module variable:**

- the session cookie: another tab, the server or a logout can change it at any time;
- the queue of shopping changes: `localStorage` is its source of truth.
