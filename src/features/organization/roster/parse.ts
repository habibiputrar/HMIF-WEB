import { readFileSync } from "node:fs";
import { XMLParser } from "fast-xml-parser";
import { strFromU8, unzipSync } from "fflate";
import { NON_ROSTER_SHEETS } from "./mapping";

/**
 * Pembaca .xlsx minimal. Ditulis sendiri karena file sumber memakai XML ber-prefix
 * namespace (x:workbook, gaya OpenXML SDK) yang tidak didukung beberapa library.
 * Semua nilai dibaca sebagai teks; NIM tidak pernah dikonversi ke angka.
 */

/** Satu baris penugasan mentah dari spreadsheet. Berisi NIM: jangan di-log. */
export interface RawRosterRow {
  sheet: string;
  rowNumber: number;
  fullName: string;
  nim: string;
  /** true bila sel NIM bertipe angka (berisiko kehilangan nol di depan). */
  nimWasNumeric: boolean;
  cabinet: string;
  period: string;
  unit: string;
  position: string;
  verification: string;
  sourceUrl: string;
  pddiktiName: string;
  notes: string;
}

export interface ParseResult {
  rows: RawRosterRow[];
  /** Masalah struktur file (header hilang, sheet tak dikenal). Tanpa isi sel. */
  problems: string[];
}

interface Cell {
  text: string;
  numeric: boolean;
}

const REQUIRED_HEADERS = ["Nama Lengkap", "NIM", "Kabinet", "Periode", "Divisi", "Jabatan", "Status Verifikasi"];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  removeNSPrefix: true,
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  isArray: (name) => ["sheet", "Relationship", "si", "r", "row", "c"].includes(name),
});

type XmlNode = Record<string, unknown>;

function textOf(node: unknown): string {
  if (node === undefined || node === null) return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object") {
    const obj = node as XmlNode;
    if ("#text" in obj) return textOf(obj["#text"]);
    if ("t" in obj || "r" in obj) {
      // Shared string: <t> atau rich text <r><t/></r>
      return textOf(obj.t) + textOf(obj.r);
    }
  }
  return "";
}

function columnIndex(ref: string): number {
  const letters = ref.replace(/[0-9]/g, "");
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}

function normalizeTarget(target: string): string {
  const clean = target.replace(/^\//, "");
  return clean.startsWith("xl/") ? clean : `xl/${clean}`;
}

function readXml(files: Record<string, Uint8Array>, path: string): XmlNode {
  const data = files[path];
  if (!data) throw new Error(`Bagian file hilang: ${path}`);
  return parser.parse(strFromU8(data)) as XmlNode;
}

export function readWorkbookSheets(buffer: Uint8Array): Map<string, Map<number, Map<number, Cell>>> {
  const files = unzipSync(buffer);

  const workbook = readXml(files, "xl/workbook.xml").workbook as XmlNode;
  const sheets = ((workbook.sheets as XmlNode)?.sheet ?? []) as XmlNode[];

  const rels = readXml(files, "xl/_rels/workbook.xml.rels").Relationships as XmlNode;
  const targets = new Map<string, string>();
  for (const rel of (rels.Relationship ?? []) as XmlNode[]) {
    targets.set(String(rel["@_Id"]), normalizeTarget(String(rel["@_Target"])));
  }

  const shared: string[] = [];
  if (files["xl/sharedStrings.xml"]) {
    const sst = readXml(files, "xl/sharedStrings.xml").sst as XmlNode;
    for (const si of (sst.si ?? []) as XmlNode[]) shared.push(textOf(si));
  }

  const result = new Map<string, Map<number, Map<number, Cell>>>();
  for (const sheet of sheets) {
    const name = String(sheet["@_name"]);
    const target = targets.get(String(sheet["@_id"]));
    if (!target) continue;

    const ws = readXml(files, target).worksheet as XmlNode;
    const rows = new Map<number, Map<number, Cell>>();
    for (const row of ((ws.sheetData as XmlNode)?.row ?? []) as XmlNode[]) {
      const rowNumber = Number(row["@_r"]);
      const cells = new Map<number, Cell>();
      for (const c of (row.c ?? []) as XmlNode[]) {
        const type = c["@_t"] as string | undefined;
        const raw = textOf(c.v);
        let text: string;
        if (type === "s") text = shared[Number(raw)] ?? "";
        else if (type === "inlineStr") text = textOf((c.is as XmlNode) ?? "");
        else text = raw;
        cells.set(columnIndex(String(c["@_r"])), {
          text: text.trim(),
          numeric: (type === undefined || type === "n") && raw !== "",
        });
      }
      rows.set(rowNumber, cells);
    }
    result.set(name, rows);
  }
  return result;
}

export function parseRosterBuffer(buffer: Uint8Array): ParseResult {
  const workbook = readWorkbookSheets(buffer);
  const rows: RawRosterRow[] = [];
  const problems: string[] = [];

  for (const [sheetName, sheetRows] of workbook) {
    if (NON_ROSTER_SHEETS.includes(sheetName)) continue;

    // Header bisa tidak di baris pertama (ada judul dan catatan di atasnya).
    let headerRow = 0;
    const columns = new Map<string, number>();
    for (const [rowNumber, cells] of [...sheetRows].sort((a, b) => a[0] - b[0])) {
      const texts = new Map([...cells].map(([col, cell]) => [cell.text, col]));
      if (texts.has("NIM") && texts.has("Nama Lengkap")) {
        headerRow = rowNumber;
        for (const [text, col] of texts) columns.set(text, col);
        break;
      }
    }

    if (!headerRow) {
      problems.push(`Sheet "${sheetName}": header tidak ditemukan`);
      continue;
    }
    const missing = REQUIRED_HEADERS.filter((h) => !columns.has(h));
    if (missing.length > 0) {
      problems.push(`Sheet "${sheetName}": kolom wajib hilang: ${missing.join(", ")}`);
      continue;
    }

    for (const [rowNumber, cells] of [...sheetRows].sort((a, b) => a[0] - b[0])) {
      if (rowNumber <= headerRow) continue;
      const get = (header: string) => {
        const col = columns.get(header);
        return col === undefined ? undefined : cells.get(col);
      };
      const name = get("Nama Lengkap")?.text ?? "";
      const nimCell = get("NIM");
      const nim = nimCell?.text ?? "";
      if (!name && !nim) continue;

      rows.push({
        sheet: sheetName,
        rowNumber,
        fullName: name.replace(/\s+/g, " "),
        nim,
        nimWasNumeric: nimCell?.numeric ?? false,
        cabinet: get("Kabinet")?.text ?? "",
        period: get("Periode")?.text ?? "",
        unit: get("Divisi")?.text ?? "",
        position: get("Jabatan")?.text ?? "",
        verification: get("Status Verifikasi")?.text ?? "",
        sourceUrl: get("Sumber")?.text ?? "",
        pddiktiName: get("Nama pada PDDikti")?.text ?? "",
        notes: get("Catatan pencocokan")?.text ?? "",
      });
    }
  }

  return { rows, problems };
}

export function parseRosterWorkbook(filePath: string): ParseResult {
  return parseRosterBuffer(readFileSync(filePath));
}
