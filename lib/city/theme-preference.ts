"use client";

import { useSyncExternalStore } from "react";

import { type CityTheme, DEFAULT_THEME, isCityTheme } from "@/game/art/themes";

// Cenário escolhido pelo jogador (ilha, cidade, fazenda, deserto).
// Fica salvo neste aparelho: é só aparência, não muda nada do jogo.

const KEY = "patrimonio-city:cenario";
const listeners = new Set<() => void>();

function read(): CityTheme {
  try {
    const value = window.localStorage.getItem(KEY);
    return isCityTheme(value) ? value : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveCityTheme(theme: CityTheme): void {
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    // modo privado sem localStorage: vale só até fechar a aba
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useCityTheme(): CityTheme {
  return useSyncExternalStore(subscribe, read, () => DEFAULT_THEME);
}
