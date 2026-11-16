// Cidade pública (o que os amigos veem). Função PURA, usada pelo servidor.
//
// Nunca entra valor em R$: o tamanho de cada construção ligada a um
// investimento vem do PERCENTUAL que ele representa na carteira
// (percentuais são públicos pelo PROMPT 7.1), e a densidade (que vem da
// quantidade de cotas) não é publicada.

export interface OwnBuilding {
  type: string;
  x: number;
  y: number;
  level: number;
  positionId: string | null;
}

export interface PublicBuilding {
  type: string;
  x: number;
  y: number;
  level: number;
  variety?: string;
}

/**
 * Variedades que são só aparência (tipo de lavoura, estilo do prédio).
 * Em casas e bosques a variedade é o próprio código do ativo (ex.: MXRF11):
 * isso diria aos amigos ONDE a pessoa investe, então não é publicado.
 */
const COSMETIC_VARIETIES = new Set([
  "corn",
  "soy",
  "coffee",
  "orange",
  "glass",
  "brick",
  "stone",
]);

/** Fatias da carteira para cada estágio de arte (1 a 5). */
export const SHARE_STAGES = [0, 0.07, 0.15, 0.25, 0.4] as const;

export function publicStage(share: number): number {
  let stage = 1;
  for (let i = 1; i < SHARE_STAGES.length; i++)
    if (share >= SHARE_STAGES[i]!) stage = i + 1;
  return stage;
}

export function publicCity(
  buildings: readonly OwnBuilding[],
  positions: ReadonlyMap<string, { value: number; variety: string }>,
): PublicBuilding[] {
  let total = 0;
  for (const p of positions.values()) total += Math.max(0, p.value);
  return buildings.map((b) => {
    const p = b.positionId ? positions.get(b.positionId) : undefined;
    if (!p) return { type: b.type, x: b.x, y: b.y, level: b.level };
    const share = total > 0 ? Math.max(0, p.value) / total : 0;
    const out: PublicBuilding = {
      type: b.type,
      x: b.x,
      y: b.y,
      level: publicStage(share),
    };
    if (COSMETIC_VARIETIES.has(p.variety)) out.variety = p.variety;
    return out;
  });
}
