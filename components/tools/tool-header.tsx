import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Eyebrow } from "@/components/ui/section-heading";

/** Araç sayfalarının başlığı: üst etiket, başlık, açıklama ve "Tüm araçlar" bağlantısı. */
export function ToolHeader({ eyebrow = "Araç", title, children }: { eyebrow?: string; title: string; children: React.ReactNode }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[-20rem] -z-10 h-[38rem] w-[64rem] -translate-x-1/2 rounded-full bg-brand-tint/30 blur-[140px] dark:bg-brand-tint/[0.08]"
      />
      <div className="container-custom pb-10 pt-10 md:pb-14 md:pt-16">
        <div>
          <Link
            href="/araclar"
            className="inline-flex items-center gap-1.5 rounded-full text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Tüm araçlar
          </Link>
        </div>
        <Eyebrow className="mt-8 animate-fade-up">{eyebrow}</Eyebrow>
        <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.5rem,6vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
          {title}
        </h1>
        <div className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">{children}</div>
      </div>
    </>
  );
}
