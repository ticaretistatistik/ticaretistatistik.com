/**
 * Dijital üyelik kartı: sabitler, durumlar ve biçimlendirme (sunucuda ve tarayıcıda kullanılır).
 * Kurallar veritabanındadır: supabase/migrations/20261118012000_uyelik_karti.sql
 */
import type { Database } from "@/lib/supabase/database.types";

export type MemberStatus = Database["public"]["Enums"]["member_status"];
export type MemberRow = Database["public"]["Tables"]["members"]["Row"];

export const CLASS_YEARS = ["Hazırlık", "1. sınıf", "2. sınıf", "3. sınıf", "4. sınıf", "Yüksek lisans", "Doktora"] as const;

/** Topluluk birimleri; adlar /ekibimiz sayfasıyla (lib/team.ts) aynıdır. */
export const MEMBER_UNITS = ["Başkanlık", "Veri ve Gelişim Birimi", "Tasarım ve Sosyal Medya Birimi", "Sponsorluk ve Organizasyon Birimi"] as const;

export const DEFAULT_POSITION = "Üye";

/** Seçilen birimde verilebilecek görevler. */
export function positionsFor(unit: string | null): readonly string[] {
  if (!unit) return [DEFAULT_POSITION];
  if (unit === "Başkanlık") return ["Başkan", "Başkan Yardımcısı"];
  return ["Birim Başkanı", "Birim Başkan Yardımcısı", "Birim Üyesi"];
}

export function isValidDuty(unit: string | null, position: string) {
  if (unit && !(MEMBER_UNITS as readonly string[]).includes(unit)) return false;
  return positionsFor(unit).includes(position);
}

/** Kartta ve doğrulama sayfasında görünen görev satırları. */
export function dutyLines(position: string, unit: string | null): { title: string; subtitle: string | null } {
  if (!unit) return { title: "Topluluk Üyesi", subtitle: null };
  return { title: position, subtitle: unit === "Başkanlık" ? "Yönetim Kurulu" : unit };
}

/** Üyelik formundaki zorunlu onay (KVKK). */
export const MEMBER_CONSENT_TEXT =
  "Üyelik başvurum için verdiğim bilgilerin ve Google profil fotoğrafımın İstatistik Topluluğu yönetimi tarafından üyelik işlemleri için işlenmesini; kartımdaki QR kod okutulduğunda adımın, fotoğrafımın, üye numaramın, topluluktaki görev ve birimimin ve üyelik durumumun görüntülenmesini kabul ediyorum. Kaydımı dilediğim zaman üyelik sayfamdan silebilirim. Bu bilgilerin, sitenin altyapı hizmet sağlayıcıları aracılığıyla yurt dışındaki sunucularda işlenmesine açık rıza veriyorum.";

/** Kartın görünen durumu: onaylı kartın süresi tarihten hesaplanır. */
export type MemberState = "pending" | "active" | "expired" | "rejected" | "inactive";

export const MEMBER_STATE: Record<MemberState, { label: string; tone: "wait" | "live" | "bad" | "muted" }> = {
  pending: { label: "Başvuru inceleniyor", tone: "wait" },
  active: { label: "Aktif üye", tone: "live" },
  expired: { label: "Süresi doldu", tone: "wait" },
  rejected: { label: "Onaylanmadı", tone: "bad" },
  inactive: { label: "Pasif", tone: "muted" },
};

export const istanbulToday = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export function memberState(row: Pick<MemberRow, "status" | "valid_until">, today = istanbulToday()): MemberState {
  if (row.status === "approved") return row.valid_until && row.valid_until >= today ? "active" : "expired";
  return row.status;
}

/** Kartın üzerinde gösterilen bilgiler. */
export interface MemberCardData {
  fullName: string;
  department: string;
  classYear: string;
  unit: string | null;
  positionTitle: string;
  photoUrl: string | null;
  memberNo: number;
  validUntil: string;
  cardCode: string;
  expired: boolean;
}

export const CARD_CODE_PATTERN = /^[0-9a-f]{32}$/;

export const memberNoLabel = (memberNo: number) => String(memberNo).padStart(4, "0");

/** YYYY-AA-GG → GG.AA.YYYY (saat dilimi kaymasın diye Date kullanılmaz). */
export const validUntilLabel = (date: string) => date.split("-").reverse().join(".");

/** Geçerlilik tarihinden akademik yıl: 2027-08-31 → 2026-2027. */
export function termLabel(validUntil: string) {
  const year = Number(validUntil.slice(0, 4));
  return `${year - 1}-${year}`;
}

/** Google profil fotoğrafının kartta bulanık görünmeyecek boyutu. */
export const cardPhotoUrl = (url: string) => url.replace(/=s\d+(-c)?$/, "=s400-c");
