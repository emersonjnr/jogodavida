import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Disclaimer } from "./Disclaimer";

describe("Disclaimer", () => {
  it("shows the full mandatory risk warning", () => {
    render(<Disclaimer />);
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent(
      "Este jogo é educativo e não constitui recomendação de investimento.",
    );
    expect(note).toHaveTextContent("Investimentos envolvem risco de perda.");
  });
});
