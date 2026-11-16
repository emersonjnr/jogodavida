import { expect, test } from "@playwright/test";

// Fluxo completo da Fase 2 no modo offline: termos → avatar e nome →
// carreira → mentora → cidade com a missão do Cofre e a paleta da carreira.

test("onboarding leads to a city unlocked for the chosen career", async ({
  page,
}) => {
  // Sem perfil, a cidade manda para o onboarding.
  await page.goto("/cidade");
  await expect(page).toHaveURL(/\/comecar$/);

  // 1. Termos
  const next = page.getByRole("button", { name: "Continuar" });
  await expect(next).toBeDisabled();
  await page.getByLabel("Li e aceito").check();
  await next.click();

  // 2. Avatar e nome
  await page.getByRole("button", { name: "Palha" }).click();
  await page.getByLabel("Seu nome no jogo").fill("ab");
  await expect(page.getByText("Use pelo menos 3 caracteres.")).toBeVisible();
  await page.getByLabel("Seu nome no jogo").fill("Fazendeira_1");
  await page.getByRole("button", { name: "Continuar" }).click();

  // 3. Carreira (carreiras "em breve" ficam desabilitadas)
  await expect(
    page.getByRole("button", { name: /Empreendedor Tech/ }),
  ).toBeDisabled();
  await page.getByRole("button", { name: /Fazendeiro/ }).click();
  await page.getByRole("button", { name: "Continuar" }).click();

  // 4. Mentora: 4 falas, depois entra na cidade
  await expect(page.getByTestId("mentor")).toContainText("Olá, Fazendeira_1!");
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Próximo" }).click();
  await expect(page.getByTestId("mentor")).toContainText("Fazendeiro");
  await page.getByRole("button", { name: "Ir para minha cidade" }).click();

  // Cidade: missão do Cofre e paleta só com Poupador + Fazendeiro + enfeites.
  await expect(page).toHaveURL(/\/cidade$/);
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await expect(page.getByTestId("mentor")).toContainText("construa seu Cofre");
  await expect(page.getByRole("button", { name: /Fazenda/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Casa/ })).toHaveCount(0);

  // Construir o Cofre avança a missão para a carreira.
  await page.getByRole("button", { name: /Cofre/ }).click();
  await page.getByTestId("city-canvas").click();
  await page.getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByTestId("mentor")).toContainText(
    "Fazenda, da sua carreira de Fazendeiro",
  );
});

test("stays readable when the device is in dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/comecar");
  const item = page.getByText("Patrimônio City é um jogo educativo.");
  await expect(item).toBeVisible();
  // Texto escuro sobre cartão claro (antes ficava branco sobre branco).
  const color = await item.evaluate((el) => getComputedStyle(el).color);
  const background = await item.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  expect(color).toBe("rgb(31, 41, 55)");
  expect(background).toBe("rgb(255, 255, 255)");
});
