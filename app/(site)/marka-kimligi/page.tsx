import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { statSync } from "fs";
import { join } from "path";
import { ArrowDown, CalendarDays, Check, Download, FileArchive, FileImage, MapPin, X } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { CopyButton } from "@/components/brand/copy-button";
import { Eyebrow, SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Marka Kimliği",
  description: "İstatistik Topluluğu logosu, renkleri, tipografisi, kullanım kuralları ve indirilebilir marka dosyaları.",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/* Sabit marka renkleri — rehber, temadan bağımsız gerçek renkleri gösterir. */
const NAVY = "#1F274B";
const PAPER = "#F8F9FC";
const LOGO_RATIO = 602 / 273;

const sections = [
  { id: "logo", label: "Logo" },
  { id: "ikon", label: "İkon" },
  { id: "renkler", label: "Renkler" },
  { id: "tipografi", label: "Tipografi" },
  { id: "kullanim", label: "Kullanım" },
  { id: "uygulamalar", label: "Uygulamalar" },
  { id: "indir", label: "İndir" },
];

interface Swatch {
  name: string;
  role: string;
  hex: string;
  rgb: string;
  hsl: string;
  text: string;
}

const brandColors: Swatch[] = [
  { name: "Lacivert", role: "Ana renk · logo, butonlar, başlıklar", hex: "#1F274B", rgb: "31, 39, 75", hsl: "229° 41% 21%", text: "#FFFFFF" },
  { name: "Orta lacivert", role: "Üzerine gelme durumları, ikincil vurgu", hex: "#364BA1", rgb: "54, 75, 161", hsl: "228° 50% 42%", text: "#FFFFFF" },
  { name: "Açık lacivert", role: "Koyu zeminde vurgu, ışımalar", hex: "#94A6F0", rgb: "148, 166, 240", hsl: "228° 75% 76%", text: NAVY },
  { name: "Buz", role: "Yumuşak zeminler, vurgu alanları", hex: "#E1E6FA", rgb: "225, 230, 250", hsl: "228° 70% 93%", text: NAVY },
];

const neutralColors: Swatch[] = [
  { name: "Mürekkep", role: "Gövde metni", hex: "#13182A", rgb: "19, 24, 42", hsl: "229° 38% 12%", text: "#FFFFFF" },
  { name: "Gece", role: "Koyu tema zemini", hex: "#0A0C15", rgb: "10, 12, 21", hsl: "230° 35% 6%", text: "#FFFFFF" },
  { name: "Kâğıt", role: "Açık tema zemini", hex: "#F8F9FC", rgb: "248, 249, 252", hsl: "228° 33% 98%", text: NAVY },
  { name: "Beyaz", role: "Kartlar, lacivert üstü yazı", hex: "#FFFFFF", rgb: "255, 255, 255", hsl: "0° 0% 100%", text: NAVY },
];

/* WCAG 2.1 kontrast oranları (hesaplanmış). AA: ≥4,5 · AAA: ≥7 */
const contrastPairs = [
  { fg: "#FFFFFF", bg: "#1F274B", ratio: "14,5", level: "AAA" },
  { fg: "#1F274B", bg: "#E1E6FA", ratio: "11,7", level: "AAA" },
  { fg: "#94A6F0", bg: "#0A0C15", ratio: "8,3", level: "AAA" },
  { fg: "#FFFFFF", bg: "#364BA1", ratio: "7,8", level: "AAA" },
  { fg: "#1F274B", bg: "#94A6F0", ratio: "6,2", level: "AA" },
];

const typeScale = [
  { name: "Başlık 1", spec: "Fraunces · Regular · 56–84 px · satır 1,02", sample: "Veriyi merak eden", className: "font-serif text-5xl leading-[1.02] tracking-[-0.02em] md:text-6xl" },
  { name: "Başlık 2", spec: "Fraunces · Regular · 30–44 px · satır 1,1", sample: "Yaklaşan etkinlikler", className: "font-serif text-3xl leading-[1.1] md:text-[2.5rem]" },
  { name: "Başlık 3", spec: "Inter · Semibold · 18–20 px", sample: "Eğitim ve atölyeler", className: "font-sans text-xl font-semibold" },
  { name: "Gövde", spec: "Inter · Regular · 16–18 px · satır 1,6", sample: "Derste öğrendiğimiz teoriyi sahada görmek için bir araya geliyoruz.", className: "font-sans text-lg leading-relaxed" },
  { name: "Etiket", spec: "Monospace · 11 px · büyük harf · aralık %16", sample: "Etkinlik duyurusu", className: "font-mono text-[11px] uppercase tracking-[0.16em]" },
];

const downloads = [
  { name: "Logo — lacivert", note: "Şeffaf zemin · açık renkli yüzeyler için", file: "/img/logo-lacivert.png", format: "PNG · 602×273" },
  { name: "Logo — beyaz", note: "Şeffaf zemin · koyu renkli yüzeyler için", file: "/img/logo-beyaz.png", format: "PNG · 602×273" },
  { name: "Logo — lacivert, orijinal", note: "Beyaz zeminli resmi dosya", file: "/img/brand/logo-lacivert-orijinal.jpg", format: "JPG · 618×619" },
  { name: "Logo — beyaz, orijinal", note: "Lacivert zeminli resmi dosya", file: "/img/brand/logo-beyaz-orijinal.jpg", format: "JPG · 618×617" },
  { name: "Uygulama ikonu", note: "Profil fotoğrafı, uygulama ve sunum ikonu", file: "/img/brand/icon-app.svg", format: "SVG · vektör" },
  { name: "Uygulama ikonu", note: "Profil fotoğrafı için yüksek çözünürlük", file: "/img/brand/icon-512.png", format: "PNG · 512×512" },
  { name: "Favicon", note: "Tarayıcı sekmesi için kalın çizimli sürüm", file: "/img/icon.svg", format: "SVG · vektör" },
  { name: "Favicon", note: "16, 32 ve 48 px boyutları tek dosyada", file: "/favicon.ico", format: "ICO" },
];

const KIT = "/img/brand/istatistik-ticaret-marka-kiti.zip";

function fileSize(publicPath: string) {
  try {
    const bytes = statSync(join(process.cwd(), "public", publicPath)).size;
    return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */

function Logo({ variant, height, className, style }: { variant: "lacivert" | "beyaz"; height: number; className?: string; style?: CSSProperties }) {
  return (
    <img
      src={`/img/logo-${variant}.png`}
      alt=""
      width={Math.round(height * LOGO_RATIO)}
      height={height}
      style={{ height, width: "auto", ...style }}
      className={className}
    />
  );
}

/** Logoyu maske olarak kullanıp istenen renge boyar (yanlış kullanım örneği için). */
function TintedLogo({ color, height }: { color: string; height: number }) {
  const mask = "url(/img/logo-lacivert.png) center / contain no-repeat";
  return <div style={{ height, width: height * LOGO_RATIO, background: color, mask, WebkitMask: mask }} />;
}

function Section({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("scroll-mt-24 border-t border-border", className)}>
      <div className="container-custom py-20 md:py-28">{children}</div>
    </section>
  );
}

function UsageCard({ ok, title, children, surface, className }: { ok: boolean; title: string; children: ReactNode; surface?: CSSProperties; className?: string }) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className={cn("relative flex h-40 items-center justify-center overflow-hidden", className)} style={surface}>
        {children}
        <span
          className={cn(
            "absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-white shadow-sm",
            ok ? "bg-emerald-600" : "bg-rose-600",
          )}
        >
          {ok ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
        </span>
      </div>
      <figcaption className="flex items-center gap-2 border-t border-border px-4 py-3 text-sm font-medium text-foreground">
        <span className="sr-only">{ok ? "Doğru:" : "Yanlış:"}</span>
        {title}
      </figcaption>
    </figure>
  );
}

function SwatchCard({ swatch, large }: { swatch: Swatch; large?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div
        className={cn("flex flex-col justify-between p-5", large ? "h-48" : "h-32")}
        style={{ background: swatch.hex, color: swatch.text }}
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] opacity-75">{swatch.role}</span>
        <span className={cn("font-serif", large ? "text-3xl" : "text-2xl")}>{swatch.name}</span>
      </div>
      <div className="flex flex-col items-start gap-1.5 p-4 text-muted-foreground">
        <CopyButton value={swatch.hex} label="HEX" className="text-foreground hover:text-brand-accent" />
        <CopyButton value={`rgb(${swatch.rgb})`} label="RGB" className="hover:text-foreground" />
        <CopyButton value={swatch.hsl} label="HSL" className="hover:text-foreground" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export default function BrandPage() {
  const kitSize = fileSize(KIT);

  return (
    <div className="flex flex-col bg-background">
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-70 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/30 blur-[140px] dark:bg-brand-tint/[0.08]"
        />

        <div className="container-custom grid grid-cols-1 items-center gap-12 pb-16 pt-12 md:pb-20 md:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Eyebrow className="animate-fade-up">Kurumsal kimlik · Sürüm 1.0</Eyebrow>
            <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              Marka kimliği
            </h1>
            <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
              İstatistik Topluluğu&apos;nun logosu, renkleri ve yazı karakterleri. Afiş, sunum, sosyal medya gönderisi ya da
              web sayfası hazırlarken bu sayfadaki kuralları ve dosyaları kullanın.
            </p>
            <div className="mt-9 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
              <a
                href={KIT}
                download
                className={cn(
                  "group inline-flex h-12 items-center gap-3 rounded-full bg-brand-accent pl-6 pr-1.5 text-sm font-medium text-brand-accent-foreground shadow-lg shadow-brand-navy/20 transition-colors hover:bg-brand-mid dark:hover:bg-brand-light",
                  focusRing,
                )}
              >
                Marka kitini indir
                {kitSize && <span className="font-mono text-xs opacity-70">ZIP · {kitSize}</span>}
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 dark:bg-brand-navy/15">
                  <Download className="h-4 w-4" />
                </span>
              </a>
              <a
                href="#renkler"
                className={cn(
                  "inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card/70 px-6 text-sm font-medium text-foreground backdrop-blur transition-colors hover:border-foreground/20 hover:bg-muted",
                  focusRing,
                )}
              >
                Renk paleti
                <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="animate-fade-up [animation-delay:200ms] lg:col-span-6">
            <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-border shadow-2xl shadow-black/[0.06] dark:shadow-black/60 sm:grid-cols-2">
              <div className="flex aspect-[4/3] items-center justify-center p-8" style={{ background: PAPER }}>
                <Logo variant="lacivert" height={84} className="max-w-full" />
              </div>
              <div className="flex aspect-[4/3] items-center justify-center bg-brand-navy p-8">
                <Logo variant="beyaz" height={84} className="max-w-full" />
              </div>
            </div>
          </div>
        </div>

        <nav aria-label="Sayfa bölümleri" className="container-custom pb-14">
          <ul className="flex flex-wrap gap-2">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground",
                    focusRing,
                  )}
                >
                  <span className="font-mono text-[11px] opacity-60">{String(index + 1).padStart(2, "0")}</span>
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      {/* 01 LOGO */}
      <Section id="logo">
        <SectionHeading
          eyebrow="01 · Logo"
          title="Logo"
          description="Logo, bir işaret ve iki satırlık küçük harfli yazıdan oluşur. İkisi her zaman birlikte, aşağıdaki iki renk sürümünden biriyle kullanılır."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {[
            { variant: "lacivert" as const, title: "Lacivert logo", text: "Beyaz ve açık renkli zeminlerde varsayılan sürüm.", bg: PAPER, dark: false },
            { variant: "beyaz" as const, title: "Beyaz logo", text: "Lacivert, koyu ve fotoğraflı zeminlerde kullanılır.", bg: NAVY, dark: true },
          ].map((item) => (
            <figure key={item.variant} className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex h-64 items-center justify-center p-10 md:h-80" style={{ background: item.bg }}>
                <Logo variant={item.variant} height={110} className="max-w-full" />
              </div>
              <figcaption className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-5">
                <div>
                  <p className="font-semibold text-foreground">{item.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                </div>
                <a
                  href={`/img/logo-${item.variant}.png`}
                  download
                  className={cn(
                    "inline-flex h-9 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium text-foreground transition-colors hover:border-brand-accent hover:bg-brand-accent hover:text-brand-accent-foreground",
                    focusRing,
                  )}
                >
                  <Download className="h-4 w-4" />
                  PNG
                </a>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:mt-5 md:grid-cols-3 md:gap-5">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-7">
            <div className="mx-auto w-36">
              <BrandMark disc={NAVY} line="#FFFFFF" title="Logo işareti" className="dark:hidden" />
              <BrandMark disc="#94A6F0" line="#0A0C15" title="Logo işareti" className="hidden dark:block" />
            </div>
            <h3 className="mt-6 font-semibold text-foreground">İşaret</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Sağ alt çeyreği kesik bir daire — dilimi alınmış bir pasta grafiği — ve içinden geçen, beş düğümlü yükselen
              bir çizgi grafiği.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 md:p-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">Güvenli alan</p>
            <div
              className="mx-auto mt-5 w-fit p-[22px]"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(135deg, hsl(var(--brand-tint) / 0.35) 0 1px, transparent 1px 7px)",
                outline: "1px dashed hsl(var(--brand-tint))",
              }}
            >
              <div className="bg-card">
                <Logo variant="lacivert" height={88} className="dark:hidden" />
                <Logo variant="beyaz" height={88} className="hidden dark:block" />
              </div>
            </div>
            <h3 className="mt-6 font-semibold text-foreground">Çevresinde boşluk bırakın</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Logonun dört yanında en az logo yüksekliğinin ¼&apos;ü kadar (taralı alan) boşluk olmalı. Bu alana yazı,
              görsel ya da başka logo girmez.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 md:p-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">En küçük boyut</p>
            <div className="mt-5 flex h-[132px] items-end justify-center gap-8">
              <div className="flex flex-col items-center gap-2">
                <Logo variant="lacivert" height={32} className="dark:hidden" />
                <Logo variant="beyaz" height={32} className="hidden dark:block" />
                <span className="font-mono text-[11px] text-muted-foreground">32 px</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <img src="/img/icon.svg" alt="" width={20} height={20} className="h-5 w-5" />
                <span className="font-mono text-[11px] text-muted-foreground">İkon 16 px</span>
              </div>
            </div>
            <h3 className="mt-6 font-semibold text-foreground">Okunur kalsın</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Ekranda logo 32 px, baskıda 12 mm yükseklikten küçük kullanılmaz. Daha küçük alanlarda kare ikonu kullanın.
            </p>
          </div>
        </div>
      </Section>

      {/* 02 İKON */}
      <Section id="ikon" className="bg-card/40">
        <SectionHeading
          eyebrow="02 · İkon"
          title="Kare ikon"
          description="Yazının sığmadığı yerler için logodaki işaretten türetilmiş kare ikon: sosyal medya profil fotoğrafı, tarayıcı sekmesi ve telefon ana ekranı."
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:gap-5">
          <div className="flex flex-col items-center justify-center gap-8 rounded-2xl border border-border bg-card p-8 sm:flex-row lg:col-span-3">
            <img src="/img/brand/icon-app.svg" alt="İstatistik Ticaret uygulama ikonu" width={192} height={192} className="h-48 w-48 rounded-[22%] shadow-2xl shadow-brand-navy/30" />
            <div className="flex items-end gap-5">
              {[96, 64, 40, 32, 16].map((size) => (
                <div key={size} className="flex flex-col items-center gap-2">
                  <img
                    src={size <= 32 ? "/img/icon.svg" : "/img/brand/icon-app.svg"}
                    alt=""
                    width={size}
                    height={size}
                    style={{ width: size, height: size }}
                  />
                  <span className="font-mono text-[11px] text-muted-foreground">{size}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-2 lg:grid-cols-1 lg:gap-5">
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">48 px ve üstü</p>
              <h3 className="mt-3 font-semibold text-foreground">Uygulama ikonu</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Logodaki oranlar birebir korunur; uç düğümler dairenin kenarına oturur. Profil fotoğrafı ve uygulama ikonu
                için.
              </p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">16–32 px</p>
              <h3 className="mt-3 font-semibold text-foreground">Favicon</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Küçük boyutta ince halkalar kaybolduğu için çizgi kalınlaştırılır, düğümler doldurulur. Yalnızca tarayıcı
                sekmesinde kullanılır.
              </p>
            </div>
          </div>
        </div>
      </Section>

      {/* 03 RENKLER */}
      <Section id="renkler">
        <SectionHeading
          eyebrow="03 · Renkler"
          title="Renk paleti"
          description="Ana renk logodaki laciverttir; diğer tonlar ondan türetilmiştir. Değerleri kopyalamak için üzerine tıklayın."
        />

        <h3 className="mb-4 text-sm font-semibold text-foreground">Marka renkleri</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {brandColors.map((swatch) => (
            <SwatchCard key={swatch.hex} swatch={swatch} large />
          ))}
        </div>

        <h3 className="mb-4 mt-12 text-sm font-semibold text-foreground">Nötr renkler</h3>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {neutralColors.map((swatch) => (
            <SwatchCard key={swatch.hex} swatch={swatch} />
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          <div className="rounded-2xl border border-border bg-card p-6 md:p-7">
            <h3 className="font-semibold text-foreground">Önerilen denge</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Geniş açık yüzeyler, güçlü lacivert vurgular ve az miktarda açık ton. Lacivert yazıya ve önemli öğelere
              ayrılır; açık lacivert hiçbir zaman açık zeminde metin rengi olarak kullanılmaz.
            </p>
            <div className="mt-6 flex h-14 overflow-hidden rounded-xl border border-border">
              <div className="flex items-end p-2.5 font-mono text-[11px]" style={{ width: "60%", background: PAPER, color: NAVY }}>Kâğıt · %60</div>
              <div className="flex items-end p-2.5 font-mono text-[11px] text-white" style={{ width: "30%", background: NAVY }}>Lacivert · %30</div>
              <div className="flex items-end p-2.5 font-mono text-[11px]" style={{ width: "10%", background: "#94A6F0", color: NAVY }}>%10</div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 md:p-7">
            <h3 className="font-semibold text-foreground">Erişilebilir eşleşmeler</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              WCAG 2.1 kontrast oranları. Metin için en az AA (4,5:1) sağlayan eşleşmeleri kullanın.
            </p>
            <ul className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {contrastPairs.map((pair) => (
                <li key={`${pair.fg}-${pair.bg}`} className="flex items-center gap-3 rounded-xl border border-border p-2 pr-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-serif text-lg"
                    style={{ background: pair.bg, color: pair.fg }}
                  >
                    Aa
                  </span>
                  <span className="min-w-0 flex-1 font-mono text-[11px] leading-tight text-muted-foreground">
                    {pair.fg} / {pair.bg}
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-semibold text-foreground">{pair.ratio}:1</span>
                    <span className="block font-mono text-[10px] text-muted-foreground">{pair.level}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Baskı işlerinde CMYK değerini, matbaanın renk profiliyle prova baskı alarak belirleyin.
        </p>
      </Section>

      {/* 04 TİPOGRAFİ */}
      <Section id="tipografi" className="bg-card/40">
        <SectionHeading
          eyebrow="04 · Tipografi"
          title="Yazı karakterleri"
          description="Başlıklarda karakterli bir serif, metinlerde sade bir sans-serif. Etiket ve verilerde eşit aralıklı yazı."
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {[
            { family: "Fraunces", use: "Başlıklar ve öne çıkan ifadeler", weights: "Regular · Italic", className: "font-serif", glyph: "Aa", href: "https://fonts.google.com/specimen/Fraunces" },
            { family: "Inter", use: "Gövde metni ve arayüz", weights: "Regular · Medium · Semibold", className: "font-sans font-medium", glyph: "Aa", href: "https://fonts.google.com/specimen/Inter" },
            { family: "Monospace", use: "Etiketler, kod ve veriler", weights: "Sistem yazı tipi", className: "font-mono", glyph: "Aa", href: null },
          ].map((font) => (
            <div key={font.family} className="flex flex-col rounded-2xl border border-border bg-card p-6 md:p-7">
              <span className={cn("text-7xl leading-none text-foreground", font.className)}>{font.glyph}</span>
              <h3 className={cn("mt-8 text-2xl text-foreground", font.className)}>{font.family}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{font.use}</p>
              <p className="mt-4 font-mono text-[11px] text-muted-foreground">{font.weights}</p>
              <p className={cn("mt-4 break-all text-sm text-foreground/80", font.className)}>
                ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ abcçdefgğhıijklmnoöprsştuüvyz 0123456789
              </p>
              {font.href && (
                <a
                  href={font.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn("mt-auto pt-5 text-sm font-medium text-brand-accent underline-offset-4 hover:underline", focusRing)}
                >
                  Google Fonts&apos;tan indir
                  <span className="sr-only"> (yeni sekmede açılır)</span>
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card md:mt-5">
          {typeScale.map((row) => (
            <div key={row.name} className="grid grid-cols-1 gap-3 border-b border-border p-6 last:border-b-0 md:grid-cols-[14rem_1fr] md:items-baseline md:gap-8">
              <div>
                <p className="font-semibold text-foreground">{row.name}</p>
                <p className="mt-1 font-mono text-[11px] text-muted-foreground">{row.spec}</p>
              </div>
              <p className={cn("text-foreground", row.className)}>{row.sample}</p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          Logodaki &ldquo;istatistik ticaret&rdquo; yazısı özel bir çizimdir; hiçbir yazı tipiyle yeniden yazmayın, her zaman
          logo dosyasını kullanın.
        </p>
      </Section>

      {/* 05 KULLANIM */}
      <Section id="kullanim">
        <SectionHeading
          eyebrow="05 · Kullanım"
          title="Doğru ve yanlış kullanım"
          description="Logo, tasarımın hangi zeminine yerleşirse yerleşsin aynı biçimde ve net okunur kalmalı."
        />

        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white"><Check className="h-3 w-3" /></span>
          Böyle kullanın
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-5">
          <UsageCard ok title="Açık zeminde lacivert logo" surface={{ background: PAPER }}>
            <Logo variant="lacivert" height={56} />
          </UsageCard>
          <UsageCard ok title="Lacivert zeminde beyaz logo" surface={{ background: NAVY }}>
            <Logo variant="beyaz" height={56} />
          </UsageCard>
          <UsageCard ok title="Koyu zeminde beyaz logo" surface={{ background: "#0A0C15" }}>
            <Logo variant="beyaz" height={56} />
          </UsageCard>
        </div>

        <h3 className="mb-4 mt-12 flex items-center gap-2 text-sm font-semibold text-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white"><X className="h-3 w-3" /></span>
          Böyle kullanmayın
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          <UsageCard ok={false} title="Orantısını bozmayın, esnetmeyin" surface={{ background: PAPER }}>
            <Logo variant="lacivert" height={56} style={{ width: 56 * LOGO_RATIO * 1.5, objectFit: "fill" }} />
          </UsageCard>
          <UsageCard ok={false} title="Rengini değiştirmeyin" surface={{ background: PAPER }}>
            <TintedLogo color="#F5C518" height={56} />
          </UsageCard>
          <UsageCard ok={false} title="Döndürmeyin, eğmeyin" surface={{ background: PAPER }}>
            <Logo variant="lacivert" height={56} style={{ transform: "rotate(-14deg)" }} />
          </UsageCard>
          <UsageCard ok={false} title="Düşük kontrastlı zeminde kullanmayın" surface={{ background: "#364BA1" }}>
            <Logo variant="lacivert" height={56} />
          </UsageCard>
          <UsageCard ok={false} title="Gölge, parlama gibi efekt eklemeyin" surface={{ background: PAPER }}>
            <Logo variant="lacivert" height={56} style={{ filter: "drop-shadow(4px 6px 3px rgba(0,0,0,.45)) drop-shadow(0 0 12px rgba(245,197,24,.9))" }} />
          </UsageCard>
          <UsageCard
            ok={false}
            title="Karışık desenli zeminlere koymayın"
            surface={{ background: "repeating-linear-gradient(45deg, #94A6F0 0 14px, #F5C518 14px 28px, #E1E6FA 28px 42px, #364BA1 42px 56px)" }}
          >
            <Logo variant="lacivert" height={56} />
          </UsageCard>
        </div>
      </Section>

      {/* 06 UYGULAMALAR */}
      <Section id="uygulamalar" className="bg-card/40">
        <SectionHeading
          eyebrow="06 · Uygulamalar"
          title="Uygulama örnekleri"
          description="Sosyal medya ve sunumlar için başlangıç noktası olarak kullanılabilecek yerleşim önerileri."
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          <figure>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-brand-navy p-8 text-white shadow-xl shadow-brand-navy/20 md:p-10">
              <BrandMark className="absolute -right-24 -top-24 w-[22rem] opacity-[0.16]" disc="#94A6F0" line={NAVY} />
              <Logo variant="beyaz" height={44} className="relative" />
              <div className="absolute inset-x-8 bottom-8 md:inset-x-10 md:bottom-10">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#94A6F0]">Etkinlik duyurusu</p>
                <p className="mt-4 max-w-sm font-serif text-4xl leading-[1.08] md:text-5xl">Etkinlik başlığı buraya gelir</p>
                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/75">
                  <span className="inline-flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Tarih · Saat</span>
                  <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> Sütlüce Yerleşkesi</span>
                </div>
              </div>
            </div>
            <figcaption className="mt-3 text-sm text-muted-foreground">Instagram gönderisi · 1080×1080</figcaption>
          </figure>

          <div className="flex flex-col gap-4 lg:gap-5">
            <figure>
              <div className="relative aspect-video overflow-hidden rounded-2xl border border-border p-7 shadow-xl shadow-black/[0.04] md:p-9" style={{ background: PAPER }}>
                <BrandMark className="absolute -bottom-28 -right-16 w-80" disc={NAVY} line="#FFFFFF" />
                <Logo variant="lacivert" height={34} className="relative" />
                <div className="absolute bottom-7 left-7 max-w-[60%] md:bottom-9 md:left-9">
                  <p className="font-serif text-3xl leading-[1.05] md:text-4xl" style={{ color: NAVY }}>Sunum başlığı</p>
                  <p className="mt-2 text-sm" style={{ color: "#585D74" }}>Konuşmacı adı · Etkinlik adı</p>
                </div>
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">Sunum kapağı · 16:9</figcaption>
            </figure>

            <figure>
              <div className="flex items-center gap-5 rounded-2xl border border-border bg-card p-6">
                <img src="/img/brand/icon-app.svg" alt="" width={80} height={80} className="h-20 w-20 rounded-full" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-foreground">İstatistik Topluluğu</p>
                  <p className="text-sm text-muted-foreground">@istatistikticaret</p>
                </div>
                <span aria-hidden="true" className="hidden h-9 items-center rounded-full bg-brand-accent px-4 text-sm font-semibold text-brand-accent-foreground sm:inline-flex">
                  Takip et
                </span>
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">Profil fotoğrafı · ikon daire içinde kırpılır</figcaption>
            </figure>
          </div>
        </div>
      </Section>

      {/* 07 İNDİR */}
      <Section id="indir">
        <SectionHeading eyebrow="07 · İndir" title="Marka dosyaları" description="Tüm dosyalar tek pakette ya da ayrı ayrı." />

        <a
          href={KIT}
          download
          className={cn(
            "group flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-brand-navy p-6 text-white ring-1 ring-transparent transition-colors hover:bg-brand-mid dark:ring-white/10 md:p-8",
            focusRing,
          )}
        >
          <span className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">
              <FileArchive className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-lg font-semibold">Marka kiti</span>
              <span className="block text-sm text-white/70">
                Logolar, ikonlar ve favicon · ZIP{kitSize && ` · ${kitSize}`}
              </span>
            </span>
          </span>
          <span className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-brand-navy">
            <Download className="h-4 w-4" />
            Tümünü indir
          </span>
        </a>

        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {downloads.map((item) => {
            const size = fileSize(item.file);
            return (
              <li key={item.file}>
                <a
                  href={item.file}
                  download
                  className={cn("group flex items-center gap-4 p-4 transition-colors hover:bg-muted/60 md:px-6", focusRing)}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
                    <FileImage className="h-[18px] w-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium text-foreground">{item.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{item.note}</span>
                  </span>
                  <span className="hidden text-right font-mono text-[11px] text-muted-foreground sm:block">
                    {item.format}
                    {size && <span className="block">{size}</span>}
                  </span>
                  <Download className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                </a>
              </li>
            );
          })}
        </ul>

        <p className="mt-6 text-sm text-muted-foreground">
          Marka kullanımıyla ilgili sorular için:{" "}
          <a href="mailto:ticaretstat@gmail.com" className={cn("font-medium text-foreground underline-offset-4 hover:underline", focusRing)}>
            ticaretstat@gmail.com
          </a>
        </p>
      </Section>
    </div>
  );
}
