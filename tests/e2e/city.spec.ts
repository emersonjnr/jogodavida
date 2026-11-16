import { expect, test } from "@playwright/test";

import { seedProfile } from "./helpers";

// Fluxo da Fase 1 no modo offline (localStorage), sem depender do Supabase:
// construir uma casa, subir de nível e conferir que continua lá após recarregar.

test("build a house, level it up and keep it after reload", async ({
  page,
}) => {
  await seedProfile(page, "builder");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await expect(page.getByText("Modo offline", { exact: false })).toBeVisible();
  await expect(page.getByTestId("city-count")).toHaveText("Nenhuma construção");

  await page.getByRole("button", { name: "Casa" }).click();
  await expect(
    page.getByText("Toque no chão para construir: Casa"),
  ).toBeVisible();

  // A câmera começa centralizada numa célula livre do meio do mapa.
  await page.getByTestId("city-canvas").click();
  await expect(page.getByTestId("city-count")).toHaveText("1 construção");
  await expect(page.getByTestId("selected-level")).toHaveText("Nível 1 de 5");

  await page.getByRole("button", { name: "Subir nível" }).click();
  await expect(page.getByTestId("selected-level")).toHaveText("Nível 2 de 5");

  await page.reload();
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await expect(page.getByTestId("city-count")).toHaveText("1 construção");

  // Tocar de novo no mesmo lugar seleciona a casa salva, com o nível preservado.
  await page.getByTestId("city-canvas").click();
  await expect(page.getByTestId("selected-level")).toHaveText("Nível 2 de 5");
});

test("the city is still drawn after visiting the account page", async ({
  page,
}) => {
  await seedProfile(page, "builder");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await page.getByRole("button", { name: /^Casa/ }).click();
  await page.getByTestId("city-canvas").click();
  await expect(page.getByTestId("selected-level")).toBeVisible();
  await page.getByRole("button", { name: "Fechar" }).click();

  // Vai para a conta e volta pelo link (navegação do Next, sem recarregar a página).
  await page.getByTestId("account-link").click();
  await expect(page).toHaveURL(/\/conta$/, { timeout: 30_000 });
  await page.getByRole("link", { name: "Voltar para a cidade" }).click();
  await expect(page).toHaveURL(/\/cidade$/, { timeout: 30_000 });
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );

  // Se o jogo recebeu a cidade, tocar no mesmo lugar seleciona a casa de novo.
  await page.getByTestId("city-canvas").click();
  await expect(page.getByTestId("selected-level")).toHaveText("Nível 1 de 5");
});
