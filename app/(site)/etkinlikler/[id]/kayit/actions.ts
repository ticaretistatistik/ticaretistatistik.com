"use server";

import { revalidateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getSession } from "@/lib/auth";
import { sendPendingEmails } from "@/lib/email/outbox";
import { EVENT_CLASS_YEARS, EVENT_FORMS_TAG, passHref, registerHref, validateAnswers } from "@/lib/event-registration";
import { getEventForm } from "@/lib/event-registration-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";

export interface RegistrationFormState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Turnstile belirteci tek kullanımlık: doğrulama yapılan her denemeden sonra artar ve kutucuk sıfırlanır */
  version?: number;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[0-9 ()-]{7,20}$/;
const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Veritabanının Türkçe kural mesajları (P0001, 42501) olduğu gibi gösterilir; diğer hatalar genel mesajla. */
function dbMessage(error: { code?: string; message: string }) {
  return error.code === "P0001" || error.code === "42501" ? error.message : "Kaydın alınamadı. Lütfen biraz sonra tekrar dene.";
}

/**
 * Etkinlik kaydı. Giriş yapan kullanıcı hesabıyla (e-posta hesaptan alınır), girişsiz kullanıcı
 * yalnızca herkese açık formda kaydolur. Girişsiz akışın sırası: tuzak alan → alan doğrulaması →
 * Turnstile → gizli anahtarla kayıt fonksiyonu. Kontenjan ve son tarih veritabanında denetlenir.
 */
export async function registerForEvent(prev: RegistrationFormState, formData: FormData): Promise<RegistrationFormState> {
  const uid = String(formData.get("event_uid") ?? "").slice(0, 300);
  const form = uid ? await getEventForm(uid, { fresh: true }) : null;
  if (!form) return { status: "error", message: "Bu etkinliğin kayıt formu bulunamadı.", version: prev.version };

  const session = await getSession();
  if (!session && form.access !== "open") redirect(`/giris?next=${encodeURIComponent(registerHref(uid))}`);

  // Tuzak alan: insanlar görmez, robotlar doldurur
  if (!session && text(formData, "website", 200)) return { status: "error", message: "Kaydın alınamadı.", version: (prev.version ?? 0) + 1 };

  const fullName = text(formData, "full_name", 80);
  const email = session ? "" : text(formData, "email", 254).toLowerCase();
  const department = text(formData, "department", 80);
  const classYear = text(formData, "class_year", 20);
  const phone = text(formData, "phone", 20);
  const { answers, errors: fieldErrors } = validateAnswers(form.questions, formData);

  if (fullName.length < 2) fieldErrors.full_name = "Adını ve soyadını yaz.";
  if (!session && !EMAIL.test(email)) fieldErrors.email = "Geçerli bir e-posta adresi yaz.";
  if (department.length < 2) fieldErrors.department = "Bölümünü ya da kurumunu yaz.";
  if (!(EVENT_CLASS_YEARS as readonly string[]).includes(classYear)) fieldErrors.class_year = "Sınıfını seç.";
  if (phone && !PHONE.test(phone)) fieldErrors.phone = "Telefon numarası geçersiz.";
  if (formData.get("consent") !== "on") fieldErrors.consent = "Kaydolmak için onay vermelisin.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors, version: prev.version };

  const fields = { p_event_uid: uid, p_full_name: fullName, p_department: department, p_class_year: classYear, p_phone: phone, p_answers: answers };

  let result;
  if (session) {
    result = await (await createClient()).rpc("register_for_event", fields);
  } else {
    const forwarded = (await headers()).get("x-forwarded-for");
    const verified = await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), forwarded?.split(",")[0]?.trim());
    if (!verified) return { status: "error", message: "Robot doğrulaması tamamlanamadı. Kutucuğu yeniden işaretleyip tekrar dene.", version: (prev.version ?? 0) + 1 };
    result = await createAdminClient().rpc("register_guest_for_event", { ...fields, p_email: email });
  }

  const row = result.data?.[0];
  if (result.error || !row) {
    if (result.error) console.error("Etkinlik kaydı başarısız:", result.error.code, result.error.message);
    return { status: "error", message: result.error ? dbMessage(result.error) : "Kaydın alınamadı.", version: (prev.version ?? 0) + 1 };
  }

  if (!row.already_registered) {
    revalidateTag(EVENT_FORMS_TAG, "max");
    after(() => sendPendingEmails(uid));
  }
  redirect(`${passHref(row.code)}?${row.already_registered ? "durum=zaten" : "durum=yeni"}`);
}

/** Giriş yapan kullanıcı kendi kaydını iptal eder (etkinlik başlamadan ve giriş yapılmadan önce). */
export async function cancelMyRegistration(formData: FormData) {
  const uid = String(formData.get("event_uid") ?? "").slice(0, 300);
  const session = await getSession();
  if (!session) redirect(`/giris?next=${encodeURIComponent(registerHref(uid))}`);

  const form = await getEventForm(uid, { fresh: true });
  if (!form || new Date(form.starts_at).getTime() <= Date.now()) redirect(`${registerHref(uid)}?hata=iptal`);

  // Kullanıcının tabloya yazma hakkı yok; oturum sunucuda doğrulandıktan sonra gizli anahtarla yapılır
  const { data } = await createAdminClient()
    .from("event_registrations")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
    .eq("event_uid", uid)
    .eq("profile_id", session.user.id)
    .neq("status", "cancelled")
    .is("checked_in_at", null)
    .select("id");
  if (!data?.length) redirect(`${registerHref(uid)}?hata=iptal`);

  revalidateTag(EVENT_FORMS_TAG, "max");
  after(() => sendPendingEmails(uid));
  redirect(`${registerHref(uid)}?iptal=tamam`);
}
