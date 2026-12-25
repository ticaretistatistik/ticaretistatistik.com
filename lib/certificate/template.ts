// Katılım belgesi: şablon ayarları, sütun eşlemesi ve yer tutucular.
// Tarayıcıda çalışır; katılımcı bilgisi yalnızca belgeler e-postayla gönderilirse sunucudan geçer.

export type CertificateLayout = "serit" | "cerceve";

export interface Signer {
  name: string;
  title: string;
}

export interface CertificateTemplate {
  layout: CertificateLayout;
  kicker: string;
  title: string;
  intro: string;
  body: string;
  eventName: string;
  eventDate: string;
  eventPlace: string;
  signers: Signer[];
  showNumber: boolean;
  numberPrefix: string;
  numberStart: number;
}

export interface SheetMapping {
  /** Başlıkların bulunduğu satır (1'den başlar); 0 ise başlık yok */
  headerRow: number;
  /** İlk katılımcı satırı (1'den başlar) */
  firstRow: number;
  /** Son katılımcı satırı; null ise tablonun sonuna kadar */
  lastRow: number | null;
  /** Ad soyad sütunu (0'dan başlar) */
  nameColumn: number | null;
  /** Belge no sütunu; null ise otomatik numara */
  numberColumn: number | null;
}

export const DEFAULT_TEMPLATE: CertificateTemplate = {
  layout: "serit",
  kicker: "İstanbul Ticaret Üniversitesi İstatistik Topluluğu",
  title: "Katılım Belgesi",
  intro: "Bu belge,",
  body: "{tarih} tarihinde düzenlenen “{etkinlik}” etkinliğine katıldığını belgelemek amacıyla verilmiştir.",
  eventName: "",
  eventDate: "",
  eventPlace: "",
  signers: [{ name: "", title: "Topluluk Başkanı" }],
  showNumber: true,
  numberPrefix: `IST-${new Date().getFullYear()}-`,
  numberStart: 1,
};

export const MAX_SIGNERS = 3;

/** 0 → A, 25 → Z, 26 → AA */
export function columnLetter(index: number) {
  let n = index + 1;
  let letters = "";
  while (n > 0) {
    const rest = (n - 1) % 26;
    letters = String.fromCharCode(65 + rest) + letters;
    n = Math.floor((n - 1) / 26);
  }
  return letters;
}

const normalize = (text: string) => text.toLocaleLowerCase("tr").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").trim();

// Başlık hücresinin tamamı bunlardan biri olmalı ("… Katılımcıları" gibi başlık satırları eşleşmesin)
const NAME_HEADER = /^((ad|adi|isim)( ve)? ?(soyad|soyadi|soyisim|soy isim)?|ogrenci( adi)?( soyadi?)?|katilimci( adi)?( soyadi?)?|name|full name|name surname)$/;

/** Başlık satırına bakarak ad soyad sütununu tahmin eder. */
export function guessNameColumn(headers: string[]) {
  const index = headers.findIndex((header) => NAME_HEADER.test(normalize(header).replace(/[^a-z0-9]+/g, " ").trim()));
  return index >= 0 ? index : null;
}

export interface Participant {
  /** Tablodaki satır numarası (1'den başlar) */
  row: number;
  name: string;
  number: string;
  cells: string[];
}

/** Eşlemeye göre katılımcı satırlarını çıkarır (adı boş satırlar atlanır). */
export function extractParticipants(rows: string[][], mapping: SheetMapping, template: CertificateTemplate) {
  if (mapping.nameColumn === null) return { participants: [] as Participant[], skipped: 0 };
  const start = Math.max(1, mapping.firstRow);
  const end = Math.min(rows.length, mapping.lastRow ?? rows.length);
  const participants: Participant[] = [];
  let skipped = 0;
  for (let rowNumber = start; rowNumber <= end; rowNumber += 1) {
    if (rowNumber === mapping.headerRow) continue;
    const cells = rows[rowNumber - 1] ?? [];
    const name = (cells[mapping.nameColumn] ?? "").replace(/\s+/g, " ").trim();
    if (!name) {
      skipped += 1;
      continue;
    }
    const auto = `${template.numberPrefix}${String(template.numberStart + participants.length).padStart(3, "0")}`;
    const fromColumn = mapping.numberColumn !== null ? (cells[mapping.numberColumn] ?? "").trim() : "";
    participants.push({ row: rowNumber, name, number: fromColumn || auto, cells });
  }
  return { participants, skipped };
}

