// Mentörlük programı: sabitler ve tipler (sunucuda ve tarayıcıda kullanılır)
import type { Database } from "@/lib/supabase/database.types";

export type MentorStatus = Database["public"]["Enums"]["mentor_status"];
export type MentorshipStatus = Database["public"]["Enums"]["mentorship_status"];
export type MeetingPref = Database["public"]["Enums"]["meeting_pref"];
export type MentorRow = Database["public"]["Tables"]["mentors"]["Row"];
export type MentorshipRequestRow = Database["public"]["Tables"]["mentorship_requests"]["Row"];

export interface PublicMentor {
  profile_id: string;
  full_name: string;
  job_title: string | null;
  company: string | null;
  sector: string | null;
  is_alumni: boolean;
  grad_year: number | null;
  bio: string;
  topics: string[];
  linkedin_url: string | null;
  photo_url: string | null;
  meeting: MeetingPref;
  capacity: number;
  open_slots: number;
  accepting: boolean;
}

/** Mentörlerin destek verebileceği / öğrencilerin ilgilendiği konular. */
export const TOPICS = [
  "Kariyer planlama",
  "Staj başvurusu",
  "İş başvurusu ve mülakat",
  "CV ve LinkedIn",
  "Yüksek lisans ve akademi",
  "Yurt dışı",
  "Veri bilimi",
  "Veri analitiği ve BI",
  "Finans ve risk",
  "Pazar araştırması",
  "Yazılım ve programlama",
  "Resmî istatistik ve kamu",
] as const;

export const CLASS_YEARS = ["Hazırlık", "1. sınıf", "2. sınıf", "3. sınıf", "4. sınıf", "Yüksek lisans", "Mezun"] as const;

export const MEETING_LABEL: Record<MeetingPref, string> = {
  online: "Çevrimiçi",
  "yuz-yuze": "Yüz yüze",
  farketmez: "Çevrimiçi ya da yüz yüze",
};

type Tone = "new" | "wait" | "live" | "done" | "muted" | "bad";

export const TONE_CLASS: Record<Tone, string> = {
  new: "border-brand-accent/30 bg-brand-accent/10 text-brand-accent",
  wait: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  live: "border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  done: "border-border bg-muted text-foreground",
  muted: "border-border bg-muted text-muted-foreground",
  bad: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

export const REQUEST_STATUS: Record<MentorshipStatus, { label: string; tone: Tone; studentText: string }> = {
  pending: { label: "Eşleştirme bekliyor", tone: "new", studentText: "Başvurun alındı. Birim, ilgi alanlarına uygun bir mentör arıyor." },
  matched: { label: "Mentör yanıtı bekleniyor", tone: "wait", studentText: "Bir mentörle eşleştirildin; mentörün onayı bekleniyor." },
  active: { label: "Mentörlük sürüyor", tone: "live", studentText: "Mentörün talebini kabul etti. Aşağıdaki e-postadan iletişime geçebilirsin." },
  completed: { label: "Tamamlandı", tone: "done", studentText: "Bu mentörlük tamamlandı." },
  rejected: { label: "Uygun bulunmadı", tone: "bad", studentText: "Başvurun şu an için uygun bulunmadı." },
  cancelled: { label: "Geri çekildi", tone: "muted", studentText: "Bu başvuruyu geri çektin." },
};

export const MENTOR_STATUS: Record<MentorStatus, { label: string; tone: Tone }> = {
  pending: { label: "Başvuru inceleniyor", tone: "wait" },
  approved: { label: "Onaylı mentör", tone: "live" },
  rejected: { label: "Onaylanmadı", tone: "bad" },
  inactive: { label: "Pasif", tone: "muted" },
};

/** Öğrenci ve mentör formlarındaki zorunlu onay (KVKK). */
export const CONSENT_TEXT = {
  student:
    "Başvurumdaki bilgilerin mentörlük eşleştirmesi amacıyla İstatistik Topluluğu yönetimi tarafından işlenmesini ve eşleştiğim mentörle paylaşılmasını; mentörüm talebimi kabul ettiğinde e-posta adresimin kendisine gösterilmesini kabul ediyorum. Bu bilgilerin, sitenin altyapı hizmet sağlayıcıları aracılığıyla yurt dışındaki sunucularda işlenmesine açık rıza veriyorum.",
  mentor:
    "Profil bilgilerimin (e-posta hariç) sitedeki mentör listesinde yayınlanmasını, başvurumun İstatistik Topluluğu yönetimi tarafından değerlendirilmesini ve bir öğrenciyle eşleşmemi kabul ettiğimde e-posta adresimin o öğrenciyle paylaşılmasını kabul ediyorum. Bu bilgilerin, sitenin altyapı hizmet sağlayıcıları aracılığıyla yurt dışındaki sunucularda işlenmesine açık rıza veriyorum.",
};

export function mentorHeadline(mentor: { job_title: string | null; company: string | null }) {
  return [mentor.job_title, mentor.company].filter(Boolean).join(" · ");
}

/** İki konu listesinin ortak öğe sayısı (eşleştirme önerisi için). */
export function topicOverlap(a: string[], b: string[]) {
  const set = new Set(a);
  return b.filter((topic) => set.has(topic)).length;
}
