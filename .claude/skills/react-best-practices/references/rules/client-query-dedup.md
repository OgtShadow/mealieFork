---
title: Use TanStack Query for Deduplication
impact: MEDIUM-HIGH
tags: client, tanstack-query, deduplication, data-fetching
---

## Use TanStack Query for Deduplication

Components that use the same query key share one request and one cache entry. Do not fetch in `useEffect`, and do not add SWR.

```jsx
export const useRecipes = () =>
  useQuery({ queryKey: ["recipes", "list"], queryFn: () => unwrap(api.recipes.getAll()) })
```

- Put the hook in `queries.js` of the feature, so the key exists in one place.
- Use `select` when a component needs only a part of the data. It then renders only when that part changes.
- Use `useMutation` for writes and invalidate the domain key afterwards.
- Set a long `staleTime` for data that rarely changes, such as units and labels.
