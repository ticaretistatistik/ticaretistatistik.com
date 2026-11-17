/**
 * Mezun ve sektör ağı: sabitler ve tipler (sunucuda ve tarayıcıda kullanılır).
 *
 * Mezun rehberi ve ilanlar veritabanındadır (supabase/migrations/20261118006000_mezun_agi.sql)
 * ve lib/network-data.ts ile okunur. Mezunlar /mezun-agi/katil üzerinden kendileri katılır ve
 * hangi bilgilerinin görüneceğini kendileri seçer; e-posta hiçbir zaman yayınlanmaz.
 */
import type { Database } from "@/lib/supabase/database.types";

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

export const DEGREES = ["Lisans", "Yüksek lisans", "Doktora"] as const;

export type AlumniStatus = Database["public"]["Enums"]["alumni_status"];
export type AlumniRow = Database["public"]["Tables"]["alumni"]["Row"];
export type OpportunityRow = Database["public"]["Tables"]["opportunities"]["Row"];

export interface Alumnus {
  id: string;
  name: string;
  gradYear: number;
  degree?: string | null;
  role: string | null;
  /** Mezun gizlediyse null */
  company: string | null;
  sector: string;
  city?: string | null;
  image?: string | null;
  linkedin?: string | null;
  /** Onaylı mentör mü? */
  mentor?: boolean;
  /** Mentörün kontenjanı açıksa mentörlük başvurusu bağlantısı */
  mentorHref?: string | null;
}

export type OpportunityType = Database["public"]["Enums"]["opportunity_type"];

export const OPPORTUNITY_LABEL: Record<OpportunityType, string> = {
  staj: "Staj",
  "tam-zamanli": "Tam zamanlı",
  "yari-zamanli": "Yarı zamanlı",
  proje: "Proje",
};

export interface Opportunity {
  id: string;
  title: string;
  company: string;
  type: OpportunityType;
  location: string | null;
  /** Son başvuru günü (YYYY-AA-GG). Geçen ilanlar sitede gösterilmez. */
  deadline: string | null;
  url: string;
  description: string;
}

export const ALUMNI_STATUS: Record<AlumniStatus, { label: string; tone: "wait" | "live" | "bad" | "muted" }> = {
  pending: { label: "Başvuru inceleniyor", tone: "wait" },
  approved: { label: "Rehberde", tone: "live" },
  rejected: { label: "Onaylanmadı", tone: "bad" },
  inactive: { label: "Pasif", tone: "muted" },
};

/** Mezun formundaki zorunlu onay (KVKK). */
export const ALUMNI_CONSENT_TEXT =
  "Mezun rehberine katılmak için verdiğim bilgilerin, yalnızca seçtiğim alanlarla (e-posta hariç) sitede yayınlanmasını ve İstatistik Topluluğu yönetimi tarafından mezun ağı çalışmaları için işlenmesini kabul ediyorum. Kaydımı dilediğim zaman profil sayfamdan silebilirim. Bu bilgilerin, sitenin altyapı hizmet sağlayıcıları aracılığıyla yurt dışındaki sunucularda işlenmesine açık rıza veriyorum.";

/** Site içi formlar ve henüz e-postayla çalışan bağlantılar. */
const MAIL = "ticaretstat@gmail.com";
const mail = (subject: string) => `mailto:${MAIL}?subject=${encodeURIComponent(subject)}`;

export const NETWORK_LINKS = {
  join: "/mezun-agi/katil",
  mentorRequest: "/mentorluk/basvuru",
  mentorApply: "/mentorluk/mentor-ol",
  postOpportunity: mail("Staj / iş ilanı"),
  partner: mail("Kurumsal iş birliği"),
  story: mail("Mezun hikâyesi"),
  // Hesabı olmayanlar için; hesabı olan mezun kaydını /mezun-agi/katil sayfasından siler
  removal: mail("Mezun ağı — bilgilerimin kaldırılması"),
};

export function countBy<T, K extends string | number>(items: T[], key: (item: T) => K) {
  const counts = new Map<K, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return counts;
}
