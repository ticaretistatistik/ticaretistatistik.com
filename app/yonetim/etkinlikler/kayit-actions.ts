"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { requireRole } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { sendPendingEmails } from "@/lib/email/outbox";
import { EVENT_FORMS_TAG, parseQuestions, type EventFormAccess } from "@/lib/event-registration";
import { createClient } from "@/lib/supabase/server";
import { fromLocalInput } from "@/lib/ticket";

export interface EventFormSaveState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const BASE = "/yonetim/etkinlikler";
const backTo = (uid: string, query = "") => `${BASE}/${encodeURIComponent(uid)}?sekme=kayit${query ? `&${query}` : ""}`;

async function staffClient() {
  const session = await requireRole(["admin", "editor"]);
  return session ? { session, supabase: await createClient() } : null;
}

function refresh(uid: string) {
  updateTag(EVENT_FORMS_TAG);
  revalidatePath(`${BASE}/${encodeURIComponent(uid)}`);
  revalidatePath(BASE);
  // Kontenjan artışı ya da iptal yedekleri ilerletmiş olabilir: "yer açıldı" e-postaları
  after(() => sendPendingEmails(uid));
}

const newToken = () => randomUUID().replace(/-/g, "");

/** Etkinliğin kayıt formu ayarları; form satırı yoksa takvimdeki ad, tarih ve yerle oluşturulur. */
export async function saveEventForm(_prev: EventFormSaveState, formData: FormData): Promise<EventFormSaveState> {
  const staff = await staffClient();
  if (!staff) return { status: "error", message: "Bu işlem için yetkin yok." };
  const { session, supabase } = staff;

  const uid = String(formData.get("event_uid") ?? "").slice(0, 300);
  const access: EventFormAccess = formData.get("access") === "open" ? "open" : "login";
  const capacityText = String(formData.get("capacity") ?? "").trim();
  const closesText = String(formData.get("closes_at") ?? "").trim();
  let questionsJson: unknown = [];
  try {
    questionsJson = JSON.parse(String(formData.get("questions") ?? "[]"));
  } catch {
    return { status: "error", message: "Sorular okunamadı; sayfayı yenileyip tekrar dene." };
  }
  const questions = parseQuestions(questionsJson);

  const fieldErrors: Record<string, string> = {};
  const capacity = capacityText ? Number(capacityText) : null;
  if (capacity !== null && (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)) fieldErrors.capacity = "1 ile 10.000 arasında bir sayı yaz ya da boş bırak.";
  const closesAt = closesText ? fromLocalInput(closesText) : null;
  if (closesText && !closesAt) fieldErrors.closes_at = "Tarih geçersiz.";
  if (Array.isArray(questionsJson) && questions.length !== questionsJson.length) fieldErrors.questions = "Bazı sorular eksik: her sorunun metni olmalı, çoktan seçmelide en az iki seçenek olmalı.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki hataları düzelt.", fieldErrors };

  const event = (await getEvents()).find((item) => item.id === uid);
  const { data: existing } = await supabase.from("event_forms").select("event_uid").eq("event_uid", uid).maybeSingle();
  if (!event && !existing) return { status: "error", message: "Etkinlik takvimde bulunamadı." };

  const location = event?.location && event.location !== "Konum belirtilmedi" ? event.location.slice(0, 300) : null;
  const values = {
    event_uid: uid,
    is_open: formData.get("is_open") === "on",
    access,
    capacity,
    closes_at: closesAt,
    questions: JSON.parse(JSON.stringify(questions)),
    updated_by: session.user.id,
    // Takvimdeki güncel ad, tarih ve yer (etkinlik takvimden kalktıysa eski kopya korunur)
    ...(event ? { title: event.title.slice(0, 200) || "İsimsiz etkinlik", starts_at: event.rawDate.toISOString(), location } : {}),
  };

  const { error } = existing
    ? await supabase.from("event_forms").update(values).eq("event_uid", uid)
    : await supabase.from("event_forms").insert({ title: "İsimsiz etkinlik", starts_at: new Date().toISOString(), ...values });
  if (error) {
    console.error("Kayıt formu kaydedilemedi:", error.message);
    return { status: "error", message: "Ayarlar kaydedilemedi." };
  }

  refresh(uid);
  return { status: "saved", message: "Ayarlar kaydedildi." };
}

/** Yoklama linki: oluştur, yenile (eski link çalışmaz) ya da kapat. */
export async function updateDoorLink(formData: FormData) {
  const staff = await staffClient();
  const uid = String(formData.get("event_uid") ?? "").slice(0, 300);
  if (!staff) redirect(backTo(uid, "hata=yetki"));
  const intent = String(formData.get("intent") ?? "");

  const { error } =
    intent === "close"
      ? await staff.supabase.from("event_door_tokens").delete().eq("event_uid", uid)
      : await staff.supabase.from("event_door_tokens").upsert({ event_uid: uid, token: newToken(), created_at: new Date().toISOString() }, { onConflict: "event_uid" });
  if (error) {
    console.error("Yoklama linki güncellenemedi:", error.message);
    redirect(backTo(uid, "hata=yoklama"));
  }
  revalidatePath(`${BASE}/${encodeURIComponent(uid)}`);
  redirect(backTo(uid, `tamam=${intent === "close" ? "link-kapandi" : "link-hazir"}`));
}

/** Katılımcı işlemleri: iptal, girişi işaretle / geri al, sil. */
export async function updateRegistration(formData: FormData) {
  const staff = await staffClient();
  const uid = String(formData.get("event_uid") ?? "").slice(0, 300);
  const id = String(formData.get("id") ?? "");
  const filter = String(formData.get("durum") ?? "");
  const keep = filter ? `durum=${encodeURIComponent(filter)}&` : "";
  if (!staff) redirect(backTo(uid, `${keep}hata=yetki`));
  const { supabase } = staff;
  const intent = String(formData.get("intent") ?? "");
  const rows = supabase.from("event_registrations");
  const now = new Date().toISOString();

  const result =
    intent === "cancel"
      ? await rows.update({ status: "cancelled", cancelled_at: now }).eq("id", id).eq("event_uid", uid).neq("status", "cancelled").select("id")
      : intent === "check-in"
        ? await rows.update({ checked_in_at: now, checked_in_via: "panel" }).eq("id", id).eq("event_uid", uid).neq("status", "cancelled").is("checked_in_at", null).select("id")
        : intent === "undo-check-in"
          ? await rows.update({ checked_in_at: null, checked_in_via: null }).eq("id", id).eq("event_uid", uid).select("id")
          : intent === "delete"
            ? await rows.delete().eq("id", id).eq("event_uid", uid).select("id")
            : null;

  if (!result || result.error || !result.data?.length) redirect(backTo(uid, `${keep}hata=islem`));
  refresh(uid);
  redirect(backTo(uid, `${keep}tamam=${intent}`));
}
