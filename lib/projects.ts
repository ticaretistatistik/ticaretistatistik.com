import { projects as allProjects, type Project } from "#site/content";

export type { Project };
export type ProjectType = Project["type"];
export type ProjectStatus = Project["status"];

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

export const TONE_CLASS: Record<Tone, { pill: string; dot: string }> = {
  live: { pill: "border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500" },
  progress: { pill: "border-brand-accent/30 bg-brand-accent/10 text-brand-accent", dot: "bg-brand-accent" },
  warn: { pill: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300", dot: "bg-amber-500" },
  muted: { pill: "border-border bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  done: { pill: "border-border bg-muted text-foreground", dot: "bg-foreground/60" },
};

/** Taslaklar yalnızca geliştirme ortamında listelenir. */
export const SHOW_DRAFTS = process.env.NODE_ENV === "development";

const STATUS_ORDER: ProjectStatus[] = ["acik", "devam-ediyor", "yayinda", "bakimda", "planlaniyor", "sonuclandi", "kapali", "tamamlandi"];

/** Açık anketler önce, sonra duruma ve tarihe (yeniden eskiye) göre sıralı liste. */
export function getProjects(): Project[] {
  return allProjects
    .filter((project) => SHOW_DRAFTS || !project.draft)
    .sort((a, b) => {
      const byStatus = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status);
      if (byStatus !== 0 && (a.status === "acik" || b.status === "acik")) return byStatus;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
}

export function getProject(slug: string): Project | undefined {
  return getProjects().find((project) => project.slug === slug);
}

export function isExternal(url: string) {
  return /^https?:\/\//.test(url);
}

const TIME_ZONE = "Europe/Istanbul";
export const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: TIME_ZONE });
export const shortDateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE });

/** Bitiş tarihine kalan gün (bugün dahil); geçmişse null. */
export function daysLeft(endDate?: string) {
  if (!endDate) return null;
  const end = new Date(endDate);
  end.setHours(23, 59, 59, 999);
  const diff = Math.ceil((end.getTime() - Date.now()) / 86_400_000);
  return diff >= 0 ? diff : null;
}
