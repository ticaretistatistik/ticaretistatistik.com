import Link from "next/link";
import { ArrowUpRight, Github, Heart, Instagram, Mail, MapPin } from "lucide-react";
import { CookieSettingsButton } from "@/components/analytics/cookie-settings-button";
import { GA_ID } from "@/lib/analytics";
import { LEGAL_PAGES } from "@/lib/legal";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const columns = [
  {
    title: "Topluluk",
    links: [
      { label: "Yaklaşan etkinlikler", href: "/etkinlikler" },
      { label: "Geçmiş etkinlikler", href: "/arsiv" },
      { label: "Blog yazıları", href: "/blog" },
      { label: "Projeler ve anketler", href: "/projeler" },
      { label: "Üyelik kartı", href: "/uyelik" },
      { label: "Mezun ve sektör ağı", href: "/mezun-agi" },
      { label: "Yönetim kurulu", href: "/ekibimiz" },
    ],
  },
  {
    title: "Kaynaklar",
    links: [
      { label: "Eğitim dokümanları", href: "/docs" },
      { label: "İstatistik sözlüğü", href: "/sozluk" },
      { label: "Marka kimliği", href: "/marka-kimligi" },
      { label: "Not hesaplayıcı", href: "https://hesapla.ticaretistatistik.com", external: true },
      { label: "İstatistik araçları", href: "/araclar" },
      { label: "QR kod oluşturucu", href: "/araclar/qr-kod-olusturucu" },
      { label: "Üniversite web sitesi", href: "https://ticaret.edu.tr", external: true },
      { label: "İstatistik bölümü", href: "https://ticaret.edu.tr/istatistik", external: true },
    ],
  },
];

const socials = [
  { label: "Instagram", href: "https://instagram.com/istatistikticaret", icon: Instagram },
  { label: "GitHub", href: "https://github.com/ticaretistatistik", icon: Github },
  { label: "E-posta", href: "mailto:ticaretstat@gmail.com", icon: Mail },
];

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-border bg-card/40">
      <div className="container-custom relative z-10 pb-6 pt-16 md:pb-10 md:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <Link href="/" aria-label="İstatistik Ticaret — Ana sayfa" className={`inline-flex rounded-xl ${focusRing}`}>
              <img src="/img/logo-lacivert.png" alt="" width={602} height={273} className="h-14 w-auto dark:hidden" />
              <img src="/img/logo-beyaz.png" alt="" width={602} height={273} className="hidden h-14 w-auto dark:block" />
            </Link>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-muted-foreground">
              İstanbul Ticaret Üniversitesi İstatistik Bölümü öğrencileri tarafından kurulan, veri bilimi ve istatistik
              alanında değer üreten öğrenci topluluğu.
            </p>
            <div className="mt-6 flex items-center gap-2">
              {socials.map(({ label, href, icon: Icon }) => {
                const external = href.startsWith("http");
                return (
                  <a
                    key={href}
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-brand-accent hover:bg-brand-accent hover:text-brand-accent-foreground ${focusRing}`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="sr-only">
                      {label}
                      {external && " (yeni sekmede açılır)"}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>

          {columns.map((column) => (
            <div key={column.title} className="md:col-span-2">
              <h3 className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-muted-foreground">
                {column.title}
              </h3>
              <ul className="mt-5 space-y-3 text-sm">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {"external" in link && link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`group inline-flex items-center gap-1 rounded text-foreground/80 transition-colors hover:text-foreground ${focusRing}`}
                      >
                        {link.label}
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                        <span className="sr-only">(yeni sekmede açılır)</span>
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className={`rounded text-foreground/80 transition-colors hover:text-foreground ${focusRing}`}
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-span-2 md:col-span-3">
            <h3 className="font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-muted-foreground">İletişim</h3>
            <ul className="mt-5 space-y-4 text-sm text-foreground/80">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span>Sütlüce Yerleşkesi, İmrahor Cd. No:90, 34445 Beyoğlu/İstanbul</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                <a href="mailto:ticaretstat@gmail.com" className={`rounded transition-colors hover:text-foreground ${focusRing}`}>
                  ticaretstat@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Dev yazı: düz dolgu + ince kontur, alt kısmı aşağıdaki çizgide kesilir */}
      <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden pt-6">
        <div className="relative translate-y-[16%] whitespace-nowrap text-center font-sans text-[19.5vw] font-extrabold leading-[0.8] tracking-[-0.055em]">
          <span className="footer-wordmark">istatistik</span>
          {/* Parlama katmanı: aynı yazı, yalnızca harflerin içinde kayan ışık bandı */}
          <span className="footer-wordmark-shine absolute inset-0 block">istatistik</span>
        </div>
      </div>

      <div className="relative z-10 border-t border-border">
        <div className="container-custom flex flex-col gap-3 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-5">
            <p>© {new Date().getFullYear()} İstanbul Ticaret Üniversitesi İstatistik Topluluğu.</p>
            <nav aria-label="Yasal" className="flex flex-wrap gap-x-4 gap-y-1">
              {LEGAL_PAGES.map((page) => (
                <Link key={page.href} href={page.href} className={`rounded transition-colors hover:text-foreground ${focusRing}`}>
                  {page.label}
                </Link>
              ))}
              {GA_ID && <CookieSettingsButton className={`rounded transition-colors hover:text-foreground ${focusRing}`} />}
            </nav>
          </div>
          <p className="group/made flex flex-wrap items-center gap-x-1.5 gap-y-1">
            <Heart
              aria-hidden="true"
              className="h-4 w-4 fill-rose-500 text-rose-500 group-hover/made:animate-heartbeat motion-reduce:animate-none"
            />
            <span>
              <span className="sr-only">Sevgi</span> ile yapıldı:
            </span>
            <a
              href="https://yigit433.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className={`rounded font-medium text-foreground transition-colors hover:text-brand-accent ${focusRing}`}
            >
              Yiğit Efe Avcı
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
            <span aria-hidden="true">&amp;</span>
            <span className="sr-only">ve</span>
            <a
              href="https://github.com/ticaretistatistik"
              target="_blank"
              rel="noopener noreferrer"
              className={`rounded font-medium text-foreground transition-colors hover:text-brand-accent ${focusRing}`}
            >
              Veri ve Gelişim Birimi
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
