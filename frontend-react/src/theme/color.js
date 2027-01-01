/** The main colors from tokens.css. The first one is the default. */
export const COLORS = ["basil", "plum", "orange", "blue"];

const STORAGE_KEY = "mealie.color";

/** index.html puts the saved color on the page before it shows, so nothing blinks. */
export function readColor() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return COLORS.includes(saved) ? saved : COLORS[0];
}

export function saveColor(color) {
  localStorage.setItem(STORAGE_KEY, color);
  document.documentElement.setAttribute("data-color", color);
}
