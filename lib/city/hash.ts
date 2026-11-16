// Aleatoriedade "estável": o mesmo texto sempre gera o mesmo número.
// Serve para variar detalhes (cor do telhado, tipo de árvore, flores no chão)
// sem precisar salvar nada a mais no banco: a casa X sempre terá o mesmo telhado.

/** Hash FNV-1a de 32 bits (número inteiro de 0 a 4.294.967.295). */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/** Gerador pseudoaleatório determinístico (mulberry32): mesmo `seed`, mesma sequência. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
