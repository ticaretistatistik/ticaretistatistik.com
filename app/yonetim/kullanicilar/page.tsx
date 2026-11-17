import type { Metadata } from "next";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { DeleteUserButton } from "@/components/admin/delete-user-button";
import { InviteForm } from "@/components/admin/invite-form";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ROLE_LABEL, requireRole, type AppRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { updateUserRole } from "../actions";

export const metadata: Metadata = { title: "Kullanıcılar" };

const ROLES: AppRole[] = ["admin", "editor", "author"];
const ROLE_HINT: Record<AppRole, string> = {
  admin: "Her şeyi yönetir, rol atar, yazı siler",
  editor: "Tüm yazıları düzenler ve yayınlar",
  author: "Kendi taslaklarını yazar, incelemeye gönderir",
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

export default async function UsersPage({ searchParams }: { searchParams: { kaydedildi?: string; silindi?: string; hata?: string } }) {
  // Yalnızca yöneticiler: aşağıdaki gizli anahtarlı istemci bu kontrolden sonra kullanılır
  const session = await requireRole(["admin"]);
  if (!session) return null;

  const [{ data: profiles }, { data: usersData }] = await Promise.all([
    createClient().from("profiles").select("id, full_name, avatar_url, role, created_at").order("created_at"),
    createAdminClient().auth.admin.listUsers({ perPage: 200 }),
  ]);
  const emails = new Map((usersData?.users ?? []).map((user) => [user.id, { email: user.email, lastSignIn: user.last_sign_in_at }]));
  const message = searchParams.kaydedildi
    ? MESSAGES.kaydedildi
    : searchParams.silindi
      ? MESSAGES.silindi
      : searchParams.hata
        ? MESSAGES[searchParams.hata]
        : null;

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Kullanıcılar</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Davet edilen ve giriş yapan herkes burada listelenir. Rolü olmayanlar panelde hiçbir şey göremez; yönetim kurulu için{" "}
        <strong className="text-foreground">Editör</strong>, birim üyeleri için <strong className="text-foreground">Yazar</strong> önerilir.
      </p>

      <div className="mt-6">
        <InviteForm />
      </div>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={
            message.ok
              ? "mt-6 flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
              : "mt-6 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          }
        >
          {message.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {message.text}
        </p>
      )}

      <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ROLES.map((role) => (
          <div key={role} className="rounded-xl border border-border bg-card px-4 py-3">
            <dt className="text-sm font-semibold text-foreground">{ROLE_LABEL[role]}</dt>
            <dd className="mt-0.5 text-xs text-muted-foreground">{ROLE_HINT[role]}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {(profiles ?? []).map((profile) => {
            const info = emails.get(profile.id);
            const isSelf = profile.id === session.user.id;
            return (
              <li key={profile.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center md:px-6">
                <UserAvatar name={profile.full_name || info?.email || "?"} src={profile.avatar_url} size="lg" className="hidden sm:flex" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-foreground">
                    {profile.full_name || info?.email || "İsimsiz kullanıcı"}
                    {isSelf && <span className="ml-2 text-xs font-normal text-muted-foreground">(sen)</span>}
                  </p>
                  {profile.full_name && <p className="truncate text-sm text-muted-foreground">{info?.email}</p>}
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                    {info?.lastSignIn ? (
                      <>
                        Eklendi {dateFormatter.format(new Date(profile.created_at))} · son giriş {dateFormatter.format(new Date(info.lastSignIn))}
                      </>
                    ) : (
                      <>
                        Davet edildi {dateFormatter.format(new Date(profile.created_at))}
                        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-px font-medium text-amber-700 dark:text-amber-300">
                          Henüz giriş yapmadı
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <form action={updateUserRole} className="flex items-center gap-2">
                  <input type="hidden" name="user_id" value={profile.id} />
                  <label className="sr-only" htmlFor={`rol-${profile.id}`}>
                    {info?.email} için rol
                  </label>
                  <select
                    id={`rol-${profile.id}`}
                    name="role"
                    defaultValue={profile.role ?? ""}
                    className="h-9 rounded-full border border-border bg-background px-3 text-sm text-foreground focus:border-brand-accent focus:outline-none"
                  >
                    <option value="">Rol yok</option>
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABEL[role]}
                      </option>
                    ))}
                  </select>
                  <button type="submit" className="inline-flex h-9 items-center rounded-full bg-brand-accent px-4 text-sm font-semibold text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light">
                    Kaydet
                  </button>
                </form>
                {isSelf ? (
                  <span aria-hidden="true" className="hidden w-9 sm:block" />
                ) : (
                  <DeleteUserButton
                    userId={profile.id}
                    label={profile.full_name || info?.email || "Bu kullanıcı"}
                    invitedOnly={!info?.lastSignIn}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
