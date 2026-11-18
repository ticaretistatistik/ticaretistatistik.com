"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ComponentType } from "react";
import {
  ArrowUpRight,
  BookOpen,
  BookText,
  Calculator,
  CalendarDays,
  ChevronDown,
  FileText,
  FolderArchive,
  FolderKanban,
  Github,
  GraduationCap,
  Handshake,
  IdCard,
  Instagram,
  Menu,
  Network,
  Palette,
  QrCode,
  Search,
  Sigma,
  Users,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { ThemeToggle } from "./theme-toggle";

type Icon = ComponentType<{ className?: string }>;

interface NavItem {
  label: string;
  href: string;
  icon: Icon;
  description?: string;
  external?: boolean;
}

const primaryLinks: NavItem[] = [
  { label: "Etkinlikler", href: "/etkinlikler", icon: CalendarDays },
  { label: "Blog", href: "/blog", icon: BookOpen },
  { label: "Projeler", href: "/projeler", icon: FolderKanban },
  { label: "Sözlük", href: "/sozluk", icon: BookText },
  { label: "Ekibimiz", href: "/ekibimiz", icon: Users },
];

const resourceLinks: NavItem[] = [
  { label: "Dokümanlar", href: "/docs", icon: FileText, description: "Python, R, SPSS ve daha fazlası" },
  { label: "Arşiv", href: "/arsiv", icon: FolderArchive, description: "Geçmiş etkinliklerden kayıtlar" },
  {
    label: "Ders Programı",
    href: "https://istanbulticaretuniversitesi.edupage.org/timetable/",
    icon: CalendarDays,
    description: "Güncel haftalık ders programı",
    external: true,
  },
  {
    label: "Not Hesaplama",
    href: "https://hesapla.ticaretistatistik.com",
    icon: Calculator,
    description: "Final notu ve AGNO hesabı",
    external: true,
  },
  { label: "İstatistik Araçları", href: "/araclar", icon: Sigma, description: "Tanımlayıcı istatistik, normal dağılım, z ve t testi" },
  { label: "QR Kod Oluşturucu", href: "/araclar/qr-kod-olusturucu", icon: QrCode, description: "Logolu QR kod; PNG ya da SVG indir" },
  { label: "Üyelik Kartı", href: "/uyelik", icon: IdCard, description: "Topluluğa üye ol, dijital kartını al" },
  { label: "Mezun ve Sektör Ağı", href: "/mezun-agi", icon: Network, description: "Mezun rehberi, staj ve iş ilanları" },
  { label: "Mentörlük Programı", href: "/mentorluk", icon: Handshake, description: "Mentör bul, mentör ol, başvurunu takip et" },
  { label: "Marka Kimliği", href: "/marka-kimligi", icon: Palette, description: "Logo, renkler ve indirilebilir marka dosyaları" },
];

const curriculumLinks: NavItem[] = [
  { label: "2025-2026", href: "https://ticaret.edu.tr/istatistik/wp-content/uploads/sites/30/2025/10/2025-2026-Istatistik-Bolumu-Mufredat.pdf" },
  { label: "2024-2025", href: "https://ticaret.edu.tr/istatistik/wp-content/uploads/sites/30/2024/10/2024-2025-Istatistik-Mufredat.pdf" },
  { label: "2023-2024", href: "https://ticaret.edu.tr/istatistik/wp-content/uploads/sites/30/2023/09/Istatislik.pdf" },
  { label: "2022-2023", href: "https://ticaret.edu.tr/istatistik/wp-content/uploads/sites/30/2022/09/2022-2023_Istatistik_Mufredati.pdf" },
  { label: "2021-2022", href: "https://ticaret.edu.tr/istatistik/wp-content/uploads/sites/30/2022/01/2021-2022_ISTATISTIK_Mufredat.pdf" },
].map((item) => ({ ...item, icon: GraduationCap, description: "Müfredat (PDF)", external: true }));

const socialLinks = [
  { label: "Instagram", href: "https://instagram.com/istatistikticaret", icon: Instagram },
  { label: "GitHub", href: "https://github.com/ticaretistatistik", icon: Github },
];

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function openSearch() {
  window.dispatchEvent(new Event("open-search"));
}

function MenuLink({ item, onNavigate, compact }: { item: NavItem; onNavigate?: () => void; compact?: boolean }) {
  const Icon = item.icon;
  const className = cn(
    "group/item flex items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-muted",
    focusRing,
  );
  const body = (
    <>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors group-hover/item:border-brand-accent/50 group-hover/item:text-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          {item.label}
          {item.external && <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />}
        </span>
        {item.description && !compact && (
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.description}</span>
        )}
      </span>
      {item.external && <span className="sr-only">(yeni sekmede açılır)</span>}
    </>
  );

  return item.external ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className={className} onClick={onNavigate}>
      {body}
    </a>
  ) : (
    <Link href={item.href} className={className} onClick={onNavigate}>
      {body}
    </Link>
  );
}

