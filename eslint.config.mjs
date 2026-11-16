import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Precisa vir por último: desliga regras do ESLint que brigariam com a formatação do Prettier.
  prettier,
  globalIgnores([
    ".next/**",
    ".next-e2e/**",
    "out/**",
    "build/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    "next-env.d.ts",
    // As Edge Functions rodam no Deno (não no Node) e terão ferramentas próprias.
    "supabase/functions/**",
  ]),
]);

export default eslintConfig;
