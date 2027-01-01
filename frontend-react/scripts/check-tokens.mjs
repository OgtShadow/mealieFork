// Checks the design tokens. Needs only Node: node frontend-react/scripts/check-tokens.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = process.argv[2] ?? fileURLToPath(new URL("../src", import.meta.url));
const TOKENS = join(SRC, "theme", "tokens.css");
const problems = [];

const css = readFileSync(TOKENS, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const DARK = "[data-mantine-color-scheme=\"dark\"]";
const readBlock = (start) => {
  const at = css.startsWith(start) ? 0 : css.indexOf(`\n${start}`);
  if (at < 0) throw new Error(`tokens.css has no ${start}`);
  const from = css.indexOf("{", at) + 1;
  return Object.fromEntries([...css.slice(from, css.indexOf("}", from)).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
};
const light = readBlock(":root,");
const dark = readBlock(`${DARK},`);
const modes = [["light", light], ["dark", dark]];
for (const color of new Set([...css.matchAll(/\n\[data-color="([\w-]+)"\] \{/g)].map(([, name]) => name).filter(name => name !== "basil"))) {
  const own = readBlock(`[data-color="${color}"] {`);
  const ownDark = readBlock(`${DARK}[data-color="${color}"],`);
  for (const name of Object.keys({ ...own, ...ownDark })) {
    if (!own[name] || !ownDark[name]) problems.push(`${color}: ${name} must be in both modes`);
    if (!light[name]) problems.push(`${color}: unknown token ${name}`);
  }
  modes.push([`${color} light`, { ...light, ...own }], [`${color} dark`, { ...dark, ...ownDark }]);
}

// 1. Every color has a value in both modes, and dark mode adds no names of its own.
for (const name of Object.keys(light)) {
  if (name.startsWith("--color-") && !dark[name]) problems.push(`${name}: missing in dark mode`);
}
for (const name of Object.keys(dark)) {
  if (!light[name]) problems.push(`${name}: defined only in dark mode`);
}

// 2. Contrast (WCAG 2.2): 4.5 for text, 3 for control edges and focus.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const status = ["danger", "success", "warning", "info"];
const PAIRS = [
  ...["text", "text-muted", "primary", ...status].flatMap(t => [[t, "bg", 4.5], [t, "surface", 4.5]]),
  ["text", "surface-hover", 4.5], ["text-muted", "surface-hover", 4.5],
  ["text", "primary-soft", 4.5], ["primary", "primary-soft", 4.5],
  ...status.flatMap(s => [[s, `${s}-soft`, 4.5], ["text", `${s}-soft`, 4.5]]),
  ["on-primary", "primary", 4.5], ["on-primary", "primary-hover", 4.5],
  ["on-danger", "danger", 4.5], ["on-danger", "danger-hover", 4.5],
  ["on-accent", "accent", 4.5],
  ["border-strong", "surface", 3], ["border-strong", "bg", 3],
  ["focus", "bg", 3], ["focus", "surface", 3],
];
for (const [mode, tokens] of modes) {
  for (const [front, back, min] of PAIRS) {
    const [a, b] = [tokens[`--color-${front}`], tokens[`--color-${back}`]];
    if (![a, b].every(value => /^#[0-9a-f]{6}$/i.test(value ?? ""))) {
      problems.push(`${mode}: ${front} and ${back} must be 6-digit hex colors`);
      continue;
    }
    const ratio = contrast(a, b);
    if (ratio < min) problems.push(`${mode}: ${front} on ${back} has contrast ${ratio.toFixed(2)}, needs ${min}`);
  }
}

// 3. No raw colors and no unknown tokens elsewhere in the code.
const files = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]);
for (const file of files(SRC).filter(f => /\.(css|jsx?)$/.test(f) && f !== TOKENS && !/\.test\.jsx?$/.test(f))) {
  readFileSync(file, "utf8").split("\n").forEach((line, i) => {
    const where = `${relative(SRC, file)}:${i + 1}`;
    if (/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|oklch)\(/i.test(line) && !line.includes("token-check-ignore")) {
      problems.push(`${where}: raw color, use a token`);
    }
    for (const [, name] of line.matchAll(/var\((--(?:color|space|font|text|leading|weight|radius|size|width|duration|layer|shadow|border|focus)-[\w-]+)\s*[,)]/g)) {
      if (!light[name]) problems.push(`${where}: unknown token ${name}`);
    }
  });
}

console.log(problems.length ? problems.join("\n") : `OK: ${Object.keys(light).length} tokens, ${modes.length / 2} colors`);
process.exitCode = problems.length ? 1 : 0;
