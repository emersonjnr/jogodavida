// Código compartilhado entre o app (Next) e as Edge Functions (Deno).
// Sem dependências: importe outros arquivos daqui com a extensão .ts.

/** Hash FNV-1a de 32 bits (número inteiro de 0 a 4.294.967.295). */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
