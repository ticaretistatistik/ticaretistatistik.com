"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ROLE_LABEL, canPublish, getSession, type AppRole } from "@/lib/auth";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type PostStatus = Database["public"]["Enums"]["post_status"];
type Intent = "draft" | "review" | "publish" | "unpublish" | "archive";

export interface SaveState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Partial<Record<"title" | "slug", string>>;
}

const INTENT_STATUS: Record<Intent, PostStatus> = {
  draft: "draft",
  review: "review",
  publish: "published",
  unpublish: "draft",
  archive: "archived",
};

const SUCCESS_MESSAGE: Record<Intent, string> = {
  draft: "Taslak kaydedildi.",
  review: "İncelemeye gönderildi.",
  publish: "Yayınlandı.",
  unpublish: "Yayından kaldırıldı, taslağa alındı.",
  archive: "Arşivlendi.",
};

/** Blogu gösteren herkese açık sayfaları yeniler. */
function revalidateBlog(...slugs: (string | null | undefined)[]) {
  revalidatePath("/blog");
  revalidatePath("/");
  revalidatePath("/api/arama");
  Array.from(new Set(slugs.filter(Boolean))).forEach((slug) => revalidatePath(`/blog/${slug}`));
}

export async function savePost(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const session = await getSession();
  const role = session?.profile?.role;
  if (!session || !role) return { status: "error", message: "Bu işlem için panel yetkin yok." };

  const id = String(formData.get("id") ?? "") || null;
  const intent = (String(formData.get("intent") ?? "draft") as Intent) in INTENT_STATUS ? (String(formData.get("intent")) as Intent) : "draft";
  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const description = String(formData.get("description") ?? "").trim() || null;
  const content = String(formData.get("content") ?? "");
  const coverUrl = String(formData.get("cover_url") ?? "").trim() || null;
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => slugify(tag))
    .filter(Boolean);
  const authorKeys = formData.getAll("author_keys").map(String).filter(Boolean);

  const fieldErrors: SaveState["fieldErrors"] = {};
  if (!title) fieldErrors.title = "Başlık gerekli.";
  else if (title.length > 200) fieldErrors.title = "Başlık en fazla 200 karakter olabilir.";
  if (!slug || !SLUG_PATTERN.test(slug)) fieldErrors.slug = "Adres yalnızca küçük harf, rakam ve tire içerebilir.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki hataları düzeltin.", fieldErrors };

  if (["publish", "unpublish", "archive"].includes(intent) && !canPublish(role)) {
    return { status: "error", message: "Yayınlama yetkin yok; yazını incelemeye gönderebilirsin." };
  }

  const supabase = await createClient();

  // Önceki durum: yayın tarihi korunur, adres değiştiyse eski sayfa da yenilenir
  const previous = id
    ? (await supabase.from("posts").select("slug, status, published_at").eq("id", id).maybeSingle()).data
    : null;
  if (id && !previous) return { status: "error", message: "Yazı bulunamadı ya da erişim yetkin yok." };

  const status = INTENT_STATUS[intent];
  const values = {
    title,
    slug,
    description,
    content,
    cover_url: coverUrl,
    tags,
    author_keys: authorKeys,
    status,
    published_at: status === "published" ? previous?.published_at ?? new Date().toISOString() : previous?.published_at ?? null,
  };

  const result = id
    ? await supabase.from("posts").update(values).eq("id", id).select("id").maybeSingle()
    : await supabase.from("posts").insert(values).select("id").maybeSingle();

  if (result.error) {
    if (result.error.code === "23505") {
      return { status: "error", message: "Bu adres başka bir yazıda kullanılıyor.", fieldErrors: { slug: "Bu adres zaten kullanılıyor." } };
    }
    if (result.error.code === "42501") return { status: "error", message: "Bu işlem için yetkin yok." };
    return { status: "error", message: "Kaydedilemedi. Lütfen tekrar deneyin." };
  }
  if (!result.data) return { status: "error", message: "Bu işlem için yetkin yok." };

  revalidatePath("/yonetim/yazilar");
  if (status === "published" || previous?.status === "published") revalidateBlog(slug, previous?.slug);

  if (!id) redirect(`/yonetim/yazilar/${result.data.id}?kaydedildi=${intent}`);
  return { status: "saved", message: SUCCESS_MESSAGE[intent] };
}

