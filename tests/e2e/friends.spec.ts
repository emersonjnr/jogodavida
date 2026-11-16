import { expect, test } from "@playwright/test";

import { seedProfile } from "./helpers";

// Fase 5 no modo offline (os testes e2e não usam o banco): sem nuvem não há
// amigos, então o botão some e a página explica o motivo. O fluxo com banco
// (amizade, visita sem R$, curtidas) é testado em tests/rls/social.rls.test.ts.

test("friends need the cloud: offline city hides the button and explains", async ({
  page,
}) => {
  await seedProfile(page, "farmer");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await expect(page.getByTestId("friends-link")).toHaveCount(0);

  await page.goto("/amigos?codigo=ABC123ABC123");
  await expect(page.getByRole("heading", { name: "Amigos" })).toBeVisible();
  await expect(page.getByText("modo offline")).toBeVisible();

  await page.goto("/visitar?id=00000000-0000-0000-0000-000000000000");
  await expect(page.getByTestId("visit-message")).toContainText("modo offline");
});

test("neighborhoods also need the cloud", async ({ page }) => {
  await seedProfile(page, "farmer");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await expect(page.getByTestId("hood-link")).toHaveCount(0);
  await page.goto("/vizinhanca?codigo=ABC123ABC123");
  await expect(page.getByRole("heading", { name: "Vizinhança" })).toBeVisible();
  await expect(page.getByText("modo offline")).toBeVisible();
});
