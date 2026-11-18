import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Calculator, ChartColumn, ChartSpline, FlaskConical, QrCode } from "lucide-react";
import { Eyebrow } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Araçlar",
  description: "Tarayıcıda çalışan ücretsiz istatistik araçları: tanımlayıcı istatistik, normal dağılım, z ve t testi; ayrıca QR kod oluşturucu ve not hesaplayıcı.",
};

const tools = [
  {
    href: "/araclar/tanimlayici-istatistik",
    title: "Tanımlayıcı istatistik",
    text: "Verini yapıştır; ortalama, medyan, standart sapma, çeyrekler, çarpıklık, güven aralığı, histogram ve kutu grafiği.",
    icon: ChartColumn,
  },
  {
    href: "/araclar/normal-dagilim",
    title: "Normal dağılım",
    text: "z tablosuna bakmadan olasılık hesapla ya da verilen olasılığın değerini bul; çan eğrisi üzerinde.",
    icon: ChartSpline,
  },
  {
    href: "/araclar/z-ve-t-testi",
    title: "z ve t testi",
    text: "Örneklem ortalamasını bir değerle karşılaştır: p-değeri, kritik değer, güven aralığı, etki büyüklüğü ve yorum.",
    icon: FlaskConical,
  },
  {
    href: "/araclar/qr-kod-olusturucu",
    title: "QR kod oluşturucu",
    text: "Bağlantı, metin, Wi‑Fi ya da kişi kartı için logolu, renkli QR kod; PNG veya SVG indir.",
    icon: QrCode,
  },
  {
    href: "https://hesapla.ticaretistatistik.com",
    title: "Not hesaplayıcı",
    text: "Final notunu ve dönem AGNO'nu birkaç tıkla hesapla.",
    icon: Calculator,
    external: true,
  },
];

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default function ToolsPage() {
  return (
    <div className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/30 blur-[140px] dark:bg-brand-tint/[0.08]"
      />
      <div className="container-custom pb-12 pt-12 md:pb-16 md:pt-20">
        <Eyebrow className="animate-fade-up">Yaparak öğren</Eyebrow>
        <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
          Araçlar.
        </h1>
        <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
          Tarayıcıda çalışan küçük istatistik araçları. Veriyi yapıştır, değerleri değiştir, sonucu ve grafiği anında gör. Kayıt gerekmez; girdiğin veri hiçbir
          yere gönderilmez.
        </p>
      </div>
      <div className="container-custom pb-24">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map(({ href, title, text, icon: Icon, external }) => {
            const body = (
              <>
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors group-hover:border-brand-accent/50">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="mt-5 text-lg font-semibold text-foreground">{title}</h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {external ? "Siteye git" : "Aracı aç"}
                  {external ? (
                    <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                  ) : (
                    <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  )}
                </span>
              </>
            );
            const className = cn(
              "group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-brand-accent/40 hover:bg-muted/40",
              focusRing,
            );
            return (
              <li key={href}>
                {external ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
                    {body}
                  </a>
                ) : (
                  <Link href={href} className={className}>
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
