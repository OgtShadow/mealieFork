import eslintReact from "@eslint-react/eslint-plugin";
import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import query from "@tanstack/eslint-plugin-query";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";

const HTML_MESSAGE = "Show user HTML only with <SafeMarkdown> or <SafeInlineMarkdown>.";
const HTML_PROPS = "/^(innerHTML|outerHTML|srcdoc|srcDoc|dangerouslySetInnerHTML)$/";
const HTML_CALLS = "/^(insertAdjacentHTML|createContextualFragment|setHTMLUnsafe|parseHTMLUnsafe)$/";

export default [
  // src/api/mealie/ is a copy, see scripts/copy-api-client.mjs
  { ignores: ["dist/", "src/api/mealie/"] },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  js.configs.recommended,
  eslintReact.configs.recommended,
  reactHooks.configs.flat.recommended,
  ...query.configs["flat/recommended"],
  stylistic.configs.customize({ semi: true, quotes: "double", jsx: true }),
  {
    files: ["**/*.{js,jsx,mjs}"],
    languageOptions: { globals: { ...globals.browser, ...globals.node }, parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      "@stylistic/jsx-one-expression-per-line": "off",
      "@stylistic/multiline-ternary": "off",
      "@stylistic/list-style": "off",
      "@stylistic/max-statements-per-line": "off",
      // The session cookie is readable from scripts, so injected HTML means a stolen account
      "no-restricted-syntax": ["error",
        { selector: `JSXAttribute[name.name=${HTML_PROPS}]`, message: HTML_MESSAGE },
        { selector: `Property[key.name=${HTML_PROPS}]`, message: HTML_MESSAGE },
        { selector: `AssignmentExpression[left.property.name=${HTML_PROPS}]`, message: HTML_MESSAGE },
        { selector: `CallExpression[callee.property.name=${HTML_CALLS}]`, message: HTML_MESSAGE },
        { selector: "NewExpression[callee.name='DOMParser']", message: HTML_MESSAGE },
      ],
      "no-restricted-imports": ["error", { paths: ["dompurify", "marked"].map(name => ({ name, message: HTML_MESSAGE })) }],
    },
  },
  {
    // The two places that may touch user HTML, see .claude/skills/mealie-frontend/SKILL.md
    files: ["src/shared/SafeMarkdown.jsx", "src/lib/sanitize/**"],
    rules: { "no-restricted-syntax": "off", "no-restricted-imports": "off", "@eslint-react/dom-no-dangerously-set-innerhtml": "off" },
  },
  {
    // Must keep the names that the copied API client calls
    files: ["src/api/nuxt.js"],
    rules: { "@eslint-react/no-unnecessary-use-prefix": "off" },
  },
];
