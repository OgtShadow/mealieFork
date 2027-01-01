/** The departments in the order of a walk through a shop. The colors become the user's data, so they are not tokens. */
const STARTERS = [
  ["produce", "#4c9a3f"], ["bakery", "#c98a3a"], ["dairy", "#4a90d9"], ["meat", "#c0504d"], ["fish", "#2a9d9d"], ["frozen", "#6fb7e0"], // token-check-ignore
  ["dry", "#d1a94a"], ["canned", "#a6603b"], ["sauces", "#d9743a"], ["spices", "#8f6f3f"], ["sweets", "#c96aa5"], ["drinks", "#3f7fbf"], // token-check-ignore
  ["alcohol", "#8a3f5f"], ["baby", "#e39bb4"], ["hygiene", "#7d6fc4"], ["household", "#6b7f8c"], ["pets", "#9a7355"], // token-check-ignore
];

/** A set to begin with. `name` gives the name of a department in the language of the user. */
export const starterCategories = name => STARTERS.map(([department, color]) => ({ department, color, name: name(department) }));
