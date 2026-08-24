import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const rtlLogicalProperties = {
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-syntax": [
      "error",
      {
        selector:
          "JSXAttribute[name.name='className'] Literal[value=/(?:^|\\s)(?:(?:ml|mr|pl|pr)-\\d|left-|right-|text-(?:left|right))/]",
        message:
          "Use logical Tailwind utilities (ms-, me-, ps-, pe-, start-, end-, text-start/text-end) instead of physical directional ones so layouts survive RTL/LTR switching.",
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  rtlLogicalProperties,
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
