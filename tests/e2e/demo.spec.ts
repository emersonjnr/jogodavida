import { expect, test } from "@playwright/test";

// Cidade de exemplo: funciona sem login e conta a história da Ana mês a mês.

test("home leads to the demo city, which plays the story", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("home-demo").click();
  const screen = page.locator(
    '[data-testid="demo-screen"][data-state="ready"]',
  );
  await expect(screen).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("demo-beat-title")).toHaveText(
    "Tudo começa pela reserva",
  );
  // A história anda sozinha
  await expect(page.getByTestId("demo-screen")).not.toHaveAttribute(
    "data-month",
    "1",
    { timeout: 15_000 },
  );
});

test("demo controls: step, crash month and the ending", async ({ page }) => {
  await page.goto("/demo?mes=14&auto=0");
  await expect(
    page.locator('[data-testid="demo-screen"][data-state="ready"]'),
  ).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("demo-storm")).toHaveCount(0);
  await page.getByTestId("demo-next").click();
  await expect(page.getByTestId("demo-month")).toHaveText("Mês 15 de 24");
  await expect(page.getByTestId("demo-storm")).toBeVisible();
  await expect(page.getByTestId("demo-beat-title")).toHaveText("Tempo fechado");

  await page.getByTestId("demo-legend").click();
  await expect(page.getByTestId("demo-legend-panel")).toContainText(
    "Fundos imobiliários",
  );

  await page.getByTestId("demo-slider").fill("24");
  await expect(page.getByTestId("demo-beat-title")).toHaveText(
    "Dois anos depois",
  );
  await expect(page.getByTestId("demo-next")).toBeDisabled();
  await expect(page.getByTestId("demo-cta")).toHaveAttribute(
    "href",
    "/comecar",
  );
});
