import type { MessageKey } from "@/locales/pt-BR";

// Regras do nome no jogo (as mesmas do banco: ^[A-Za-z0-9_]{3,20}$).

export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,20}$/;

/** Retorna a chave da mensagem de erro, ou null se o nome é válido. */
export function usernameError(name: string): MessageKey | null {
  const trimmed = name.trim();
  if (trimmed.length < 3) return "username.error.short";
  if (trimmed.length > 20) return "username.error.long";
  if (!USERNAME_PATTERN.test(trimmed)) return "username.error.chars";
  return null;
}
