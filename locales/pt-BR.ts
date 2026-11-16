// Todo texto que o usuário vê fica aqui (nunca escrito direto nos componentes).
// Para um novo idioma no futuro, crie por exemplo `en.ts` com as mesmas chaves.
export const ptBR = {
  "disclaimer.text":
    "Este jogo é educativo e não constitui recomendação de investimento. Rentabilidade passada não garante rentabilidade futura. Investimentos envolvem risco de perda.",
  "home.tagline":
    "Sua cidade cresce junto com os investimentos que você faz de verdade, na sua própria corretora.",
  "home.comingSoon": "Em construção — fase 0 (fundação).",
} as const;

export type MessageKey = keyof typeof ptBR;
export type Messages = Record<MessageKey, string>;
