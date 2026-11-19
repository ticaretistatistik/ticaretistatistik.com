"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { DEGREES, SECTORS } from "@/lib/network";
import { createClient } from "@/lib/supabase/server";

export interface AlumniFormState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);

function revalidateNetwork() {
  revalidatePath("/mezun-agi");
  revalidatePath("/hesabim");
  revalidatePath("/yonetim/mezun-agi");
}

export async function saveAlumniProfile(_prev: AlumniFormState, formData: FormData): Promise<AlumniFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Oturumun kapanmış; tekrar giriş yap." };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("alumni").select("profile_id").eq("profile_id", session.user.id).maybeSingle();

  const fullName = text(formData, "full_name", 80);
  const gradYear = Number(text(formData, "grad_year", 4));
  const degree = text(formData, "degree", 40);
  const sector = text(formData, "sector", 60);
  const rawLinkedin = text(formData, "linkedin_url", 300);
  const linkedin = rawLinkedin ? (/^https?:\/\//i.test(rawLinkedin) ? rawLinkedin.replace(/^http:/i, "https:") : `https://${rawLinkedin}`) : null;
  const thisYear = new Date().getFullYear();

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 2) fieldErrors.full_name = "Adını ve soyadını yaz.";
  if (!Number.isInteger(gradYear) || gradYear < 1990 || gradYear > thisYear + 1) fieldErrors.grad_year = "Mezuniyet yılını yaz (ör. 2021).";
  if (degree && !(DEGREES as readonly string[]).includes(degree)) fieldErrors.degree = "Derece geçersiz.";
  if (sector && !(SECTORS as readonly string[]).includes(sector)) fieldErrors.sector = "Sektör geçersiz.";
  if (linkedin && !/^https:\/\/\S+$/.test(linkedin)) fieldErrors.linkedin_url = "Bağlantı geçersiz.";
  if (!existing && formData.get("consent") !== "on") fieldErrors.consent = "Devam etmek için onay vermelisin.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors };

  const avatar = session.profile?.avatar_url;
  const values = {
    full_name: fullName,
    grad_year: gradYear,
    degree: degree || null,
    job_title: text(formData, "job_title", 100) || null,
    company: text(formData, "company", 100) || null,
    sector: sector || null,
    city: text(formData, "city", 60) || null,
    linkedin_url: linkedin,
    photo_url: avatar && /^https:\/\//.test(avatar) ? avatar : null,
    listed: formData.get("listed") === "on",
    show_company: formData.get("show_company") === "on",
    show_linkedin: formData.get("show_linkedin") === "on",
    show_photo: formData.get("show_photo") === "on",
  };

  const { error } = existing
    ? await supabase.from("alumni").update(values).eq("profile_id", session.user.id)
    : await supabase.from("alumni").insert({ profile_id: session.user.id, ...values, consent_at: new Date().toISOString() });
  if (error) return { status: "error", message: "Kaydedilemedi. Lütfen tekrar dene." };

  revalidateNetwork();
  if (existing) return { status: "saved", message: "Profilin güncellendi." };

  // Yeni kayıt: mentör de olmak istiyorsa (henüz mentör kaydı yoksa) mezun bilgileriyle doldurulmuş mentör formuna
  if (formData.get("also_mentor") === "on") {
    const { data: mentor } = await supabase.from("mentors").select("profile_id").eq("profile_id", session.user.id).maybeSingle();
    if (!mentor) redirect("/mentorluk/mentor-ol?mezun=1");
  }
  redirect("/hesabim?mezun=alindi");
}

export async function deleteAlumniProfile() {
  const session = await getSession();
  if (!session) redirect("/giris?next=%2Fmezun-agi%2Fkatil");
  await (await createClient()).from("alumni").delete().eq("profile_id", session.user.id);
  revalidateNetwork();
  redirect("/hesabim?mezun=silindi");
}
