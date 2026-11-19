"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canPublish, getSession } from "@/lib/auth";
import { isValidDuty, type MemberStatus } from "@/lib/membership";
import { createClient } from "@/lib/supabase/server";

const BASE = "/yonetim/uyeler";
const REVIEW_STATUSES: MemberStatus[] = ["approved", "rejected", "inactive"];

function back(formData: FormData, result: string): never {
  const params = new URLSearchParams();
  const filter = String(formData.get("durum") ?? "");
  if (filter) params.set("durum", filter);
  params.set(result === "hata" ? "hata" : "tamam", result);
  revalidatePath("/yonetim", "layout");
  revalidatePath("/uyelik");
  redirect(`${BASE}?${params}`);
}

export async function reviewMemberAction(formData: FormData) {
  const session = await getSession();
  const status = String(formData.get("status") ?? "") as MemberStatus;
  if (!canPublish(session?.profile?.role) || !REVIEW_STATUSES.includes(status)) back(formData, "hata");

  const { data, error } = await (await createClient())
    .from("members")
    .update({ status, review_note: String(formData.get("note") ?? "").trim().slice(0, 500) || null, reviewed_at: new Date().toISOString() })
    .eq("profile_id", String(formData.get("profile_id") ?? ""))
    .select("profile_id")
    .maybeSingle();
  back(formData, error || !data ? "hata" : status);
}

/** Görev ve birim kartta doğrulanmış unvan olarak göründüğü için yalnızca yönetici atar. */
export async function saveMemberDutyAction(formData: FormData) {
  const session = await getSession();
  const unit = String(formData.get("unit") ?? "") || null;
  const position = String(formData.get("position_title") ?? "");
  if (session?.profile?.role !== "admin" || !isValidDuty(unit, position)) back(formData, "hata");

  const { data, error } = await (await createClient())
    .from("members")
    .update({ unit, position_title: position })
    .eq("profile_id", String(formData.get("profile_id") ?? ""))
    .select("profile_id")
    .maybeSingle();
  back(formData, error || !data ? "hata" : "gorev");
}

export async function deleteMemberAction(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") back(formData, "hata");

  const { data, error } = await (await createClient()).from("members").delete().eq("profile_id", String(formData.get("profile_id") ?? "")).select("profile_id").maybeSingle();
  back(formData, error || !data ? "hata" : "silindi");
}
