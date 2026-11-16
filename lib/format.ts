// Formatação de valores no padrão brasileiro.

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const pct = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});

/** 1234.5 → "R$ 1.234,50" */
export function formatBRL(value: number): string {
  return brl.format(value);
}

const pctNoSign = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** -0.0479 → "4,79%" (sem sinal; para frases como "caiu 4,79%"). */
export function formatPctAbs(fraction: number): string {
  return `${pctNoSign.format(Math.abs(fraction) * 100)}%`;
}

/** 0.0123 → "+1,23%" (recebe a fração, não o percentual). */
export function formatPct(fraction: number): string {
  return `${pct.format(fraction * 100)}%`;
}
