import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, LogOut, ShieldAlert } from "lucide-react";
import { PanelNav } from "@/components/admin/panel-nav";
import { CopyButton } from "@/components/brand/copy-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ROLE_LABEL, requireSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Yönetim paneli", template: "%s · Yönetim paneli" },
  robots: { index: false, follow: false },
};

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { user, profile } = await requireSession("/yonetim");
  const role = profile?.role ?? null;

  // Menüdeki bekleyen iş rozetleri (mentörlük: eşleştirme bekleyen başvurular + mentör başvuruları)
  const badges: Record<string, number> = {};
  if (role === "admin" || role === "editor") {
    const supabase = createClient();
    const [{ count: requests }, { count: mentors }, { count: alumni }, { count: suggestions }] = await Promise.all([
      supabase.from("mentorship_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("mentors").select("profile_id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("alumni").select("profile_id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("glossary_suggestions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    ]);
    badges["/yonetim/mentorluk"] = (requests ?? 0) + (mentors ?? 0);
    badges["/yonetim/mezun-agi"] = alumni ?? 0;
    badges["/yonetim/sozluk"] = suggestions ?? 0;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-5">
            <Link href="/yonetim" className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
              <img src="/img/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
              <span className="hidden whitespace-nowrap text-sm font-semibold text-foreground 2xl:inline">Yönetim paneli</span>
            </Link>
            {role && <PanelNav role={role} badges={badges} />}
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/"
              className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:inline-flex"
            >
              Siteye dön
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <ThemeToggle />
            <div className="ml-1 flex items-center gap-2.5">
              <div className="hidden text-right leading-tight lg:block">
                <p className="max-w-[11rem] truncate text-xs font-medium text-foreground">{profile?.full_name || user.email}</p>
                <p className="text-[11px] text-muted-foreground">{role ? ROLE_LABEL[role] : "Rol yok"}</p>
              </div>
              <UserAvatar name={profile?.full_name || user.email || "?"} src={profile?.avatar_url} />
            </div>
            <form action={signOut}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Çıkış</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-12">
        {role ? (
          children
        ) : (
          <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center md:p-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="h-7 w-7" />
            </span>
            <h1 className="mt-6 font-serif text-2xl font-normal text-foreground">Panel erişimin henüz yok</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Giriş yaptın, ancak hesabına bir panel rolü atanmamış. Bir yöneticiden aşağıdaki bilgilerle yetki iste.
            </p>
            <Link href="/hesabim" className="mt-4 inline-flex text-sm font-medium text-brand-accent underline-offset-4 hover:underline">
              Mentörlük başvurun için Hesabım sayfasına git
            </Link>
            <dl className="mt-6 space-y-2 rounded-2xl border border-border bg-muted/40 p-4 text-left text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">E-posta</dt>
                <dd className="truncate font-medium text-foreground">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Kullanıcı kimliği</dt>
                <dd>
                  <CopyButton value={user.id} className="text-foreground" />
                </dd>
              </div>
            </dl>
          </div>
        )}
      </main>
    </div>
  );
}
