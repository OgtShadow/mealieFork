---
title: Start Dependent Requests as Early as Possible
impact: CRITICAL
tags: async, parallelization, dependencies
---

## Start Dependent Requests as Early as Possible

When only one request depends on another, do not make the independent ones wait. Plain promises are enough; do not add a library.

**Incorrect (profile waits for config):**

```js
const [user, config] = await Promise.all([fetchUser(), fetchConfig()])
const profile = await fetchProfile(user.id)
```

**Correct (config and profile run in parallel):**

```js
const userPromise = fetchUser()
const [user, config, profile] = await Promise.all([
  userPromise,
  fetchConfig(),
  userPromise.then(user => fetchProfile(user.id)),
])
```

In components, give each request its own `useQuery`. Use `enabled` only for a query that really needs the result of another one.
