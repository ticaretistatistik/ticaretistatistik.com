// Projeler: türler, durumlar ve veri biçimleri. Sunucuda ve tarayıcıda (panel) kullanılır;
// veri çekme kodu lib/projects.ts içindedir.
import type { Database } from "@/lib/supabase/database.types";

export type ProjectType = Database["public"]["Enums"]["project_type"];
export type ProjectStatus = Database["public"]["Enums"]["project_status"];

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectSurvey {
  /** Anket formunun adresi */
  formUrl?: string;
  /** Tahmini süre (dakika) */
  duration?: number;
  /** Soru sayısı */
  questions?: number;
  /** Yanıt sayısı (n) */
  participants?: number;
}

export type ResultUnit = "%" | "kişi";

export interface SurveyResult {
  question: string;
  note?: string;
  unit: ResultUnit;
  items: { label: string; value: number }[];
}

export interface ProjectMember {
  key: string;
  name: string;
  title: string | null;
  url: string | null;
  imageUrl: string | null;
  /** Projedeki görevi (ör. "Proje lideri") */
  role: string | null;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  summary: string;
  /** Markdown: projenin açıklaması ya da anketin amacı ve yöntemi */
  content: string;
  /** Markdown: anketin öne çıkan bulguları (projelerde boş) */
  findings: string;
  type: ProjectType;
  status: ProjectStatus;
  /** Proje başlangıcı ya da anket yayın günü (YYYY-MM-DD) */
  date: string;
  /** Anketlerde son yanıt günü */
  endDate: string | null;
  coverUrl: string | null;
  tags: string[];
  links: ProjectLink[];
  survey: ProjectSurvey | null;
  results: SurveyResult[];
  members: ProjectMember[];
  permalink: string;
}

export const TYPE_LABEL: Record<ProjectType, string> = { proje: "Proje", anket: "Anket" };

type Tone = "live" | "progress" | "warn" | "muted" | "done";

export const STATUS_META: Record<ProjectStatus, { label: string; tone: Tone }> = {
  planlaniyor: { label: "Planlanıyor", tone: "muted" },
  "devam-ediyor": { label: "Devam ediyor", tone: "progress" },
  yayinda: { label: "Yayında", tone: "live" },
  bakimda: { label: "Bakımda", tone: "warn" },
  tamamlandi: { label: "Tamamlandı", tone: "done" },
  acik: { label: "Yanıtlara açık", tone: "live" },
  kapali: { label: "Yanıtlara kapandı", tone: "muted" },
  sonuclandi: { label: "Sonuçlar açıklandı", tone: "done" },
};

/** Her türün alabileceği durumlar (veritabanındaki kısıtla aynı). */
export const STATUSES_BY_TYPE: Record<ProjectType, ProjectStatus[]> = {
  proje: ["planlaniyor", "devam-ediyor", "yayinda", "bakimda", "tamamlandi"],
  anket: ["acik", "kapali", "sonuclandi"],
};

export const TONE_CLASS: Record<Tone, { pill: string; dot: string }> = {
  live: { pill: "border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  progress: { pill: "border-brand-accent/30 bg-brand-accent/10 text-brand-accent", dot: "bg-brand-accent" },
  warn: { pill: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  muted: { pill: "border-border bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  done: { pill: "border-border bg-muted text-foreground", dot: "bg-foreground/60" },
};

/** Projedeki görevler için öneriler (serbest metin de yazılabilir). */
export const ROLE_SUGGESTIONS = [
  "Proje lideri",
  "Koordinatör",
  "Veri analisti",
  "Geliştirici",
  "Tasarım",
  "İçerik",
  "Anket tasarımı",
  "Danışman",
  "Katkıda bulunan",
];

export function isExternal(url: string) {
  return /^https?:\/\//.test(url);
}

/** Sitede bağlantı olarak gösterilebilecek adres mi? (javascript: vb. engellenir) */
export function isSafeUrl(url: string) {
  return /^https?:\/\/[^\s]+$/i.test(url) || /^\/(?!\/)[^\s]*$/.test(url) || /^mailto:[^\s@]+@[^\s@]+$/i.test(url);
}

const TIME_ZONE = "Europe/Istanbul";
export const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
export const shortDateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });

/** Bitiş tarihine kalan gün (bugün dahil); geçmişse null. */
export function daysLeft(endDate?: string | null) {
  if (!endDate) return null;
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);
  const diff = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  return diff >= 0 ? diff : null;
}

// ---------------------------------------------------------------------
// Veritabanındaki JSON alanlarını güvenle okuma
// ---------------------------------------------------------------------
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : undefined);
const str = (value: unknown) => (typeof value === "string" && value.trim() ? value : undefined);

export function parseLinks(value: unknown): ProjectLink[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).flatMap((link) => {
    const label = str(link.label);
    const url = str(link.url);
    return label && url && isSafeUrl(url) ? [{ label, url }] : [];
  });
}

export function parseSurvey(value: unknown): ProjectSurvey | null {
  if (!isObject(value)) return null;
  const formUrl = str(value.formUrl);
  const survey: ProjectSurvey = {
    formUrl: formUrl && isSafeUrl(formUrl) ? formUrl : undefined,
    duration: num(value.duration),
    questions: num(value.questions),
    participants: num(value.participants),
  };
  return Object.values(survey).some((field) => field !== undefined) ? survey : null;
}

export function parseResults(value: unknown): SurveyResult[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isObject).flatMap((result) => {
    const question = str(result.question);
    const items = Array.isArray(result.items)
      ? result.items.filter(isObject).flatMap((item) => {
          const label = str(item.label);
          const itemValue = num(item.value);
          return label && itemValue !== undefined ? [{ label, value: itemValue }] : [];
        })
      : [];
    if (!question || !items.length) return [];
    return [{ question, note: str(result.note), unit: result.unit === "kişi" ? "kişi" : "%", items }];
  });
}
