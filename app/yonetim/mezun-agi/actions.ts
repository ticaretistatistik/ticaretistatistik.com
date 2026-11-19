"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AlumniStatus, OpportunityType } from "@/lib/network";
import { createClient } from "@/lib/supabase/server";

const BASE = "/yonetim/mezun-agi";
const TYPES: OpportunityType[] = ["staj", "tam-zamanli", "yari-zamanli", "proje"];

function revalidateNetwork() {
  revalidatePath(BASE);
  revalidatePath("/mezun-agi");
  revalidatePath("/yonetim", "layout");
}

function back(formData: FormData, result: string) {
  const params = new URLSearchParams({ sekme: String(formData.get("sekme") ?? "mezunlar") === "ilanlar" ? "ilanlar" : "mezunlar" });
  const filter = String(formData.get("durum") ?? "");
  if (filter) params.set("durum", filter);
  params.set(result.startsWith("hata:") ? "hata" : "tamam", result.replace(/^hata:/, ""));
  revalidateNetwork();
  redirect(`${BASE}?${params}`);
}

// ---------------------------------------------------------------------
// Mezunlar
// ---------------------------------------------------------------------
export async function reviewAlumniAction(formData: FormData) {
  const raw = String(formData.get("status") ?? "");
  const status = (["approved", "rejected", "inactive"].includes(raw) ? raw : "pending") as AlumniStatus;
  const { data, error } = await (await createClient())
    .from("alumni")
    .update({ status, review_note: String(formData.get("note") ?? "").trim().slice(0, 500) || null, reviewed_at: new Date().toISOString() })
    .eq("profile_id", String(formData.get("profile_id") ?? ""))
    .select("profile_id")
    .maybeSingle();
  back(formData, error || !data ? "hata:durum" : `mezun-${status}`);
}

// ---------------------------------------------------------------------
// İlanlar
// ---------------------------------------------------------------------
export interface OpportunityFormState {
  status: "idle" | "saved" | "error";
  message?: string;
  version?: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function saveOpportunity(prev: OpportunityFormState, formData: FormData): Promise<OpportunityFormState> {
  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const company = String(formData.get("company") ?? "").trim().slice(0, 100);
  const rawType = String(formData.get("type") ?? "") as OpportunityType;
  const location = String(formData.get("location") ?? "").trim().slice(0, 80) || null;
  const deadline = String(formData.get("deadline") ?? "") || null;
  const description = String(formData.get("description") ?? "").trim().slice(0, 500);
  let url = String(formData.get("url") ?? "").trim();
  if (url && !/^(https?:|mailto:)/i.test(url)) url = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url) ? `mailto:${url}` : `https://${url}`;
  url = url.replace(/^http:/i, "https:");

  if (title.length < 2) return { status: "error", message: "İlan başlığını yaz." };
  if (!company) return { status: "error", message: "Kurum adını yaz." };
  if (!/^(https:\/\/|mailto:)\S+$/i.test(url)) return { status: "error", message: "Başvuru bağlantısı https:// ile başlayan bir adres ya da e-posta olmalı." };
  if (deadline && !DATE.test(deadline)) return { status: "error", message: "Son başvuru tarihi geçersiz." };

  const values = {
    title,
    company,
    type: TYPES.includes(rawType) ? rawType : "staj",
    location,
    deadline,
    url,
    description,
    published: formData.get("published") === "on",
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("opportunities").update(values).eq("id", id) : await supabase.from("opportunities").insert(values);
  if (error) return { status: "error", message: error.code === "42501" ? "Bu işlem için yetkin yok." : "İlan kaydedilemedi." };

  revalidateNetwork();
  return { status: "saved", message: id ? "İlan güncellendi." : "İlan eklendi.", version: (prev.version ?? 0) + 1 };
}

export async function toggleOpportunityAction(formData: FormData) {
  const { error } = await (await createClient())
    .from("opportunities")
    .update({ published: formData.get("published") === "1" })
    .eq("id", String(formData.get("id") ?? ""));
  back(formData, error ? "hata:durum" : formData.get("published") === "1" ? "ilan-yayinda" : "ilan-gizli");
}

export async function deleteOpportunityAction(formData: FormData) {
  const { error } = await (await createClient()).from("opportunities").delete().eq("id", String(formData.get("id") ?? ""));
  back(formData, error ? "hata:durum" : "ilan-silindi");
}
