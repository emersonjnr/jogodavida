import type { Page } from "@playwright/test";

/** Pula o onboarding: grava um perfil pronto no navegador (modo offline) antes de abrir a página. */
export async function seedProfile(page: Page, mainCareer = "builder") {
  await page.addInitScript((career) => {
    const key = "patrimonio-city:profile:v1";
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(
      key,
      JSON.stringify({
        username: "Teste_E2E",
        mainCareer: career,
        termsAcceptedAt: "2026-11-17T00:00:00.000Z",
        onboardingCompletedAt: "2026-11-17T00:00:00.000Z",
      }),
    );
  }, mainCareer);
}
