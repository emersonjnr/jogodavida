// Cenários em volta da cidade do jogador. O terreno onde se constrói é o mesmo
// em todos; muda o que está em volta (mar, metrópole, fazenda, deserto).

export const CITY_THEMES = ["ilha", "cidade", "fazenda", "deserto"] as const;
export type CityTheme = (typeof CITY_THEMES)[number];

export const DEFAULT_THEME: CityTheme = "ilha";

export const isCityTheme = (value: unknown): value is CityTheme =>
  typeof value === "string" &&
  (CITY_THEMES as readonly string[]).includes(value);

/** Emoji de cada cenário (o nome vem das traduções: `theme.<id>`). */
export const THEME_EMOJI: Record<CityTheme, string> = {
  ilha: "🏝️",
  cidade: "🏙️",
  fazenda: "🌾",
  deserto: "🏜️",
};

/** Cor de fundo da câmera: o "chão" que continua até o horizonte. */
export const THEME_BACKGROUND: Record<CityTheme, number> = {
  ilha: 0x4fb0dc,
  cidade: 0x5d6675,
  fazenda: 0x8fc25a,
  deserto: 0xe6c487,
};
