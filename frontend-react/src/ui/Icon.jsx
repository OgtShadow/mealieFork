/** Decorative icon. The text next to it, or the aria-label of its button, carries the meaning. */
export function Icon({ path, size = "var(--size-icon)" }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ width: size, height: size, flex: "none" }} fill="currentColor" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}
