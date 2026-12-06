"use client";

import { useState } from "react";

import { CITY_THEMES, type CityTheme, THEME_EMOJI } from "@/game/art/themes";
import { saveCityTheme } from "@/lib/city/theme-preference";
import { t } from "@/lib/i18n";

// Botão "Cenário": escolhe o que fica em volta da cidade (só aparência).

export function ThemePicker({ theme }: { theme: CityTheme }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="pointer-events-auto relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="rounded-full border-2 border-white bg-violet-600 px-3 py-2 text-xs font-extrabold text-white shadow-lg"
        data-testid="theme-picker"
      >
        {THEME_EMOJI[theme]} {t("theme.button")}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute top-full left-0 z-10 mt-2 grid w-64 grid-cols-2 gap-2 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-black/5"
        >
          {CITY_THEMES.map((id) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={id === theme}
              onClick={() => {
                saveCityTheme(id);
                setOpen(false);
              }}
              className={`flex flex-col items-center gap-1 rounded-xl px-2 py-3 text-sm font-bold ${
                id === theme
                  ? "bg-violet-100 text-violet-900 ring-2 ring-violet-500"
                  : "bg-gray-50 text-gray-800 hover:bg-gray-100"
              }`}
              data-testid={`theme-${id}`}
            >
              <span aria-hidden className="text-2xl">
                {THEME_EMOJI[id]}
              </span>
              {t(`theme.${id}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
