// Copies Mealie's API client, which upstream keeps in frontend/: node frontend-react/scripts/copy-api-client.mjs
// Run it after an upstream merge. Do not edit the files in src/api/mealie/ by hand.
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = fileURLToPath(new URL("../../frontend/app/lib/api", import.meta.url));
const TARGET = fileURLToPath(new URL("../src/api/mealie", import.meta.url));
// Describes the start page setting of Mealie's own frontend and needs Vue
const SKIP = join(SOURCE, "types", "activity.ts");
// Functions that Nuxt imports on its own. src/api/nuxt.js has replacements.
const NUXT = ["useNuxtApp", "useMealieAuth", "useGlobalI18n"];

rmSync(TARGET, { recursive: true, force: true });
cpSync(SOURCE, TARGET, { recursive: true, filter: file => file !== SKIP });

for (const entry of readdirSync(TARGET, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const code = readFileSync(file, "utf8");
  const used = NUXT.filter(name => code.includes(`${name}(`));
  if (used.length) writeFileSync(file, `import { ${used.join(", ")} } from "~/nuxt";\n${code}`);
}
