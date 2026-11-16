// Avatar do jogador: só escolhas de uma lista fechada (nada de texto livre ou imagem enviada).
// Assim o banco guarda um objeto pequeno e seguro, e o desenho é feito em SVG.

export const AVATAR_OPTIONS = {
  skin: ["#f5d0b5", "#e8b48f", "#c68863", "#8d5a3b", "#5c3a24"],
  shirt: ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"],
  hair: ["#2b1d14", "#6b4226", "#d6a756", "#9ca3af", "#b45309"],
  hat: ["none", "cap", "straw", "helmet", "beanie"],
} as const;

export type AvatarHat = (typeof AVATAR_OPTIONS.hat)[number];

export interface Avatar {
  skin: string;
  shirt: string;
  hair: string;
  hat: AvatarHat;
}

export const DEFAULT_AVATAR: Avatar = {
  skin: AVATAR_OPTIONS.skin[1],
  shirt: AVATAR_OPTIONS.shirt[0],
  hair: AVATAR_OPTIONS.hair[0],
  hat: "none",
};

function pickFrom<T extends string>(
  list: readonly T[],
  value: unknown,
  fallback: T,
): T {
  return list.includes(value as T) ? (value as T) : fallback;
}

/** Converte qualquer valor (vindo do banco ou do navegador) num avatar válido. */
export function sanitizeAvatar(value: unknown): Avatar {
  const v =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  return {
    skin: pickFrom(AVATAR_OPTIONS.skin, v.skin, DEFAULT_AVATAR.skin),
    shirt: pickFrom(AVATAR_OPTIONS.shirt, v.shirt, DEFAULT_AVATAR.shirt),
    hair: pickFrom(AVATAR_OPTIONS.hair, v.hair, DEFAULT_AVATAR.hair),
    hat: pickFrom(AVATAR_OPTIONS.hat, v.hat, DEFAULT_AVATAR.hat),
  };
}
