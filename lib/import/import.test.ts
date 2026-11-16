// @vitest-environment node
import { deflateRawSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { columnIndex, readCsv, readXlsx } from "./sheets";
import { parseNumber, parseStatement } from "./statement";

// ---------- monta um .xlsx de verdade (ZIP) para os testes ----------

function crc32(data: Uint8Array): number {
  let crc = ~0;
  for (const byte of data) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function zip(files: Record<string, string>, compress = true): ArrayBuffer {
  const enc = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = enc.encode(name);
    const raw = enc.encode(content);
    const data = compress ? new Uint8Array(deflateRawSync(raw)) : raw;
    const crc = crc32(raw);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, compress ? 8 : 0, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, nameBytes.length, true);
    locals.push(new Uint8Array(local.buffer), nameBytes, data);
    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true);
    central.setUint16(10, compress ? 8 : 0, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, data.length, true);
    central.setUint32(24, raw.length, true);
    central.setUint16(28, nameBytes.length, true);
    central.setUint32(42, offset, true);
    centrals.push(new Uint8Array(central.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = centrals.reduce((n, b) => n + b.length, 0);
  const eocd = new DataView(new ArrayBuffer(22));
  eocd.setUint32(0, 0x06054b50, true);
  eocd.setUint16(8, Object.keys(files).length, true);
  eocd.setUint16(10, Object.keys(files).length, true);
  eocd.setUint32(12, centralSize, true);
  eocd.setUint32(16, offset, true);
  const parts = [...locals, ...centrals, new Uint8Array(eocd.buffer)];
  const out = new Uint8Array(parts.reduce((n, b) => n + b.length, 0));
  let pos = 0;
  for (const p of parts) {
    out.set(p, pos);
    pos += p.length;
  }
  return out.buffer;
}

/** Planilha com textos compartilhados (como o Excel) e números "crus". */
function xlsx(
  sheets: Record<string, (string | number)[][]>,
  compress = true,
): ArrayBuffer {
  const shared: string[] = [];
  const files: Record<string, string> = {};
  const names = Object.keys(sheets);
  names.forEach((name, i) => {
    const rows = sheets[name]!.map(
      (row, r) =>
        `<row r="${r + 1}">${row
          .map((v, c) => {
            const ref = `${String.fromCharCode(65 + c)}${r + 1}`;
            if (typeof v === "number") return `<c r="${ref}"><v>${v}</v></c>`;
            shared.push(v);
            return `<c r="${ref}" t="s"><v>${shared.length - 1}</v></c>`;
          })
          .join("")}</row>`,
    );
    files[`xl/worksheets/sheet${i + 1}.xml`] =
      `<worksheet><sheetData>${rows.join("")}</sheetData></worksheet>`;
  });
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  files["xl/sharedStrings.xml"] =
    `<sst>${shared.map((s) => `<si><t>${esc(s)}</t></si>`).join("")}</sst>`;
  files["xl/workbook.xml"] =
    `<workbook xmlns:r="r"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`;
  files["xl/_rels/workbook.xml.rels"] =
    `<Relationships>${names.map((_, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}</Relationships>`;
  return zip(files, compress);
}

// ---------- testes ----------

describe("readXlsx", () => {
  it("reads sheets, shared strings and raw numbers (compressed and stored)", async () => {
    for (const compress of [true, false]) {
      const sheets = await readXlsx(
        xlsx(
          {
            Ações: [
              ["Produto", "Quantidade"],
              ["PETR4 - PETROBRAS & CIA", 10.5],
            ],
          },
          compress,
        ),
      );
      expect(sheets).toEqual([
        {
          name: "Ações",
          rows: [
            ["Produto", "Quantidade"],
            ["PETR4 - PETROBRAS & CIA", "10.5"],
          ],
        },
      ]);
    }
  });

  it("rejects files that are not spreadsheets", async () => {
    await expect(
      readXlsx(new TextEncoder().encode("oi").buffer as ArrayBuffer),
    ).rejects.toThrow();
  });

  it("converts column letters", () => {
    expect([columnIndex("A1"), columnIndex("Z9"), columnIndex("AA3")]).toEqual([
      0, 25, 26,
    ]);
  });
});

describe("readCsv", () => {
  it("detects the separator, quotes and Brazilian numbers", () => {
    const [sheet] = readCsv(
      '﻿Ativo;Quantidade;Preço Médio\n"ITUB4";"1.200";"R$ 32,50"\r\nMXRF11;100;9,80\n',
    );
    expect(sheet!.rows).toEqual([
      ["Ativo", "Quantidade", "Preço Médio"],
      ["ITUB4", "1.200", "R$ 32,50"],
      ["MXRF11", "100", "9,80"],
    ]);
    expect(sheet!.brazilianNumbers).toBe(true);
  });
});

describe("parseNumber", () => {
  it("understands Brazilian and raw formats", () => {
    expect(parseNumber("R$ 1.234,56", true)).toBe(1234.56);
    expect(parseNumber("1.200", true)).toBe(1200);
    expect(parseNumber("1234.56", false)).toBe(1234.56);
    expect(parseNumber("-", true)).toBeNull();
    expect(parseNumber("", true)).toBeNull();
  });
});

describe("parseStatement", () => {
  it("reads a B3-like position statement with several tabs", async () => {
    const sheets = await readXlsx(
      xlsx({
        Acoes: [
          [
            "Produto",
            "Instituição",
            "Código de Negociação",
            "Quantidade",
            "Preço de Fechamento",
            "Valor Atualizado",
          ],
          ["PETR4 - PETROLEO BRASILEIRO", "CORRETORA A", "PETR4", 10, 40, 400],
          ["PETR4 - PETROLEO BRASILEIRO", "CORRETORA B", "PETR4", 5, 40, 200],
          ["Total", "", "", "", "", 600],
        ],
        "Fundo de Investimento": [
          ["Produto", "Código de Negociação", "Quantidade", "Valor Atualizado"],
          ["MXRF11 - MAXI RENDA", "MXRF11", 100, 980],
        ],
        "Tesouro Direto": [
          ["Produto", "Instituição", "Quantidade", "Valor Atualizado"],
          ["Tesouro Selic 2029", "CORRETORA A", 0.12, 1800.5],
        ],
      }),
    );
    expect(parseStatement(sheets)).toEqual({
      market: [
        { ticker: "MXRF11", quantity: 100, price: 9.8 },
        { ticker: "PETR4", quantity: 15, price: 40 },
      ],
      fixed: [{ label: "Tesouro Selic 2029", value: 1800.5 }],
      ignoredRows: 0,
    });
  });

  it("reads a broker CSV with average price", () => {
    const result = parseStatement(
      readCsv(
        "Ativo;Qtd;Preço Médio\nITUB4;1.200;32,50\nCDB Banco X;;\nlixo;abc;1\n",
      ),
    );
    expect(result.market).toEqual([
      { ticker: "ITUB4", quantity: 1200, price: 32.5 },
    ]);
    expect(result.ignoredRows).toBe(2);
  });

  it("returns nothing for unrelated spreadsheets", () => {
    expect(
      parseStatement([
        {
          name: "Plan1",
          rows: [
            ["Nome", "Idade"],
            ["Ana", "30"],
          ],
        },
      ]),
    ).toEqual({
      market: [],
      fixed: [],
      ignoredRows: 0,
    });
  });
});
