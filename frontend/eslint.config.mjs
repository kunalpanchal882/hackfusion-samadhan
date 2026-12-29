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
