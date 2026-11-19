"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { CLASS_YEARS, memberState } from "@/lib/membership";
import { createClient } from "@/lib/supabase/server";

export interface MemberFormState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
}

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);

function revalidateMembership() {
  revalidatePath("/uyelik");
  revalidatePath("/hesabim");
  revalidatePath("/yonetim", "layout");
}

export async function applyMembership(_prev: MemberFormState, formData: FormData): Promise<MemberFormState> {
  const session = await getSession();
  if (!session) return { status: "error", message: "Oturumun kapanmış; tekrar giriş yap." };

  const supabase = await createClient();
  const { data: existing } = await supabase.from("members").select("status, valid_until").eq("profile_id", session.user.id).maybeSingle();
  const state = existing ? memberState(existing) : null;
  if (state === "active" || state === "inactive") return { status: "error", message: "Üyelik kaydın bu durumda değiştirilemez." };

  const fullName = text(formData, "full_name", 80);
  const department = text(formData, "department", 80);
  const classYear = text(formData, "class_year", 20);

  const fieldErrors: Record<string, string> = {};
  if (fullName.length < 2) fieldErrors.full_name = "Adını ve soyadını yaz.";
  if (department.length < 2) fieldErrors.department = "Bölümünü yaz.";
  if (!(CLASS_YEARS as readonly string[]).includes(classYear)) fieldErrors.class_year = "Sınıfını seç.";
  if (!existing && formData.get("consent") !== "on") fieldErrors.consent = "Devam etmek için onay vermelisin.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors };

  const avatar = session.profile?.avatar_url;
  const values = { full_name: fullName, department, class_year: classYear, photo_url: avatar && /^https:\/\//.test(avatar) ? avatar : null };

  const { error } = existing
    ? await supabase.from("members").update({ ...values, status: "pending", review_note: null }).eq("profile_id", session.user.id)
    : await supabase.from("members").insert({ profile_id: session.user.id, ...values });
  if (error) return { status: "error", message: "Başvurun kaydedilemedi. Lütfen tekrar dene." };

  revalidateMembership();
  redirect("/uyelik?basvuru=alindi");
}

/** Yanlış Google hesabıyla girildiyse yalnızca bu cihazda çıkış yapıp hesap seçimine döner. */
export async function switchMembershipAccount() {
  await (await createClient()).auth.signOut({ scope: "local" });
  redirect("/giris?next=%2Fuyelik");
}

export async function deleteMembership() {
  const session = await getSession();
  if (!session) redirect("/giris?next=%2Fuyelik");
  await (await createClient()).from("members").delete().eq("profile_id", session.user.id);
  revalidateMembership();
  redirect("/uyelik?kayit=silindi");
}
