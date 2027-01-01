import { useEffect } from "react";

/** Keeps the screen on. The browser drops the lock when the page is hidden, so ask again afterwards. */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock;
    let stopped = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await navigator.wakeLock.request("screen");
        if (stopped) lock.release();
      }
      catch {
        // Not allowed, for example in battery saving mode. Cooking still works.
      }
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release();
    };
  }, [active]);
}
