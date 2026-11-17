/**
 * Mezun ve sektör ağı verileri.
 *
 * Gerçek kayıtlar `alumni` ve `opportunities` dizilerine eklenir. Bir mezunu yalnızca
 * açık rızasıyla ve onun seçtiği alanlarla ekleyin; e-posta/telefon gibi iletişim
 * bilgileri burada tutulmaz. `SAMPLE_*` kayıtları kurgusaldır ve yalnızca
 * `npm run dev` ile görünür; canlı sitede yayınlanmaz.
 */

export const SECTORS = [
  "Finans ve Bankacılık",
  "Veri Bilimi ve Analitik",
  "Sigorta ve Aktüerya",
  "Kamu ve Araştırma",
  "Pazarlama ve Pazar Araştırması",
  "Sağlık",
  "Akademi",
  "Diğer",
] as const;

export type Sector = (typeof SECTORS)[number];

export interface Alumnus {
  name: string;
  gradYear: number;
  role: string;
  company: string;
  sector: Sector;
  image?: string | null;
  linkedin?: string | null;
  /** Mentorluk taleplerine açık mı? */
  mentor?: boolean;
  /** Kurgusal örnek kayıt (yalnızca geliştirmede görünür). */
  sample?: boolean;
}

export type OpportunityType = "staj" | "tam-zamanli" | "yari-zamanli" | "proje";

export const OPPORTUNITY_LABEL: Record<OpportunityType, string> = {
  staj: "Staj",
  "tam-zamanli": "Tam zamanlı",
  "yari-zamanli": "Yarı zamanlı",
  proje: "Proje",
};

export interface Opportunity {
  title: string;
  company: string;
  type: OpportunityType;
  location: string;
  /** Son başvuru günü (YYYY-AA-GG). Geçen ilanlar otomatik gizlenir. */
  deadline?: string;
  url: string;
  sample?: boolean;
}

/* ------------------------------------------------------------------ */
/* Gerçek kayıtlar                                                      */
/* ------------------------------------------------------------------ */

export const alumni: Alumnus[] = [];

export const opportunities: Opportunity[] = [];

/** Formlar hazır olana kadar e-posta ile çalışan bağlantılar; Google Form linkleriyle değiştirilebilir. */
const MAIL = "ticaretstat@gmail.com";
const mail = (subject: string) => `mailto:${MAIL}?subject=${encodeURIComponent(subject)}`;

export const NETWORK_LINKS = {
  join: mail("Mezun ağına katılım"),
  // Mentörlük artık sitede: başvuru ve mentör olma formları (/mentorluk)
  mentorRequest: "/mentorluk/basvuru",
  mentorApply: "/mentorluk/mentor-ol",
  postOpportunity: mail("Staj / iş ilanı"),
  partner: mail("Kurumsal iş birliği"),
  story: mail("Mezun hikâyesi"),
  removal: mail("Mezun ağı — bilgilerimin kaldırılması"),
};

/* ------------------------------------------------------------------ */
/* Kurgusal örnekler (yalnızca geliştirmede)                            */
/* ------------------------------------------------------------------ */

/** Örnek kayıtları işaretler; tip parametresi alan değerlerinin kontrol edilmesini sağlar. */
function asSamples<T extends { sample?: boolean }>(items: T[]): T[] {
  return items.map((item) => ({ ...item, sample: true }));
}

const SAMPLE_ALUMNI = asSamples<Alumnus>([
  { name: "Örnek Mezun A", gradYear: 2019, role: "Kıdemli Veri Bilimci", company: "Örnek Analitik", sector: "Veri Bilimi ve Analitik", mentor: true },
  { name: "Örnek Mezun B", gradYear: 2021, role: "Risk Analisti", company: "Örnek Banka", sector: "Finans ve Bankacılık", mentor: true },
  { name: "Örnek Mezun C", gradYear: 2022, role: "Aktüer Yardımcısı", company: "Örnek Sigorta", sector: "Sigorta ve Aktüerya" },
  { name: "Örnek Mezun D", gradYear: 2020, role: "İstatistikçi", company: "Örnek Kamu Kurumu", sector: "Kamu ve Araştırma", mentor: true },
  { name: "Örnek Mezun E", gradYear: 2023, role: "Pazar Araştırma Uzmanı", company: "Örnek Araştırma", sector: "Pazarlama ve Pazar Araştırması" },
  { name: "Örnek Mezun F", gradYear: 2021, role: "Veri Analisti", company: "Örnek E-Ticaret", sector: "Veri Bilimi ve Analitik" },
  { name: "Örnek Mezun G", gradYear: 2024, role: "Biyoistatistik Asistanı", company: "Örnek Hastanesi", sector: "Sağlık" },
  { name: "Örnek Mezun H", gradYear: 2018, role: "Araştırma Görevlisi", company: "Örnek Üniversite", sector: "Akademi", mentor: true },
  { name: "Örnek Mezun I", gradYear: 2022, role: "İş Zekâsı Uzmanı", company: "Örnek Banka", sector: "Finans ve Bankacılık" },
  { name: "Örnek Mezun J", gradYear: 2025, role: "Junior Veri Bilimci", company: "Örnek Analitik", sector: "Veri Bilimi ve Analitik" },
]);

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const SAMPLE_OPPORTUNITIES = asSamples<Opportunity>([
  { title: "Veri Analitiği Stajyeri", company: "Örnek Analitik", type: "staj", location: "İstanbul · Hibrit", deadline: inDays(21), url: "#" },
  { title: "Risk Modelleme Uzman Yardımcısı", company: "Örnek Banka", type: "tam-zamanli", location: "İstanbul", deadline: inDays(9), url: "#" },
  { title: "Anket Verisi Temizleme Projesi", company: "Örnek Araştırma", type: "proje", location: "Uzaktan", url: "#" },
]);

/* ------------------------------------------------------------------ */

export const SHOW_SAMPLES = process.env.NODE_ENV === "development";

export function getAlumni(): Alumnus[] {
  return [...alumni, ...(SHOW_SAMPLES ? SAMPLE_ALUMNI : [])].sort((a, b) => b.gradYear - a.gradYear || a.name.localeCompare(b.name, "tr"));
}

/** Süresi geçmemiş ilanlar, son başvurusu en yakın olan önce. */
export function getOpportunities(): Opportunity[] {
  const today = new Date().toISOString().slice(0, 10);
  return [...opportunities, ...(SHOW_SAMPLES ? SAMPLE_OPPORTUNITIES : [])]
    .filter((opportunity) => !opportunity.deadline || opportunity.deadline >= today)
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
}

export function countBy<T, K extends string | number>(items: T[], key: (item: T) => K) {
  const counts = new Map<K, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
}
