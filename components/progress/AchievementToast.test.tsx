import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AchievementToast } from "./AchievementToast";

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
  }: {
    children: React.ReactNode;
    href: string;
  }) => <a href={href}>{children}</a>,
}));

const unlocked = [
  { id: "first_contribution" as const, unlockedOn: "2026-11-01" },
  { id: "first_harvest" as const, unlockedOn: null },
];

describe("AchievementToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("shows new achievements even in StrictMode, and only once", () => {
    const { unmount } = render(
      <StrictMode>
        <AchievementToast achievements={unlocked} />
      </StrictMode>,
    );
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.getByTestId("achievement-toast").textContent).toContain(
      "Primeiro aporte",
    );
    unmount();

    // na próxima visita, a mesma conquista não é comemorada de novo
    render(<AchievementToast achievements={unlocked} />);
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.queryByTestId("achievement-toast")).toBeNull();
  });
});
