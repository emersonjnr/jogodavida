import { ptBR, type MessageKey, type Messages } from "@/locales/pt-BR";

// i18n mínimo: um dicionário por idioma, buscado pela chave.
// O TypeScript só aceita chaves que existem, então erro de digitação quebra no build.
const dictionaries: Record<string, Messages> = {
  "pt-BR": ptBR,
};

export function t(key: MessageKey, locale = "pt-BR"): string {
  return dictionaries[locale]?.[key] ?? ptBR[key];
}
