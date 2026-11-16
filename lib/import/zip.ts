// Leitor mínimo de arquivos ZIP (um .xlsx é um ZIP com XMLs dentro).
// Usa o DecompressionStream do próprio navegador: sem bibliotecas externas.
// Suporta os dois métodos usados na prática: 0 (sem compressão) e 8 (deflate).

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;
/** Limite de segurança: arquivos de extrato são pequenos. */
const MAX_TOTAL_BYTES = 30 * 1024 * 1024;

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Lê o ZIP e devolve o conteúdo de cada arquivo interno pedido (por nome). */
export async function readZip(
  buffer: ArrayBuffer,
  wanted: (name: string) => boolean = () => true,
): Promise<Map<string, Uint8Array>> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  // O "fim do diretório central" fica nos últimos bytes do arquivo.
  let eocd = -1;
  for (
    let i = bytes.length - 22;
    i >= Math.max(0, bytes.length - 22 - 65_535);
    i--
  ) {
    if (view.getUint32(i, true) === EOCD_SIGNATURE) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip file");

  const count = view.getUint16(eocd + 10, true);
  let offset = view.getUint32(eocd + 16, true);
  const files = new Map<string, Uint8Array>();
  const decoder = new TextDecoder();
  let total = 0;

  for (let n = 0; n < count; n++) {
    if (view.getUint32(offset, true) !== CENTRAL_SIGNATURE)
      throw new Error("corrupted zip");
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const size = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );
    offset += 46 + nameLength + extraLength + commentLength;

    if (!wanted(name)) continue;
    total += size;
    if (total > MAX_TOTAL_BYTES) throw new Error("file too large");
    if (view.getUint32(localOffset, true) !== LOCAL_SIGNATURE)
      throw new Error("corrupted zip");
    const start =
      localOffset +
      30 +
      view.getUint16(localOffset + 26, true) +
      view.getUint16(localOffset + 28, true);
    const raw = bytes.subarray(start, start + compressedSize);
    if (method === 0) files.set(name, raw.slice());
    else if (method === 8) files.set(name, await inflateRaw(raw));
    else throw new Error(`unsupported zip method ${method}`);
  }
  return files;
}
