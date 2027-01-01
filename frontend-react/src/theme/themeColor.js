/**
 * Keeps the theme-color of the page equal to its background. Phones paint the bar around the page
 * with it. The mode and the main color are marked on <html>, so we follow these marks.
 */
export function followThemeColor() {
  const root = document.documentElement;
  const meta = document.querySelector("meta[name=theme-color]");
  const update = () => meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--color-bg"));
  new MutationObserver(update).observe(root, { attributeFilter: ["data-mantine-color-scheme", "data-color"] });
  update();
}