function NavDropdown({ label, items, active, wide }: { label: string; items: NavItem[]; active?: boolean; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const openedByHover = useRef(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        wrapperRef.current?.querySelector("button")?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        openedByHover.current = true;
        setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        openedByHover.current = false;
        setOpen(false);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          // Fareyle üzerine gelince zaten açıldıysa ilk tıklama menüyü kapatmasın.
          if (openedByHover.current) {
            openedByHover.current = false;
            return;
          }
          setOpen((value) => !value);
        }}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-full px-3.5 text-sm font-medium transition-colors",
          active || open ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
          focusRing,
        )}
      >
        {label}
        <ChevronDown
          className={cn("h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
        />
      </button>

      <div
        id={panelId}
        className={cn(
          "absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <div
          className={cn(
            "rounded-2xl border border-border bg-card/95 p-2 shadow-2xl shadow-black/10 backdrop-blur-xl dark:shadow-black/60",
            wide ? "grid w-[34rem] grid-cols-2 gap-1" : "flex w-64 flex-col gap-0.5",
          )}
        >
          {items.map((item, index) => {
            const spansRow = wide && items.length % 2 === 1 && index === items.length - 1;
            return (
              <div key={item.href} className={cn(spansRow && "col-span-2 mt-1 border-t border-border pt-1")}>
                <MenuLink item={item} compact={!wide} />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const closeMobile = () => setMobileOpen(false);
  const floating = scrolled || mobileOpen;

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div
        className={cn(
          "mx-auto flex w-full items-center justify-between gap-3 border transition-[max-width,width,margin,padding,height,background-color,border-color,box-shadow,border-radius] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          floating
            ? "mt-3 h-14 w-[calc(100%-1.5rem)] max-w-6xl rounded-full border-border bg-background/75 pl-4 pr-2 shadow-lg shadow-black/[0.06] backdrop-blur-xl supports-[backdrop-filter]:bg-background/60 dark:shadow-black/50"
            : "mt-0 h-16 max-w-7xl rounded-none border-transparent px-4 sm:px-6 lg:px-8",
        )}
      >
        <div className="flex items-center gap-6">
          <Link
            href="/"
            aria-label="İstatistik Ticaret — Ana sayfa"
            className={cn("flex shrink-0 items-center rounded-lg", focusRing)}
            onClick={closeMobile}
          >
            <img src="/img/logo-lacivert.png" alt="" width={602} height={273} className="h-10 w-auto dark:hidden" />
            <img src="/img/logo-beyaz.png" alt="" width={602} height={273} className="hidden h-10 w-auto dark:block" />
          </Link>

          <nav aria-label="Ana menü" className="hidden items-center gap-0.5 lg:flex">
            {primaryLinks.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium transition-colors",
                    active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                    focusRing,
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <NavDropdown
              label="Kaynaklar"
              items={resourceLinks}
              wide
              active={resourceLinks.some((item) => !item.external && isActive(pathname, item.href))}
            />
            <NavDropdown label="Müfredatlar" items={curriculumLinks} />
          </nav>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            className={cn(
              "hidden h-9 items-center gap-2 rounded-full border border-border bg-muted/60 pl-3 pr-1.5 text-sm text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground sm:inline-flex",
              focusRing,
            )}
          >
            <Search className="h-4 w-4" />
            <span className="hidden xl:inline">Sitede ara</span>
            <kbd className="pointer-events-none ml-1 hidden h-6 select-none items-center rounded-full border border-border bg-background px-2 font-mono text-[10px] font-medium sm:inline-flex">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={openSearch}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:hidden",
              focusRing,
            )}
          >
            <Search className="h-[18px] w-[18px]" />
            <span className="sr-only">Sitede ara</span>
          </button>

          <ThemeToggle />

          {socialLinks.map(({ label, href, icon: Icon }) => (
            <a
              key={href}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground xl:inline-flex",
                focusRing,
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="sr-only">{label} (yeni sekmede açılır)</span>
            </a>
          ))}

          <button
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((value) => !value)}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted lg:hidden",
              focusRing,
            )}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            <span className="sr-only">{mobileOpen ? "Menüyü kapat" : "Menüyü aç"}</span>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-menu"
          className="mx-3 mt-2 max-h-[calc(100dvh-5.5rem)] animate-fade-up overflow-y-auto rounded-3xl border border-border bg-card/95 p-3 shadow-2xl shadow-black/10 backdrop-blur-xl [animation-duration:300ms] lg:hidden dark:shadow-black/60"
        >
          <nav aria-label="Mobil menü" className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2">
              {primaryLinks.map(({ label, href, icon: Icon }) => {
                const active = isActive(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={closeMobile}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-col gap-3 rounded-2xl border p-3.5 text-sm font-medium transition-colors",
                      active ? "border-brand-accent/60 bg-brand-accent/10 text-foreground" : "border-border bg-background hover:bg-muted",
                      focusRing,
                    )}
                  >
                    <Icon className="h-5 w-5 text-muted-foreground" />
                    {label}
                  </Link>
                );
              })}
            </div>

            <div>
              <p className="mb-1 px-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Kaynaklar</p>
              {resourceLinks.map((item) => (
                <MenuLink key={item.href} item={item} onNavigate={closeMobile} />
              ))}
            </div>

            <div>
              <p className="mb-1 px-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Müfredatlar</p>
              <div className="grid grid-cols-2 gap-1">
                {curriculumLinks.map((item) => (
                  <MenuLink key={item.href} item={item} onNavigate={closeMobile} compact />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-border px-1 pt-3">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={href}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-border text-sm font-medium text-foreground transition-colors hover:bg-muted",
                    focusRing,
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              ))}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
