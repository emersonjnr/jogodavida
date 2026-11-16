import { expect, test } from "@playwright/test";

import { seedProfile } from "./helpers";

// Fase 4: o selo de nível leva à tela de progresso, que explica o XP e lista
// as conquistas. Cidade nova (modo offline): nível 1 e nada conquistado.

test("level badge opens the progress page with XP rules and achievements", async ({
  page,
}) => {
  await seedProfile(page, "farmer");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  const badge = page.getByTestId("progress-link");
  await expect(badge).toContainText("1");
  await badge.click();

  await expect(
    page.getByRole("heading", { name: "Meu progresso" }),
  ).toBeVisible();
  await expect(page.getByTestId("progress-level")).toContainText(
    "Cidade nível 1",
  );
  await expect(page.getByTestId("progress-level")).toContainText(
    "Nenhum ponto vem do valor em reais",
  );
  await expect(page.getByTestId("xp-items").getByRole("listitem")).toHaveCount(
    7,
  );
  const achievements = page.getByTestId("achievements").getByRole("listitem");
  await expect(achievements).toHaveCount(7);
  await expect(
    page.locator('[data-testid="achievements"] [data-unlocked="true"]'),
  ).toHaveCount(0);
  await expect(page.getByTestId("secondary-careers")).toContainText(
    "A próxima vaga abre no nível 4.",
  );

  await page.getByRole("link", { name: "Voltar para a cidade" }).click();
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
});
