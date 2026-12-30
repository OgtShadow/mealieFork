/**
 * Keeps the theme-color of the page equal to its background. Phones paint the bar around the page
 * with it. Mantine marks the current mode on <html>, so that mark is what we follow.
 */
export function followThemeColor() {
  const root = document.documentElement;
  const meta = document.querySelector("meta[name=theme-color]");
  const update = () => meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--color-bg"));
  new MutationObserver(update).observe(root, { attributeFilter: ["data-mantine-color-scheme"] });
  update();
}
