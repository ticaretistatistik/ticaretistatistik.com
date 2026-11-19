import { notFound, redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type AppRole = Database["public"]["Enums"]["app_role"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export const ROLE_LABEL: Record<AppRole, string> = {
  admin: "Yönetici",
  editor: "Editör",
  author: "Yazar",
};

export interface SessionInfo {
  user: User;
  profile: Profile | null;
}

/** Oturumdaki kullanıcı ve profili; oturum yoksa null. */
export async function getSession(): Promise<SessionInfo | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user, profile };
}

/** Panel sayfaları için: oturum yoksa /giris'e yönlendirir. Rol yoksa profile.role null döner. */
export async function requireSession(next = "/yonetim"): Promise<SessionInfo> {
  const session = await getSession();
  if (!session) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return session;
}

/**
 * Panel sayfaları için rol kontrolü. Layout'taki kontrol tek başına yeterli değildir
 * (sayfalar ayrı render edilir), bu yüzden her sayfa bunu çağırmalıdır.
 * Rolü olmayan kullanıcıda null döner (layout "erişim yok" ekranını gösterir);
 * izin verilmeyen rolde 404 verir.
 */
export async function requireRole(allowed?: AppRole[]): Promise<(SessionInfo & { role: AppRole }) | null> {
  const session = await requireSession();
  const role = session.profile?.role;
  if (!role) return null;
  if (allowed && !allowed.includes(role)) notFound();
  return { ...session, role };
}

export function canPublish(role: AppRole | null | undefined) {
  return role === "admin" || role === "editor";
}

/** Girişten sonra varsayılan sayfa: panel ekibi yönetim paneline, diğerleri Hesabım sayfasına. */
export function homeFor(role: AppRole | null | undefined) {
  return role ? "/yonetim" : "/hesabim";
}

/** Yalnızca site içi göreli yollara izin verir (açık yönlendirme açığını önler). */
export function safeNextPath(value: string | null | undefined, fallback = "/yonetim") {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
