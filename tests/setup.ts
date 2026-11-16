// Adiciona verificações de DOM como `toBeInTheDocument()` ao `expect` do Vitest.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Desmonta os componentes após cada teste, para um teste não interferir no outro.
afterEach(() => {
  cleanup();
});
