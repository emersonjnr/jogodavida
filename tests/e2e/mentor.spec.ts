import { expect, test } from "@playwright/test";

import { seedProfile } from "./helpers";

// Fase 6: a Cora. No modo offline (testes), o chat avisa que precisa da
// nuvem, mas as lições e o quiz funcionam e explicam cada resposta.

test("mentor page: lessons with quiz work offline, chat explains it needs the cloud", async ({
  page,
}) => {
  await seedProfile(page, "farmer");
  await page.goto("/cidade");
  await expect(page.getByTestId("city-status")).toHaveAttribute(
    "data-state",
    "ready",
  );
  await page.getByTestId("mentor-link").click();
  await expect(
    page.getByRole("heading", { name: "Cora, a mentora" }),
  ).toBeVisible();

  // offline: começa nas lições
  await expect(page.getByTestId("lessons-list")).toBeVisible();
  await page.getByTestId("mentor-tab-chat").click();
  await expect(page.getByText("precisa da conta na nuvem")).toBeVisible();
  await page.getByTestId("mentor-tab-lessons").click();

  await page.getByTestId("lesson-card-liquidity").click();
  await expect(page.getByRole("heading", { name: "Liquidez" })).toBeVisible();
  const quiz = page.getByTestId("lesson-quiz");
  await expect(page.getByTestId("quiz-submit")).toBeDisabled();
  // responde certo as duas primeiras e erra a última
  await quiz
    .getByLabel("A rapidez de transformar o investimento em dinheiro")
    .check();
  await quiz
    .getByLabel("Você vende pelo preço do dia, que pode estar baixo")
    .check();
  await quiz.getByLabel("Algo que oscila muito").check();
  await page.getByTestId("quiz-submit").click();

  const result = page.getByTestId("quiz-result");
  await expect(result).toHaveAttribute("data-passed", "true");
  await expect(result).toContainText("Você acertou 2 de 3.");
  await expect(result).toContainText("não é guardado");
  // a explicação de cada pergunta aparece depois de responder
  await expect(quiz.getByText("Prazo curto pede segurança")).toBeVisible();

  await page.getByRole("link", { name: "Voltar às lições" }).first().click();
  await expect(page.getByTestId("lessons-list")).toBeVisible();
});