export async function deletePost(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") throw new Error("Yalnızca yöneticiler yazı silebilir.");

  const id = String(formData.get("id") ?? "");
  const supabase = await createClient();
  const { data } = await supabase.from("posts").delete().eq("id", id).select("slug, status").maybeSingle();
  if (data?.status === "published") revalidateBlog(data.slug);
  revalidatePath("/yonetim/yazilar");
  redirect("/yonetim/yazilar?silindi=1");
}

export async function updateUserRole(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") throw new Error("Yalnızca yöneticiler rol değiştirebilir.");

  const userId = String(formData.get("user_id") ?? "");
  const rawRole = String(formData.get("role") ?? "");
  const role = (["admin", "editor", "author"].includes(rawRole) ? rawRole : null) as AppRole | null;

  // Kendi yönetici yetkini yanlışlıkla kaldırıp paneli kilitlemeyi önle
  if (userId === session.user.id && role !== "admin") redirect("/yonetim/kullanicilar?hata=kendi-rolun");

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  revalidatePath("/yonetim/kullanicilar");
  redirect(error ? "/yonetim/kullanicilar?hata=kaydedilemedi" : "/yonetim/kullanicilar?kaydedildi=1");
}

export interface InviteState {
  status: "idle" | "ok" | "error";
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function findUserIdByEmail(admin: ReturnType<typeof createAdminClient>, email: string) {
  for (let page = 1; page <= 20; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

/**
 * Yeni üyeyi e-postasıyla davet eder: hesabı önceden oluşturur ve rolünü verir.
 * Kişi aynı adresle Google'dan giriş yaptığında bu hesaba bağlanır
 * (Supabase'de yeni kayıtlar kapalıyken de çalışır).
 */
export async function inviteUser(_prev: InviteState, formData: FormData): Promise<InviteState> {
  const session = await getSession();
  if (session?.profile?.role !== "admin") return { status: "error", message: "Yalnızca yöneticiler davet edebilir." };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const rawRole = String(formData.get("role") ?? "");
  if (!EMAIL_PATTERN.test(email)) return { status: "error", message: "Geçerli bir e-posta adresi yaz." };
  if (!["admin", "editor", "author"].includes(rawRole)) return { status: "error", message: "Bir rol seç." };
  const role = rawRole as AppRole;

  // Gizli anahtarlı istemci yalnızca yukarıdaki yönetici kontrolünden sonra kullanılır
  const admin = createAdminClient();
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  const existed = !created.data.user;
  const userId = created.data.user?.id ?? (await findUserIdByEmail(admin, email));
  if (!userId) return { status: "error", message: "Davet oluşturulamadı. Lütfen tekrar dene." };

  if (userId === session.user.id && role !== "admin") {
    return { status: "error", message: "Kendi yönetici rolünü kaldıramazsın." };
  }

  // Rol, oturumdaki yöneticinin yetkisiyle yazılır (erişim kuralları ve rol koruması devrede kalır)
  const { error } = await (await createClient()).from("profiles").update({ role }).eq("id", userId);
  if (error) return { status: "error", message: "Hesap oluştu ama rol verilemedi. Listeden rolü elle seç." };

  revalidatePath("/yonetim/kullanicilar");
  return {
    status: "ok",
    message: existed
      ? `${email} zaten kayıtlıydı; rolü ${ROLE_LABEL[role]} olarak güncellendi.`
      : `${email} ${ROLE_LABEL[role]} olarak davet edildi. /giris sayfasından bu adresle Google'a girdiğinde panele erişebilir.`,
  };
}

/**
 * Kullanıcıyı sistemden tamamen kaldırır (davet edilmiş ama hiç girmemiş kişilerde daveti geri alır).
 * Profil de silinir; açtığı yazılar ve projeler sitede kalır, kişi listesindeki kaydı panel hesabından ayrılır.
 */
export async function deleteUser(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") throw new Error("Yalnızca yöneticiler kullanıcı silebilir.");

  const userId = String(formData.get("user_id") ?? "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) redirect("/yonetim/kullanicilar?hata=silinemedi");
  // Kendi hesabını silmek paneli yöneticisiz bırakabilir
  if (userId === session.user.id) redirect("/yonetim/kullanicilar?hata=kendini-silemezsin");

  // Gizli anahtarlı istemci yalnızca yukarıdaki yönetici kontrolünden sonra kullanılır
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  revalidatePath("/yonetim/kullanicilar");
  revalidatePath("/yonetim/kisiler");
  redirect(error ? "/yonetim/kullanicilar?hata=silinemedi" : "/yonetim/kullanicilar?silindi=1");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
