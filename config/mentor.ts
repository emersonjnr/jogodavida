import type { MessageKey } from "@/locales/pt-BR";

// Mentor com falas FIXAS (Fase 2). Na Fase 7, a IA entra com guardrails,
// mas estas falas continuam como base (e como plano B se a IA estiver fora).
// A mentora é a "Cora", uma coruja (personagem original deste jogo).

export const MENTOR_NAME_KEY: MessageKey = "mentor.name";

/** Falas da apresentação, na ordem (onboarding). */
export const INTRO_LINES: readonly MessageKey[] = [
  "mentor.intro.1",
  "mentor.intro.2",
  "mentor.intro.3",
  "mentor.intro.4",
];

/** Dicas soltas, mostradas quando o jogador toca na mentora na cidade. */
export const TIPS: readonly MessageKey[] = [
  "mentor.tip.reserve",
  "mentor.tip.diversify",
  "mentor.tip.longTerm",
  "mentor.tip.compound",
  "mentor.tip.risk",
  "mentor.tip.fees",
  "mentor.tip.noRush",
  "mentor.tip.notAdvice",
];

/** Próxima dica, sem repetir a anterior. `rand` facilita o teste. */
export function nextTip(
  previous: MessageKey | null,
  rand: () => number = Math.random,
): MessageKey {
  const options = TIPS.filter((tip) => tip !== previous);
  return options[Math.floor(rand() * options.length)] ?? TIPS[0]!;
}

export type CityQuest = "build_vault" | "build_career" | "done";

/**
 * Missão atual da cidade (tutorial): primeiro o Cofre (reserva de emergência),
 * depois uma construção da carreira principal.
 */
export function currentQuest(
  buildingTypes: readonly string[],
  careerBuildings: readonly string[],
): CityQuest {
  if (!buildingTypes.includes("vault")) return "build_vault";
  if (
    careerBuildings.length > 0 &&
    !buildingTypes.some((t) => careerBuildings.includes(t))
  ) {
    return "build_career";
  }
  return "done";
}
