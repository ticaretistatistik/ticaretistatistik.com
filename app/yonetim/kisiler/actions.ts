"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { slugify } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

export interface PersonSaveState {
  status: "idle" | "saved" | "error";
  message?: string;
  /** Kayıt sonrası formu sıfırlamak için artan sayaç */
  version?: number;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isSafeProfileUrl = (url: string) => /^https:\/\/\S+$/i.test(url) || /^mailto:[^\s@]+@[^\s@]+$/i.test(url);
// Yüklenen görseller (https) ya da sitedeki hazır ekip fotoğrafları (/img/…)
const isSafeImage = (url: string) => /^https:\/\/\S+$/i.test(url) || /^\/img\/[\w./-]+$/.test(url);

/** Kişiler sitenin birçok sayfasında (blog, projeler, ana sayfa) görünür. */
function revalidatePeople() {
  revalidatePath("/", "layout");
}

export async function savePerson(prev: PersonSaveState, formData: FormData): Promise<PersonSaveState> {
  const session = await getSession();
  const role = session?.profile?.role;
  if (role !== "admin" && role !== "editor") return { status: "error", message: "Kişileri yalnızca yöneticiler ve editörler düzenleyebilir." };

  const existingKey = String(formData.get("key") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const title = String(formData.get("title") ?? "").trim().slice(0, 80) || null;
  const url = String(formData.get("url") ?? "").trim() || null;
  const imageUrl = String(formData.get("image_url") ?? "").trim() || null;

  if (!name) return { status: "error", message: "Ad soyad gerekli." };
  if (url && !isSafeProfileUrl(url)) return { status: "error", message: "Bağlantı https:// ile başlamalı (LinkedIn, GitHub, kişisel site…)." };
  if (imageUrl && !isSafeImage(imageUrl)) return { status: "error", message: "Fotoğraf adresi geçersiz; fotoğrafı yeniden yükle." };

  const values: { name: string; title: string | null; url: string | null; image_url: string | null; profile_id?: string | null } = {
    name,
    title,
    url,
    image_url: imageUrl,
  };
  // Panel hesabı bağlantısı proje düzenleme yetkisi verdiği için yalnızca yöneticide
  if (role === "admin" && formData.has("profile_id")) {
    const profileId = String(formData.get("profile_id") ?? "");
    values.profile_id = UUID.test(profileId) ? profileId : null;
  }

  const supabase = await createClient();
  let error;
  if (existingKey) {
    ({ error } = await supabase.from("authors").update(values).eq("key", existingKey));
  } else {
    // Anahtar addan üretilir (ör. "Ezgi Hale Öztürk" → ezgihaleozturk); çakışırsa sayı eklenir
    const base = slugify(name).replace(/-/g, "").slice(0, 40) || "kisi";
    const { data: taken } = await supabase.from("authors").select("key").like("key", `${base}%`);
    const used = new Set((taken ?? []).map((row) => row.key));
    let key = base;
    for (let n = 2; used.has(key); n += 1) key = `${base}${n}`;
    ({ error } = await supabase.from("authors").insert({ key, ...values }));
  }

  if (error) return { status: "error", message: error.code === "42501" ? "Bu işlem için yetkin yok." : "Kaydedilemedi. Lütfen tekrar dene." };

  revalidatePath("/yonetim/kisiler");
  revalidatePeople();
  return { status: "saved", message: existingKey ? `${name} güncellendi.` : `${name} kişi listesine eklendi.`, version: (prev.version ?? 0) + 1 };
}

export async function deletePerson(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") throw new Error("Yalnızca yöneticiler kişi silebilir.");

  const key = String(formData.get("key") ?? "");
  const supabase = await createClient();
  const [{ count: projectCount }, { count: postCount }] = await Promise.all([
    supabase.from("project_members").select("person_key", { count: "exact", head: true }).eq("person_key", key),
    supabase.from("posts").select("id", { count: "exact", head: true }).contains("author_keys", [key]),
  ]);
  if ((projectCount ?? 0) > 0 || (postCount ?? 0) > 0) redirect("/yonetim/kisiler?hata=kullaniliyor");

  const { error } = await supabase.from("authors").delete().eq("key", key);
  if (error) redirect("/yonetim/kisiler?hata=silinemedi");
  revalidatePeople();
  redirect("/yonetim/kisiler?silindi=1");
}
