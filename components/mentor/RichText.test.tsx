import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RichText } from "./RichText";

describe("RichText", () => {
  it("renders paragraphs and bold, never raw asterisks or HTML", () => {
    const { container } = render(
      <RichText
        text={"Oi!\n\n**Investimentos têm riscos.** <b>x</b> e **solto"}
      />,
    );
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(screen.getByText("Investimentos têm riscos.").tagName).toBe(
      "STRONG",
    );
    expect(container.textContent).not.toContain("**");
    expect(container.querySelector("b")).toBeNull();
  });
});
