// Excel/CSV okuma (yalnızca tarayıcıda; dosya hiçbir yere yüklenmez)
import { read, utils } from "xlsx";

export interface ParsedSheet {
  name: string;
  /** Hücre metinleri; satırlar 0'dan başlar (tabloda satır 1 = rows[0]) */
  rows: string[][];
  columnCount: number;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_ROWS = 5000;

// SheetJS tarih hücrelerini tarayıcının yerel saatine göre oluşturur
const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric" });

function cellText(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "" : dateFormatter.format(value);
  if (typeof value === "number") return Number.isInteger(value) ? String(value) : value.toLocaleString("tr-TR");
  return String(value).replace(/\s+/g, " ").trim();
}

/** CSV metni: önce UTF-8, olmazsa Türkçe Excel'in varsayılanı Windows-1254 */
function decodeText(buffer: ArrayBuffer) {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    text = new TextDecoder("windows-1254").decode(buffer);
  }
  return text.replace(/^\uFEFF/, "");
}

/** .xlsx, .xls, .ods ya da .csv dosyasını okur; her sayfa için hücre metinlerini döndürür. */
export async function parseSpreadsheet(file: File): Promise<ParsedSheet[]> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Dosya en fazla 10 MB olabilir.");
  const buffer = await file.arrayBuffer();
  // .xlsx ve .ods aslında ZIP'tir; adı değiştirilmiş başka dosyalar sessizce metin olarak okunmasın
  const head = new Uint8Array(buffer.slice(0, 2));
  if (/\.(xlsx|ods)$/i.test(file.name) && !(head[0] === 0x50 && head[1] === 0x4b)) throw new Error("Geçerli bir Excel dosyası değil.");
  const options = { cellDates: true, dense: true } as const;
  const workbook = /\.(csv|txt)$/i.test(file.name) || file.type === "text/csv" ? read(decodeText(buffer), { ...options, type: "string" }) : read(buffer, { ...options, type: "array" });
  return workbook.SheetNames.map((name) => {
    const raw = utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, raw: true, defval: "", blankrows: true }).slice(0, MAX_ROWS);
    // Sondaki tamamen boş satırları at
    let end = raw.length;
    while (end > 0 && raw[end - 1].every((cell) => cellText(cell) === "")) end -= 1;
    const rows = raw.slice(0, end).map((row) => row.map(cellText));
    const columnCount = Math.max(0, ...rows.map((row) => row.length));
    return { name, rows: rows.map((row) => Array.from({ length: columnCount }, (_, index) => row[index] ?? "")), columnCount };
  });
}
