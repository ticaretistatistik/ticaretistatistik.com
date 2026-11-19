"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { PostgrestError } from "@supabase/supabase-js";
import type { MentorStatus } from "@/lib/mentorship";
import { createClient } from "@/lib/supabase/server";

const BASE = "/yonetim/mentorluk";

/** Veritabanı hatasını sayfada gösterilecek sabit bir koda çevirir (adres çubuğuna serbest metin yazılmaz). */
function errorCode(error: PostgrestError) {
  if (error.code === "42501") return "yetki";
  if (/kontenjan/i.test(error.message)) return "kontenjan";
  if (/reddetti/i.test(error.message)) return "reddetti";
  if (/onaylı değil/i.test(error.message)) return "onaysiz";
  return "durum";
}

function back(formData: FormData, result: { ok: string } | { error: PostgrestError }) {
  const tab = String(formData.get("sekme") ?? "basvurular") === "mentorler" ? "mentorler" : "basvurular";
  const filter = String(formData.get("durum") ?? "");
  const params = new URLSearchParams({ sekme: tab });
  if (filter) params.set("durum", filter);
  if ("ok" in result) params.set("tamam", result.ok);
  else params.set("hata", errorCode(result.error));
  revalidatePath(BASE);
  revalidatePath("/mentorluk");
  revalidatePath("/yonetim", "layout");
  redirect(`${BASE}?${params}`);
}

const id = (formData: FormData, key: string) => String(formData.get(key) ?? "");

export async function assignMentorAction(formData: FormData) {
  const { error } = await (await createClient()).rpc("assign_mentor", { p_request_id: id(formData, "request_id"), p_mentor_id: id(formData, "mentor_id") });
  back(formData, error ? { error } : { ok: "eslestirildi" });
}

export async function unassignMentorAction(formData: FormData) {
  const { error } = await (await createClient()).rpc("unassign_mentor", { p_request_id: id(formData, "request_id") });
  back(formData, error ? { error } : { ok: "geri-alindi" });
}

export async function rejectRequestAction(formData: FormData) {
  const { error } = await (await createClient()).rpc("reject_mentorship_request", {
    p_request_id: id(formData, "request_id"),
    p_note: String(formData.get("note") ?? "").slice(0, 500),
  });
  back(formData, error ? { error } : { ok: "kapatildi" });
}

export async function completeRequestAction(formData: FormData) {
  const { error } = await (await createClient()).rpc("complete_mentorship", { p_request_id: id(formData, "request_id") });
  back(formData, error ? { error } : { ok: "tamamlandi" });
}

export async function reviewMentorAction(formData: FormData) {
  const raw = String(formData.get("status") ?? "");
  const status = (["approved", "rejected", "inactive"].includes(raw) ? raw : "pending") as MentorStatus;
  const { error } = await (await createClient()).rpc("review_mentor", {
    p_mentor_id: id(formData, "mentor_id"),
    p_status: status,
    p_note: String(formData.get("note") ?? "").slice(0, 500),
  });
  back(formData, error ? { error } : { ok: `mentor-${status}` });
}
