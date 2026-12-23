import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";

export default [
  {
    ignores: ["**/dist/**", "**/node_modules/**", "**/.next/**", "**/coverage/**"],
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,mjs,jsx}"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: { ...globals.browser, ...globals.node },
    },
  },
  {
    files: ["frontend/src/**/*.{js,jsx}"],
    plugins: { react },
    rules: {
      "react/jsx-uses-vars": "error",
    },
    settings: {
      react: { version: "19.3" },
    },
  },
  {
    files: ["apps/web/src/**/*.{js,jsx}"],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
];
