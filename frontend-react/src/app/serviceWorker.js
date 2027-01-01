/**
 * Keeps the code of the app on the device, so it opens without the server. Browsers allow this only with https
 * and on localhost. A new version takes over when the app starts: later it would take away the code of an open
 * page, and a reload would lose a form that is not saved.
 */
export async function startServiceWorker() {
  if (!import.meta.env.PROD || !navigator.serviceWorker) return;
  try {
    const { waiting } = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    if (!waiting) return;
    navigator.serviceWorker.addEventListener("controllerchange", () => window.location.reload(), { once: true });
    waiting.postMessage({ type: "SKIP_WAITING" });
  }
  catch {
    // The app works without it, but needs a connection to start
  }
}
