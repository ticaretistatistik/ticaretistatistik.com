import type { Database } from "@/lib/supabase/database.types";

export type AppRole = Database["public"]["Enums"]["app_role"];

/** En yetkiliden en aza; listeler bu sırayla dizilir. */
export const ROLES: AppRole[] = ["admin", "editor", "author"];

export const ROLE_LABEL: Record<AppRole, string> = { admin: "Yönetici", editor: "Editör", author: "Yazar" };

export const ROLE_HINT: Record<AppRole, string> = {
  admin: "Her şeyi yönetir, rol atar ve kullanıcı siler.",
  editor: "Tüm yazıları yayınlar; başvuruları, etkinlikleri ve e-postaları yönetir.",
  author: "Kendi taslaklarını yazar ve incelemeye gönderir.",
};
