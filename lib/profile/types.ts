import type { WealthBand } from "@/config/growth";

import type { Avatar } from "./avatar";

export interface Profile {
  username: string | null;
  avatar: Avatar;
  mainCareer: string | null;
  /** Faixa de patrimônio declarada no onboarding (opcional). */
  wealthBand: WealthBand | null;
  privacyShowValues: boolean;
  termsAcceptedAt: string | null;
  onboardingCompletedAt: string | null;
  level: number;
  xp: number;
}

/** Campos que o próprio jogador pode alterar (nível e XP ficam de fora). */
export type ProfilePatch = Partial<
  Pick<
    Profile,
    | "username"
    | "avatar"
    | "mainCareer"
    | "wealthBand"
    | "privacyShowValues"
    | "termsAcceptedAt"
    | "onboardingCompletedAt"
  >
>;