/** Kullanılabilir yer tutucular: sabitler + sütun harfleri + başlık adları. */
export function availableTokens(headers: string[], columnCount: number) {
  const fixed = ["ad", "etkinlik", "tarih", "yer", "no"];
  const letters = Array.from({ length: columnCount }, (_, index) => columnLetter(index));
  const named = headers.map((header) => header.trim()).filter((header) => header && !fixed.includes(normalize(header)));
  return { fixed, letters, named: Array.from(new Set(named)) };
}

/** Metindeki {ad}, {etkinlik}, {C}, {Bölüm} gibi yer tutucuları doldurur; bilinmeyenler olduğu gibi kalır. */
export function fillTokens(text: string, participant: Pick<Participant, "name" | "number" | "cells">, template: CertificateTemplate, headers: string[]) {
  const headerIndex = new Map(headers.map((header, index) => [normalize(header), index]));
  return text.replace(/\{([^{}]{1,40})\}/g, (match, rawKey: string) => {
    const key = normalize(rawKey);
    if (key === "ad") return participant.name;
    if (key === "etkinlik") return template.eventName;
    if (key === "tarih") return template.eventDate;
    if (key === "yer") return template.eventPlace;
    if (key === "no") return participant.number;
    // Başlık adı önce gelir ({TC}, {ID} gibi başlıklar sütun harfiyle karışmasın)
    const index = headerIndex.get(key);
    if (index !== undefined) return participant.cells[index] ?? "";
    if (/^[A-Z]{1,2}$/.test(rawKey.trim())) {
      const letters = rawKey.trim();
      const column = letters.split("").reduce((sum, char) => sum * 26 + (char.charCodeAt(0) - 64), 0) - 1;
      return participant.cells[column] ?? "";
    }
    return match;
  });
}

/** Şablonu doğrular (yerel depodan ya da JSON dosyasından gelen veriye güvenmeden). */
export function sanitizeTemplate(value: unknown): CertificateTemplate {
  const source = (value && typeof value === "object" ? value : {}) as Partial<Record<keyof CertificateTemplate, unknown>>;
  const str = (key: keyof CertificateTemplate, max: number) => (typeof source[key] === "string" ? (source[key] as string).slice(0, max) : (DEFAULT_TEMPLATE[key] as string));
  const signers = Array.isArray(source.signers)
    ? (source.signers as unknown[])
        .slice(0, MAX_SIGNERS)
        .map((signer) => {
          const item = (signer && typeof signer === "object" ? signer : {}) as Record<string, unknown>;
          return { name: typeof item.name === "string" ? item.name.slice(0, 60) : "", title: typeof item.title === "string" ? item.title.slice(0, 60) : "" };
        })
    : DEFAULT_TEMPLATE.signers;
  const start = Number(source.numberStart);
  return {
    layout: source.layout === "cerceve" ? "cerceve" : "serit",
    kicker: str("kicker", 80),
    title: str("title", 60),
    intro: str("intro", 80),
    body: str("body", 600),
    eventName: str("eventName", 120),
    eventDate: str("eventDate", 60),
    eventPlace: str("eventPlace", 80),
    signers,
    showNumber: typeof source.showNumber === "boolean" ? source.showNumber : DEFAULT_TEMPLATE.showNumber,
    numberPrefix: str("numberPrefix", 24),
    numberStart: Number.isInteger(start) && start >= 0 && start < 1_000_000 ? start : DEFAULT_TEMPLATE.numberStart,
  };
}
