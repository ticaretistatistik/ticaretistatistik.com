import type { Metadata } from "next";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { InviteDialog } from "@/components/admin/invite-dialog";
import { UserDirectory, type DirectoryUser } from "@/components/admin/user-directory";
import { requireRole } from "@/lib/auth";
import { ROLES } from "@/lib/roles";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Kullanıcılar" };

const MENTOR_TAG: Record<Database["public"]["Enums"]["mentor_status"], string | null> = {
  approved: "Mentör",
  pending: "Mentör başvurusu",
  inactive: "Pasif mentör",
  rejected: null,
};

const dateFormatter = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  kaydedildi: { ok: true, text: "Rol güncellendi." },
  "kendi-rolun": { ok: false, text: "Kendi yönetici rolünü kaldıramazsın; önce başka bir yöneticiye devret." },
  kaydedilemedi: { ok: false, text: "Rol güncellenemedi." },
  silindi: { ok: true, text: "Kullanıcı sistemden kaldırıldı." },
  "kendini-silemezsin": { ok: false, text: "Kendi hesabını silemezsin." },
  silinemedi: { ok: false, text: "Kullanıcı silinemedi. Lütfen tekrar dene." },
};

export default async function UsersPage(
  props: {
    searchParams: Promise<{ kaydedildi?: string; silindi?: string; hata?: string; grup?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  // Yalnızca yöneticiler: aşağıdaki gizli anahtarlı istemci bu kontrolden sonra kullanılır
  const session = await requireRole(["admin"]);
  if (!session) return null;

  const supabase = await createClient();
  const [{ data: profiles }, { data: usersData }, { data: mentorRows }, { data: requestRows }, { data: alumniRows }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, avatar_url, role, created_at").order("created_at"),
    createAdminClient().auth.admin.listUsers({ perPage: 1000 }),
    supabase.from("mentors").select("profile_id, status"),
    supabase.from("mentorship_requests").select("student_id"),
    supabase.from("alumni").select("profile_id"),
  ]);
  const alumniIds = new Set((alumniRows ?? []).map((row) => row.profile_id));
  const mentorStatus = new Map((mentorRows ?? []).map((row) => [row.profile_id, row.status]));
  const students = new Set((requestRows ?? []).map((row) => row.student_id));
  const accounts = new Map((usersData?.users ?? []).map((user) => [user.id, user]));

  const users: DirectoryUser[] = (profiles ?? []).map((profile) => {
    const account = accounts.get(profile.id);
    const mentor = mentorStatus.get(profile.id);
    return {
      id: profile.id,
      name: profile.full_name,
      email: account?.email ?? null,
      avatarUrl: profile.avatar_url,
      role: profile.role,
      tags: [mentor && MENTOR_TAG[mentor], alumniIds.has(profile.id) && "Mezun", students.has(profile.id) && "Öğrenci"].filter((tag): tag is string => Boolean(tag)),
      addedAt: dateFormatter.format(new Date(profile.created_at)),
      lastSignIn: account?.last_sign_in_at ? dateFormatter.format(new Date(account.last_sign_in_at)) : null,
      isSelf: profile.id === session.user.id,
    };
  });
  // Önce yetkisi yüksek olanlar, sonra ada göre
  const rank = (user: DirectoryUser) => (user.role ? ROLES.indexOf(user.role) : ROLES.length);
  users.sort((a, b) => rank(a) - rank(b) || (a.name ?? a.email ?? "").localeCompare(b.name ?? b.email ?? "", "tr"));

  const message = searchParams.kaydedildi
    ? MESSAGES.kaydedildi
    : searchParams.silindi
      ? MESSAGES.silindi
      : searchParams.hata
        ? MESSAGES[searchParams.hata]
        : null;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Kullanıcılar</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Panel ekibini ve rolleri yönet, siteye giriş yapan hesapları gör.</p>
        </div>
        <InviteDialog />
      </div>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            message.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {message.ok ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {message.text}
        </p>
      )}

      <UserDirectory users={users} initialGroup={searchParams.grup === "diger" ? "diger" : "ekip"} />
    </div>
  );
}
