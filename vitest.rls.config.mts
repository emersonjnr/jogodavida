import { defineConfig } from "vitest/config";

// Configuração separada para os testes de segurança (RLS) contra o Supabase real.
// Eles usam a rede e criam usuários anônimos, por isso não rodam junto com `npm test`.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["tests/rls/**/*.test.ts"],
    testTimeout: 30_000,
  },
});
