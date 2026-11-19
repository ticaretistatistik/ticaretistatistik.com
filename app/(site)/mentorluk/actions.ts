"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CLASS_YEARS, TOPICS, type MeetingPref } from "@/lib/mentorship";
import { createClient } from "@/lib/supabase/server";

export interface MentorshipFormState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MEETINGS: MeetingPref[] = ["online", "yuz-yuze", "farketmez"];

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);
const topicsOf = (formData: FormData) =>
  Array.from(new Set(formData.getAll("topics").map(String))).filter((topic) => (TOPICS as readonly string[]).includes(topic)).slice(0, 12);
const meetingOf = (formData: FormData): MeetingPref => {
  const value = String(formData.get("meeting") ?? "") as MeetingPref;
  return MEETINGS.includes(value) ? value : "farketmez";
};
function linkedinOf(formData: FormData) {
  const raw = text(formData, "linkedin_url", 300);
  if (!raw) return { value: null };
  const url = /^https?:\/\//i.test(raw) ? raw.replace(/^http:/i, "https:") : `https://${raw}`;
  return /^https:\/\/\S+$/.test(url) ? { value: url } : { error: "Bağlantı geçersiz." };
}

/** Mentörlük sayfalarını yeniler (herkese açık liste kontenjanları değişir). */
function revalidateMentorship() {
  revalidatePath("/mentorluk");
  revalidatePath("/hesabim");
  revalidatePath("/mentor");
  revalidatePath("/yonetim/mentorluk");
}

// ---------------------------------------------------------------------
// Öğrenci başvurusu
// ---------------------------------------------------------------------
export async function submitMentorshipRequest(_prev: MentorshipFormState, formData: FormData): Promise<MentorshipFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Başvurmak için giriş yapmalısın." };

  const fullName = text(formData, "full_name", 80);
  const program = text(formData, "program", 100) || null;
  const classYear = text(formData, "class_year", 40);
  const goals = text(formData, "goals", 2000);
  const topics = topicsOf(formData);
  const preferred = String(formData.get("preferred_mentor_id") ?? "");
  const linkedin = linkedinOf(formData);

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 2) fieldErrors.full_name = "Adını ve soyadını yaz.";
  if (!(CLASS_YEARS as readonly string[]).includes(classYear)) fieldErrors.class_year = "Sınıfını seç.";
  if (!topics.length) fieldErrors.topics = "En az bir konu seç.";
  if (goals.length < 30) fieldErrors.goals = "Hedefini biraz daha açık anlat (en az 30 karakter).";
  if ("error" in linkedin) fieldErrors.linkedin_url = linkedin.error!;
  if (formData.get("consent") !== "on") fieldErrors.consent = "Devam etmek için onay vermelisin.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors };

  const { error } = await (await createClient())
    .from("mentorship_requests")
    .insert({
      student_id: session.user.id,
      full_name: fullName,
      program,
      class_year: classYear,
      topics,
      goals,
      preferred_mentor_id: UUID.test(preferred) && preferred !== session.user.id ? preferred : null,
      meeting: meetingOf(formData),
      linkedin_url: linkedin.value ?? null,
      consent_at: new Date().toISOString(),
    });

  if (error) {
    if (error.code === "23505") return { status: "error", message: "Zaten açık bir başvurun var; durumunu Hesabım sayfasından takip edebilirsin." };
    if (error.code === "23503") return { status: "error", message: "Seçtiğin mentör artık listede değil; başka bir tercih yap ya da boş bırak." };
    return { status: "error", message: "Başvuru gönderilemedi. Lütfen tekrar dene." };
  }
  revalidateMentorship();
  redirect("/hesabim?basvuru=alindi");
}

export async function cancelMentorshipRequest(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { error } = await (await createClient()).rpc("cancel_mentorship_request", { p_request_id: id });
  revalidateMentorship();
  redirect(error ? "/hesabim?hata=geri-cekilemedi" : "/hesabim?geri-cekildi=1");
}

