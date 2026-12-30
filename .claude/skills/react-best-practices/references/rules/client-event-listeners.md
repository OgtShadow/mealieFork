---
title: Deduplicate Global Event Listeners
impact: MEDIUM
tags: client, event-listeners, subscription
---

## Deduplicate Global Event Listeners

When many components need the same browser event, subscribe once and share the value.

- First look for a ready hook in `@mantine/hooks`: `useHotkeys`, `useMediaQuery`, `useNetwork`.
- Call it once in the shell or the page, not in every list row.
- For a value of our own outside React, use `useSyncExternalStore`:

```js
const subscribe = (notify) => {
  window.addEventListener("online", notify)
  window.addEventListener("offline", notify)
  return () => {
    window.removeEventListener("online", notify)
    window.removeEventListener("offline", notify)
  }
}
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)
```
