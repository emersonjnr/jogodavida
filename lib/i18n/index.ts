import { ptBR, type MessageKey, type Messages } from "@/locales/pt-BR";

// i18n mínimo: um dicionário por idioma, buscado pela chave.
// O TypeScript só aceita chaves que existem, então erro de digitação quebra no build.
const dictionaries: Record<string, Messages> = {
  "pt-BR": ptBR,
};

export type MessageParams = Record<string, string | number>;

/** Traduz `key`, trocando `{nome}` pelos valores em `params`. */
export function t(
  key: MessageKey,
  params?: MessageParams,
  locale = "pt-BR",
): string {
  const text = dictionaries[locale]?.[key] ?? ptBR[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}
