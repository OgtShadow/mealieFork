---
title: Dynamic Imports for Pages and Heavy Components
impact: CRITICAL
tags: bundle, dynamic-import, code-splitting, lazy
---

## Dynamic Imports for Pages and Heavy Components

**Pages** load through the router. One loader is shared with preloading:

```jsx
const loadShopping = () => import("../features/shopping/ShoppingPage.jsx")

{ path: "/shopping-lists", lazy: async () => ({ Component: (await loadShopping()).ShoppingPage }) }
```

**Heavy components** (image cropper, JSON editor, drag and drop in the editor) load through `React.lazy`:

```jsx
const ImageCropper = lazy(() => import("./ImageCropper.jsx").then(m => ({ default: m.ImageCropper })))

<Suspense fallback={<Skeleton h={300} />}>
  <ImageCropper file={file} />
</Suspense>
```

Do not split small components: each extra file is a request, which is slow on a phone.
