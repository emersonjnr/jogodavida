import { readZip } from "./zip";

// Lê planilhas (.xlsx ou .csv) como uma lista de abas com linhas de texto.
// Tudo acontece no navegador: o arquivo do extrato nunca é enviado a servidor.

export interface Sheet {
  name: string;
  rows: string[][];
  /** true = números no formato brasileiro ("1.234,56"), como no CSV. */
  brazilianNumbers?: boolean;
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
};

function decodeXml(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, code: string) => {
    if (code.startsWith("#x") || code.startsWith("#X"))
      return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code.startsWith("#"))
      return String.fromCodePoint(parseInt(code.slice(1), 10));
    return ENTITIES[code] ?? match;
  });
}

/** Texto de um <si> ou <is>: junta todos os <t> (textos com formatação vêm quebrados em pedaços). */
function textOf(xml: string): string {
  return [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)]
    .map((m) => decodeXml(m[1] ?? ""))
    .join("");
}

/** "BC12" → índice da coluna (0 = A). */
export function columnIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? "A";
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function parseSheetXml(xml: string, shared: string[]): string[][] {
  const rows: string[][] = [];
  for (const rowMatch of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const row: string[] = [];
    for (const cell of (rowMatch[1] ?? "").matchAll(
      /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,
    )) {
      const attrs = cell[1] ?? "";
      const body = cell[2] ?? "";
      const ref = /\br="([A-Z]+\d+)"/.exec(attrs)?.[1];
      const type = /\bt="(\w+)"/.exec(attrs)?.[1];
      const value = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1];
      let text = "";
      if (type === "s" && value !== undefined)
        text = shared[Number(value)] ?? "";
      else if (type === "inlineStr") text = textOf(body);
      else if (value !== undefined) text = decodeXml(value);
      const col = ref ? columnIndex(ref) : row.length;
      while (row.length < col) row.push("");
      row[col] = text.trim();
    }
    rows.push(row);
  }
  return rows;
}

export async function readXlsx(buffer: ArrayBuffer): Promise<Sheet[]> {
  const files = await readZip(buffer, (name) =>
    /^xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml)$/.test(
      name,
    ),
  );
  const decoder = new TextDecoder();
  const read = (name: string) => {
    const data = files.get(name);
    return data ? decoder.decode(data) : "";
  };

  const shared = [
    ...read("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g),
  ].map((m) => textOf(m[1] ?? ""));
  const rels = new Map(
    [
      ...read("xl/_rels/workbook.xml.rels").matchAll(/<Relationship\b[^>]*>/g),
    ].map((m) => [
      /\bId="([^"]+)"/.exec(m[0])?.[1] ?? "",
      (/\bTarget="([^"]+)"/.exec(m[0])?.[1] ?? "").replace(/^\/?(xl\/)?/, ""),
    ]),
  );
  const sheets: Sheet[] = [];
  for (const m of read("xl/workbook.xml").matchAll(/<sheet\b[^>]*>/g)) {
    const name = decodeXml(/\bname="([^"]*)"/.exec(m[0])?.[1] ?? "");
    const rid = /\br:id="([^"]+)"/.exec(m[0])?.[1] ?? "";
    const target = rels.get(rid);
    if (!target) continue;
    sheets.push({ name, rows: parseSheetXml(read(`xl/${target}`), shared) });
  }
  return sheets;
}

/** CSV com ";" (padrão no Brasil) ou ",", aspas e quebras de linha dentro de aspas. */
export function readCsv(text: string): Sheet[] {
  const clean = text.replace(/^﻿/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiter =
    (firstLine.match(/;/g)?.length ?? 0) >= (firstLine.match(/,/g)?.length ?? 0)
      ? ";"
      : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]!;
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i++;
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field.trim());
    rows.push(row);
  }
  return [
    {
      name: "CSV",
      rows: rows.filter((r) => r.some((c) => c !== "")),
      brazilianNumbers: true,
    },
  ];
}

export async function readSpreadsheet(file: File): Promise<Sheet[]> {
  if (/\.csv$/i.test(file.name) || file.type === "text/csv")
    return readCsv(await file.text());
  return readXlsx(await file.arrayBuffer());
}
