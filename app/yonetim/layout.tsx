import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { Construction, LogOut, ShieldAlert } from "lucide-react";
import { PanelIntro } from "@/components/admin/panel-intro";
import { PanelBoot } from "@/components/admin/panel-loading";
import { PanelShell } from "@/components/admin/panel-nav";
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

/**
 * Oturum ve menü rozetleri sunucudan gelene kadar panel iskeleti akış hâlinde gösterilir:
 * sayfa yenilendiğinde tarayıcı boş beklemez, hemen açılış ekranını (PanelBoot) çizer.
 * Giriş yapmamış ziyaretçiyi proxy (proxy.ts) bu noktaya gelmeden giriş sayfasına yönlendirir.
 */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PanelIntro />
      <Suspense fallback={<PanelBoot />}>
        <PanelFrame>{children}</PanelFrame>
      </Suspense>
    </>
  );
}

async function PanelFrame({ children }: { children: ReactNode }) {
  const { user, profile } = await requireSession("/yonetim");
  const role = profile?.role ?? null;

  // Menüdeki bekleyen iş rozetleri (mentörlük: eşleştirme bekleyen başvurular + mentör başvuruları)
  const badges: Record<string, number> = {};
  let maintenanceOn = false;
  if (role === "admin" || role === "editor") {
    const supabase = await createClient();
    const [{ count: requests }, { count: mentors }, { count: alumni }, { count: suggestions }, { data: maintenance }, { count: members }] = await Promise.all([
      supabase.from("mentorship_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("mentors").select("profile_id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("alumni").select("profile_id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("glossary_suggestions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("site_maintenance").select("enabled").maybeSingle(),
      supabase.from("members").select("profile_id", { count: "exact", head: true }).eq("status", "pending"),
    ]);
    maintenanceOn = maintenance?.enabled ?? false;
    badges["/yonetim/uyeler"] = members ?? 0;
    badges["/yonetim/mentorluk"] = (requests ?? 0) + (mentors ?? 0);
    badges["/yonetim/mezun-agi"] = alumni ?? 0;
    badges["/yonetim/sozluk"] = suggestions ?? 0;
  }

  // Kenar menünün altındaki hesap alanı (sunucuda hazırlanır, menüye verilir)
  const account = (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background p-2">
      <UserAvatar name={profile?.full_name || user.email || "?"} src={profile?.avatar_url} />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-xs font-medium text-foreground">{profile?.full_name || user.email}</p>
        <p className="text-[11px] text-muted-foreground">{role ? ROLE_LABEL[role] : "Rol yok"}</p>
      </div>
      <ThemeToggle />
      <form action={signOut}>
        <button
          type="submit"
          aria-label="Çıkış yap"
          title="Çıkış yap"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </form>
    </div>
  );

  return (
    <PanelShell role={role} badges={badges} account={account}>
        {/* Ekip siteyi normal gördüğü için bakımın açık kaldığı burada hatırlatılır */}
        {maintenanceOn && (
          <p role="status" className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
            <Construction className="h-4 w-4 shrink-0" />
            <span className="flex-1">Site bakım modunda; ziyaretçiler bakım sayfasını görüyor.</span>
            {role === "admin" && (
              <Link href="/yonetim/bakim" className="font-semibold underline underline-offset-4">
                Bakım ayarları
              </Link>
            )}
          </p>
        )}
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
    </PanelShell>
  );
}
