import { expect, test } from "@playwright/test";

test("home page shows the game name and the investment disclaimer", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByText("não constitui recomendação de investimento", {
      exact: false,
    }),
  ).toBeVisible();
});
