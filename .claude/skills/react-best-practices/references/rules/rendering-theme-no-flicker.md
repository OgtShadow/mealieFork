---
title: Set the Color Scheme Before React Starts
impact: MEDIUM
tags: rendering, theme, localStorage, flicker
---

## Set the Color Scheme Before React Starts

We have no server rendering, so there is no hydration mismatch. A flash of the light theme is still possible, because React starts after the first paint.

A short constant script in `frontend-react/index.html` sets `data-mantine-color-scheme` before the page is painted. Do not do this in a component with `dangerouslySetInnerHTML`: that is allowed only in `SafeMarkdown` and `SafeInlineHtml`.
