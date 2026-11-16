import type { Avatar } from "./avatar";

export interface Profile {
  username: string | null;
  avatar: Avatar;
  mainCareer: string | null;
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
    | "privacyShowValues"
    | "termsAcceptedAt"
    | "onboardingCompletedAt"
  >
>;
