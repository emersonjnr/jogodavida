import type { WealthBand } from "@/config/growth";

import type { Avatar } from "./avatar";

export interface Profile {
  username: string | null;
  avatar: Avatar;
  mainCareer: string | null;
  /** Carreiras abertas além da principal (liberadas pelo nível da cidade). */
  secondaryCareers: string[];
  /** Faixa de patrimônio declarada no onboarding (opcional). */
  wealthBand: WealthBand | null;
  privacyShowValues: boolean;
  termsAcceptedAt: string | null;
  onboardingCompletedAt: string | null;
  level: number;
  xp: number;
  /** Quando a conta foi criada (ISO); null no modo offline antigo. */
  createdAt: string | null;
}

/** Campos que o próprio jogador pode alterar (nível e XP ficam de fora). */
export type ProfilePatch = Partial<
  Pick<
    Profile,
    | "username"
    | "avatar"
    | "mainCareer"
    | "secondaryCareers"
    | "wealthBand"
    | "privacyShowValues"
    | "termsAcceptedAt"
    | "onboardingCompletedAt"
  >
>;
