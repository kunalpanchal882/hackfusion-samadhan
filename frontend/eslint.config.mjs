import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const only = (files, group, message) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // The rules in AGENTS.md that a linter can check.
  {
    rules: {
      "max-lines": ["error", { max: 300, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  only(
    ["src/lib/**"],
    ["@/app/*", "@/features/*", "@/components/*"],
    "lib is the lowest layer. See frontend/AGENTS.md.",
  ),
  only(
    ["src/components/**"],
    ["@/app/*", "@/features/*"],
    "Shared components must not know about features. See frontend/AGENTS.md.",
  ),
  only(
    ["src/features/**"],
    ["@/app/*", "@/features/*"],
    "Use relative imports inside a feature, and none from another. See frontend/AGENTS.md.",
  ),
  // Copied from shadcn/ui and AI Elements. Kept close to the original, so updates stay easy.
  // Everything else follows the rules above.
  {
    files: [
      "src/components/ui/**",
      "src/components/ai-elements/**",
      "src/hooks/use-mobile.ts",
      "src/hooks/use-highlighted-code.ts",
      "src/lib/highlighter.tsx",
    ],
    rules: {
      "max-lines": "off",
      "max-lines-per-function": "off",
      "no-restricted-imports": "off",
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "jsx-a11y/role-has-required-aria-props": "off",
      "react-hooks/immutability": "off",
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/static-components": "off",
      "react-hooks/incompatible-library": "off",
      "react-hooks/exhaustive-deps": "off",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
