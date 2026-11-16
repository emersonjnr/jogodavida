import { defineConfig, devices } from "@playwright/test";

// O Playwright abre um navegador de verdade e usa o app como um usuário (testes e2e).
// Ele sobe um servidor próprio na porta 3100, em modo offline (sem Supabase),
// para os testes não criarem usuários de teste no banco de desenvolvimento.
const PORT = 3100;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  // O servidor de desenvolvimento compila cada página na primeira visita:
  // com testes em paralelo, isso pode passar dos 5 s padrão.
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [
    // Mobile-first: testamos primeiro com tela de celular.
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `npx next dev --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { NEXT_PUBLIC_CITY_STORAGE: "local", NEXT_DIST_DIR: ".next-e2e" },
  },
});
