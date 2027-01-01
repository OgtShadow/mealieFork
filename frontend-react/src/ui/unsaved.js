import { useEffect, useId, useRef } from "react";

/** The forms on the screen with changes that are not saved. */
const forms = new Set();

export const hasUnsaved = () => forms.size > 0;

const warn = (event) => {
  if (hasUnsaved()) event.preventDefault();
};

/**
 * Asks before people leave a page with a changed form (see UnsavedGuard.jsx).
 * Returns a function to call after saving, just before the page changes.
 */
export function useUnsaved(dirty) {
  const id = useId();
  const releasedRef = useRef(false);
  useEffect(() => {
    if (!dirty || releasedRef.current) return;
    forms.add(id);
    window.addEventListener("beforeunload", warn);
    return () => {
      forms.delete(id);
      if (!hasUnsaved()) window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, id]);
  return () => {
    releasedRef.current = true;
    forms.delete(id);
  };
}
