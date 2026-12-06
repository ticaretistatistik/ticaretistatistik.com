/**
 * Etkinlik kayıt formu: sabitler, özel soru şeması, cevap doğrulaması ve durumlar
 * (sunucuda ve tarayıcıda kullanılır). Kurallar veritabanındadır:
 * supabase/migrations/20261118014000_etkinlik_kayit.sql
 */
import { CLASS_YEARS } from "@/lib/membership";
import type { TONE_CLASS } from "@/lib/mentorship";
import type { Database } from "@/lib/supabase/database.types";

export type EventFormRow = Database["public"]["Tables"]["event_forms"]["Row"];
export type RegistrationRow = Database["public"]["Tables"]["event_registrations"]["Row"];
type Tone = keyof typeof TONE_CLASS;

export type RegistrationStatus = Database["public"]["Enums"]["registration_status"];
export type EventFormAccess = Database["public"]["Enums"]["event_form_access"];

/** Form ayarları ve kayıt sayıları bu etiketle önbelleğe alınır. */
export const EVENT_FORMS_TAG = "event-forms";

/** Etkinliklere okul dışından ve mezunlar da gelir. */
export const EVENT_CLASS_YEARS = [...CLASS_YEARS, "Mezun", "Diğer"] as const;

export const ACCESS_LABEL: Record<EventFormAccess, { label: string; hint: string }> = {
  login: { label: "Google ile giriş zorunlu", hint: "Kişi kaydını Hesabım sayfasından görür ve iptal eder; sahte kayıt olmaz." },
  open: { label: "Herkese açık", hint: "Giriş gerekmez; robot doğrulaması ve e-posta ile kaydolunur." },
};

// ---------------------------------------------------------------------
// Özel sorular
// ---------------------------------------------------------------------
export type QuestionType = "text" | "choice" | "yesno";

export interface EventQuestion {
  id: string;
  type: QuestionType;
  label: string;
  required: boolean;
  /** Yalnızca çoktan seçmeli soruda */
  options: string[];
}

export const QUESTION_TYPES: Record<QuestionType, string> = {
  text: "Kısa metin",
  choice: "Çoktan seçmeli",
  yesno: "Evet / Hayır",
};

export const MAX_QUESTIONS = 10;
export const MAX_OPTIONS = 12;
export const MAX_ANSWER_LENGTH = 500;
export const YES_NO = ["Evet", "Hayır"] as const;

const QUESTION_ID = /^[a-z0-9]{6,16}$/;

export const newQuestionId = () => Math.random().toString(36).slice(2, 10).padEnd(8, "0");

const clean = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Veritabanından ya da panel formundan gelen soru listesini temizler; bozuk soruları atar. */
export function parseQuestions(value: unknown): EventQuestion[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const questions: EventQuestion[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const id = typeof raw.id === "string" && QUESTION_ID.test(raw.id) ? raw.id : null;
    const type = raw.type === "text" || raw.type === "choice" || raw.type === "yesno" ? raw.type : null;
    const label = clean(raw.label, 200);
    if (!id || !type || !label || seen.has(id)) continue;
    const options =
      type === "choice"
        ? Array.from(new Set((Array.isArray(raw.options) ? raw.options : []).map((option) => clean(option, 80)).filter(Boolean))).slice(0, MAX_OPTIONS)
        : [];
    if (type === "choice" && options.length < 2) continue;
    seen.add(id);
    questions.push({ id, type, label, required: raw.required === true, options });
    if (questions.length >= MAX_QUESTIONS) break;
  }
  return questions;
}

export const answerField = (question: Pick<EventQuestion, "id">) => `q_${question.id}`;

/** Formdaki cevapları sorulara göre doğrular; cevaplar soru kimliğiyle saklanır. */
export function validateAnswers(questions: EventQuestion[], formData: FormData) {
  const answers: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const question of questions) {
    const value = clean(formData.get(answerField(question)), MAX_ANSWER_LENGTH);
    if (!value) {
      if (question.required) errors[answerField(question)] = question.type === "text" ? "Bu soruyu yanıtla." : "Bir seçenek seç.";
      continue;
    }
    const allowed = question.type === "choice" ? question.options : question.type === "yesno" ? (YES_NO as readonly string[]) : null;
    if (allowed && !allowed.includes(value)) {
      errors[answerField(question)] = "Listeden bir seçenek seç.";
      continue;
    }
    answers[question.id] = value;
  }
  return { answers, errors };
}

