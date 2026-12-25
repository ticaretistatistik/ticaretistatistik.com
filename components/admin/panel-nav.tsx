"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowUpRight,
  Award,
  BookOpenText,
  CalendarDays,
  Construction,
  Contact,
  FileText,
  FolderKanban,
  GraduationCap,
  Handshake,
  IdCard,
  Mail,
  Menu,
  Ticket,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import type { AppRole } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { panelState } from "./panel-ready";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Görebilecek roller (boşsa tüm panel rolleri) */
  roles?: AppRole[];
}

const STAFF: AppRole[] = ["admin", "editor"];

const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "İçerik",
    items: [
      { href: "/yonetim/yazilar", label: "Yazılar", icon: FileText },
      { href: "/yonetim/projeler", label: "Projeler", icon: FolderKanban },
      { href: "/yonetim/etkinlikler", label: "Etkinlikler", icon: CalendarDays, roles: STAFF },
      { href: "/yonetim/sozluk", label: "Sözlük", icon: BookOpenText, roles: STAFF },
      { href: "/yonetim/bilet", label: "Duyuru bileti", icon: Ticket, roles: STAFF },
    ],
  },
  {
    label: "Topluluk",
    items: [
      { href: "/yonetim/uyeler", label: "Üyeler", icon: IdCard, roles: STAFF },
      { href: "/yonetim/mentorluk", label: "Mentörlük", icon: Handshake, roles: STAFF },
      { href: "/yonetim/mezun-agi", label: "Mezun ağı", icon: GraduationCap, roles: STAFF },
      { href: "/yonetim/belgeler", label: "Katılım belgeleri", icon: Award, roles: STAFF },
      { href: "/yonetim/e-posta", label: "E-posta", icon: Mail, roles: STAFF },
    ],
  },
  {
    label: "Yönetim",
    items: [
      { href: "/yonetim/kisiler", label: "Kişiler", icon: Contact, roles: STAFF },
      { href: "/yonetim/kullanicilar", label: "Kullanıcılar", icon: Users, roles: ["admin"] },
      { href: "/yonetim/bakim", label: "Bakım modu", icon: Construction, roles: ["admin"] },
    ],
  },
];

/** Adresin ait olduğu menü bölümü (yükleme ve hata ekranlarında başlık olarak kullanılır). */
export function panelSection(pathname: string) {
  for (const group of GROUPS) {
    const item = group.items.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
    if (item) return { group: group.label, label: item.label, icon: item.icon };
  }
  return null;
}

function visibleGroups(role: AppRole | null) {
  if (!role) return [];
  return GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => !item.roles || item.roles.includes(role)) })).filter(
    (group) => group.items.length > 0,
  );
}

function Brand() {
  return (
    <Link href="/yonetim" className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
      <img src="/img/icon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
      <span className="leading-tight">
        <span className="block text-sm font-semibold text-foreground">Yönetim paneli</span>
        <span className="block text-[11px] text-muted-foreground">İstatistik Topluluğu</span>
      </span>
    </Link>
  );
}

/** Kenar menünün içeriği: gruplu bağlantılar, siteye dönüş ve hesap alanı. */
function SidebarContent({ role, badges, account, pathname }: { role: AppRole | null; badges: Record<string, number>; account: ReactNode; pathname: string }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pb-4 pt-5">
        <Brand />
      </div>
      <nav aria-label="Panel" className="flex-1 overflow-y-auto px-3 pb-4">
        {visibleGroups(role).map((group) => (
          <div key={group.label} className="mt-4 first:mt-1">
            <p className="px-3 pb-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || pathname.startsWith(`${href}/`);
                const badge = badges[href] ?? 0;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent",
                        active ? "bg-brand-accent/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Icon className={cn("h-4 w-4 shrink-0", active && "text-brand-accent")} />
                      <span className="flex-1 truncate">{label}</span>
                      {badge > 0 && (
                        <span className="rounded-full bg-brand-accent px-1.5 py-px font-mono text-[10px] leading-4 text-brand-accent-foreground">
                          {badge}
                          <span className="sr-only"> bekleyen</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="space-y-3 border-t border-border p-3">
        <Link
          href="/"
          className="flex h-9 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <ArrowUpRight className="h-4 w-4" />
          Siteye dön
        </Link>
        {account}
      </div>
    </div>
  );
}

/**
 * Panel iskeleti: masaüstünde sabit kenar menü, mobil/tablette üst çubuk ve
 * soldan açılan menü çekmecesi (Radix Dialog: odak tuzağı, Esc ile kapanma).
 */
export function PanelShell({ role, badges = {}, account, children }: { role: AppRole | null; badges?: Record<string, number>; account: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const totalBadges = Object.values(badges).reduce((sum, count) => sum + count, 0);
  const current = panelSection(pathname);

  // Sayfa değişince çekmece kapansın
  useEffect(() => setOpen(false), [pathname]);

  // Panelin açıldığı an: menüden geçişlerdeki yükleme ekranları gecikmeli belirir (panel-ready.ts)
  useEffect(() => {
    panelState.readyAt = performance.now();
    return () => {
      panelState.readyAt = 0;
    };
  }, []);

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      {/* Masaüstü kenar menü */}
      <aside className="sticky top-0 hidden h-screen border-r border-border bg-card/40 lg:block">
        <SidebarContent role={role} badges={badges} account={account} pathname={pathname} />
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Mobil / tablet üst çubuk */}
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-xl lg:hidden">
          <Dialog.Root open={open} onOpenChange={setOpen}>
            <Dialog.Trigger asChild>
              <button
                type="button"
                aria-label="Menüyü aç"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                <Menu className="h-4 w-4" />
                {totalBadges > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-brand-accent ring-2 ring-background" />}
              </button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm data-[state=open]:animate-fade-in motion-reduce:animate-none" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-background shadow-2xl data-[state=open]:animate-[panel-in_200ms_ease-out] motion-reduce:animate-none"
              >
                <Dialog.Title className="sr-only">Panel menüsü</Dialog.Title>
                <Dialog.Close
                  aria-label="Menüyü kapat"
                  className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                >
                  <X className="h-4 w-4" />
                </Dialog.Close>
                <SidebarContent role={role} badges={badges} account={account} pathname={pathname} />
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <img src="/img/icon.svg" alt="" width={28} height={28} className="h-7 w-7 rounded-md" />
          <span className="truncate text-sm font-semibold text-foreground">{current?.label ?? "Yönetim paneli"}</span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 md:py-10 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
