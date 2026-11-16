import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Vitest roda os testes unitários rápidos (funções puras, componentes React).
// Os testes ponta a ponta (e2e) ficam em tests/e2e e rodam com o Playwright.
export default defineConfig({
  plugins: [react()],
  // Faz o Vitest entender o atalho de import "@/..." definido no tsconfig.json.
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    // tests/rls roda separado (npm run test:rls), pois acessa o banco real.
    exclude: ["node_modules", ".next", "tests/e2e", "tests/rls", "supabase"],
  },
});