/** Kayıttaki cevabı okur (soru sonradan silindiyse ya da cevap yoksa boş). */
export function answerOf(answers: unknown, question: Pick<EventQuestion, "id">) {
  if (!answers || typeof answers !== "object") return "";
  const value = (answers as Record<string, unknown>)[question.id];
  return typeof value === "string" ? value : "";
}

// ---------------------------------------------------------------------
// Durumlar
// ---------------------------------------------------------------------
export type RegistrationState = "registered" | "waitlisted" | "cancelled" | "attended";

export const REGISTRATION_STATE: Record<RegistrationState, { label: string; tone: Tone }> = {
  registered: { label: "Kayıtlı", tone: "live" },
  waitlisted: { label: "Yedek listede", tone: "wait" },
  cancelled: { label: "İptal edildi", tone: "muted" },
  attended: { label: "Katıldı", tone: "new" },
};

export function registrationState(row: Pick<RegistrationRow, "status" | "checked_in_at">): RegistrationState {
  if (row.checked_in_at) return "attended";
  return row.status;
}

/** Formun ziyaretçiye görünen durumu. */
export type FormAvailability = "open" | "waitlist" | "closed";

export function closesAt(form: Pick<EventFormRow, "closes_at" | "starts_at">) {
  return form.closes_at ?? form.starts_at;
}

export function formAvailability(
  form: Pick<EventFormRow, "is_open" | "closes_at" | "starts_at" | "capacity">,
  registered: number,
  now = Date.now(),
): FormAvailability {
  if (!form.is_open || now >= new Date(closesAt(form)).getTime()) return "closed";
  if (form.capacity !== null && registered >= form.capacity) return "waitlist";
  return "open";
}

// ---------------------------------------------------------------------
// Kodlar ve bağlantılar
// ---------------------------------------------------------------------
export const CODE_PATTERN = /^[0-9a-f]{32}$/;

export const registerHref = (uid: string) => `/etkinlikler/${encodeURIComponent(uid)}/kayit`;
export const passHref = (code: string) => `/katilim/${code}`;
export const cancelHref = (token: string) => `/katilim/iptal/${token}`;
export const doorHref = (token: string) => `/yoklama/${token}`;

/** Kapıda okutulan QR: giriş kartı (/katilim/<kod>) ya da üyelik kartı (/uye/<kod>). */
export function parseScannedCode(text: string): { kind: "pass" | "member"; code: string } | null {
  const match = text.trim().match(/\/(katilim|uye)\/([0-9a-f]{32})(?:[/?#]|$)/i);
  if (!match) return CODE_PATTERN.test(text.trim().toLowerCase()) ? { kind: "pass", code: text.trim().toLowerCase() } : null;
  return { kind: match[1].toLowerCase() === "uye" ? "member" : "pass", code: match[2].toLowerCase() };
}

// ---------------------------------------------------------------------
// Biçimlendirme
// ---------------------------------------------------------------------
const TZ = "Europe/Istanbul";
export const eventDateLabel = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: TZ }).format(new Date(iso));
export const eventTimeLabel = (iso: string) => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(iso));
export const dateTimeLabel = (iso: string) =>
  new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: TZ }).format(new Date(iso));

/** Kayıt formundaki zorunlu onay (KVKK). */
export const EVENT_CONSENT_TEXT =
  "Etkinlik kaydım için verdiğim bilgilerin (ad soyad, e-posta, bölüm, sınıf, verdiysem telefon ve form cevaplarım) İstatistik Topluluğu yönetimi tarafından etkinliğin düzenlenmesi, kapıda giriş kontrolü, katılım belgesi ve etkinlikle ilgili bilgilendirme e-postaları için işlenmesini; girişte kapıdaki görevlilerin adımı ve kayıt durumumu görmesini kabul ediyorum. Kaydımı dilediğim zaman iptal edebilirim. Bu bilgilerin, sitenin altyapı ve e-posta hizmet sağlayıcıları aracılığıyla yurt dışındaki sunucularda işlenmesine açık rıza veriyorum.";
