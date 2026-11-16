// Moderação do chat da vizinhança (PROMPT 7.1). Função PURA.
//
// Duas regras:
// 1. Palavrões e ofensas comuns são bloqueados.
// 2. Promover um ativo específico ("compre PETR4", "vende MXRF11 já") é
//    proibido: o jogo é educativo e não pode virar canal de dica de compra.
//    Falar de um ativo sem mandar comprar/vender é permitido
//    ("meu MXRF11 pagou rendimento hoje").
//
// A MESMA regra existe no banco (trigger moderate_neighborhood_message na
// migration de vizinhanças), que é quem garante de verdade. Esta versão serve
// para avisar o jogador antes de enviar. Os testes usam os mesmos exemplos
// nos dois lados.

export type ModerationResult =
  | { ok: true }
  | { ok: false; reason: "empty" | "too_long" | "offensive" | "promotion" };

export const MAX_MESSAGE_LENGTH = 300;

/** Raízes de palavrões/ofensas (sem acento, minúsculas). */
export const BLOCKED_ROOTS = [
  "porra",
  "caralh",
  "merda",
  "foder",
  "fodas",
  "fodid",
  "puta",
  "putinh",
  "viad",
  "arromb",
  "otari",
  "idiota",
  "imbecil",
  "babaca",
  "vagabund",
  "desgracad",
  "cuzao",
  "buceta",
  "piroca",
] as const;

/** Código de ativo da B3: 4 letras + 1 ou 2 números (PETR4, MXRF11, BOVA11...). */
const TICKER = /\b[a-z]{4}\d{1,2}\b/;
/** Verbos de ordem de compra/venda/aplicação (formas comuns). */
const ORDER_VERB =
  /\b(compr\w*|vend\w*|invist\w*|investe\w*|aplic\w*|bot[ae]\w*|coloc\w*|enche\w*|zer[ae]\w*)\b/;

/** Minúsculas e sem acento (é → e), para comparar de forma justa. */
export function normalize(text: string): string {
  // \p{M} = marcas de acento separadas pelo NFD (é vira e + ´)
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function moderate(text: string): ModerationResult {
  const body = text.trim();
  if (body.length === 0) return { ok: false, reason: "empty" };
  if (body.length > MAX_MESSAGE_LENGTH)
    return { ok: false, reason: "too_long" };
  const plain = normalize(body);
  const words = plain.split(/[^a-z0-9]+/);
  if (words.some((w) => BLOCKED_ROOTS.some((root) => w.startsWith(root))))
    return { ok: false, reason: "offensive" };
  if (TICKER.test(plain) && ORDER_VERB.test(plain))
    return { ok: false, reason: "promotion" };
  return { ok: true };
}

/** Exemplos usados nos testes do app E do banco (as duas regras devem concordar). */
export const MODERATION_EXAMPLES: readonly [
  string,
  ModerationResult["ok"] | string,
][] = [
  ["Bom dia, vizinhança!", true],
  ["Meu MXRF11 pagou rendimento hoje 🎉", true],
  ["Bati 6 meses seguidos aportando!", true],
  ["O rendimento do MXRF11 saiu e entrou na conta", true],
  ["Compre PETR4 agora!!!", "promotion"],
  ["galera, vende mxrf11 urgente", "promotion"],
  ["Todo mundo aplicando em BOVA11, bora", "promotion"],
  ["Que porra é essa", "offensive"],
  ["Você é um IDIOTA", "offensive"],
  ["   ", "empty"],
];