// ---------------------------------------------------------------------
// Mentör başvurusu ve profil
// ---------------------------------------------------------------------
function readMentorForm(formData: FormData) {
  const fullName = text(formData, "full_name", 80);
  const isAlumni = formData.get("is_alumni") === "on";
  const gradYearRaw = text(formData, "grad_year", 4);
  const gradYear = gradYearRaw ? Number(gradYearRaw) : null;
  const capacity = Number(formData.get("capacity") ?? 2);
  const linkedin = linkedinOf(formData);
  const values = {
    full_name: fullName,
    job_title: text(formData, "job_title", 100) || null,
    company: text(formData, "company", 100) || null,
    sector: text(formData, "sector", 60) || null,
    is_alumni: isAlumni,
    grad_year: isAlumni && gradYear ? gradYear : null,
    bio: text(formData, "bio", 800),
    topics: topicsOf(formData),
    linkedin_url: linkedin.value ?? null,
    capacity: Number.isInteger(capacity) ? Math.min(Math.max(capacity, 1), 10) : 2,
    meeting: meetingOf(formData),
    listed: formData.get("listed") === "on",
  };

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 2) fieldErrors.full_name = "Adını ve soyadını yaz.";
  if (!values.job_title) fieldErrors.job_title = "Unvanını yaz.";
  if (isAlumni && gradYear !== null && !(Number.isInteger(gradYear) && gradYear >= 1990 && gradYear <= new Date().getFullYear()))
    fieldErrors.grad_year = "Mezuniyet yılı geçersiz.";
  if (!values.topics.length) fieldErrors.topics = "Destek verebileceğin en az bir konu seç.";
  if (values.bio.length < 30) fieldErrors.bio = "Öğrencilerin seni tanıması için kısa bir tanıtım yaz (en az 30 karakter).";
  if ("error" in linkedin) fieldErrors.linkedin_url = linkedin.error!;
  return { values, fieldErrors };
}

export async function submitMentorApplication(_prev: MentorshipFormState, formData: FormData): Promise<MentorshipFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Başvurmak için giriş yapmalısın." };

  const { values, fieldErrors } = readMentorForm(formData);
  const motivation = text(formData, "motivation", 1500);
  if (formData.get("consent") !== "on") fieldErrors.consent = "Devam etmek için onay vermelisin.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors };

  // Fotoğraf olarak Google profil fotoğrafı kullanılır
  const avatar = session.profile?.avatar_url;
  const { error } = await (await createClient())
    .from("mentors")
    .insert({
      profile_id: session.user.id,
      ...values,
      motivation,
      photo_url: avatar && /^https:\/\//.test(avatar) ? avatar : null,
      consent_at: new Date().toISOString(),
    });

  if (error) {
    if (error.code === "23505") return { status: "error", message: "Zaten bir mentör başvurun var; durumunu Hesabım sayfasından görebilirsin." };
    return { status: "error", message: "Başvuru gönderilemedi. Lütfen tekrar dene." };
  }
  revalidateMentorship();
  redirect("/hesabim?mentor=alindi");
}

export async function updateMentorProfile(_prev: MentorshipFormState, formData: FormData): Promise<MentorshipFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Oturumun kapanmış; tekrar giriş yap." };

  const { values, fieldErrors } = readMentorForm(formData);
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors };

  const { data, error } = await (await createClient())
    .from("mentors")
    .update({ ...values, accepting: formData.get("accepting") === "on" })
    .eq("profile_id", session.user.id)
    .select("profile_id")
    .maybeSingle();
  if (error || !data) return { status: "error", message: "Profil kaydedilemedi." };
  revalidateMentorship();
  return { status: "saved", message: "Profilin güncellendi." };
}

// ---------------------------------------------------------------------
// Mentör: talep yanıtı ve tamamlama
// ---------------------------------------------------------------------
export async function respondToMentorship(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const accept = formData.get("accept") === "1";
  const { error } = await (await createClient()).rpc("respond_to_mentorship", { p_request_id: id, p_accept: accept });
  revalidateMentorship();
  redirect(error ? "/mentor?hata=yanit" : accept ? "/mentor?kabul=1" : "/mentor?ret=1");
}

export async function completeMentorshipAsMentor(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { error } = await (await createClient()).rpc("complete_mentorship", { p_request_id: id });
  revalidateMentorship();
  redirect(error ? "/mentor?hata=tamamlama" : "/mentor?tamamlandi=1");
}
