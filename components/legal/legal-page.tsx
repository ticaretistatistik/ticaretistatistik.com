import type { ReactNode } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { LEGAL, LEGAL_PAGES } from "@/lib/legal";
import { cn } from "@/lib/utils";

export interface LegalSection {
  id: string;
  title: string;
  content: ReactNode;
}

const PROSE =
  "prose prose-zinc max-w-none dark:prose-invert prose-headings:font-semibold prose-headings:text-foreground prose-p:leading-relaxed prose-a:text-brand-accent prose-a:underline-offset-4 prose-li:my-1 prose-table:text-sm";

/** KVKK, gizlilik ve kullanım koşulları sayfalarının ortak düzeni: başlık, içindekiler, bölümler. */
export function LegalPage({ eyebrow, title, intro, sections, current }: { eyebrow: string; title: string; intro: ReactNode; sections: LegalSection[]; current: string }) {
  return (
    <article className="bg-background">
      <header className="relative isolate overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div className="container-custom pb-10 pt-12 md:pb-14 md:pt-20">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">{eyebrow}</p>
          <h1 className="mt-4 max-w-3xl font-serif text-[clamp(2.25rem,5vw,3.75rem)] font-normal leading-[1.05] tracking-[-0.02em] text-foreground">{title}</h1>
          <div className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">{intro}</div>
          <p className="mt-6 text-sm text-muted-foreground">Son güncelleme: {LEGAL.updated}</p>
        </div>
      </header>

      <div className="container-custom grid grid-cols-1 gap-10 py-12 md:py-16 lg:grid-cols-12">
        {/* İçindekiler */}
        <aside className="lg:col-span-3">
          <nav aria-label="İçindekiler" className="lg:sticky lg:top-28">
            <details className="group rounded-2xl border border-border bg-card p-4 lg:border-0 lg:bg-transparent lg:p-0" open>
              <summary className="cursor-pointer list-none text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">İçindekiler</summary>
              <ol className="mt-3 space-y-1.5 text-sm">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className="flex gap-2 rounded text-muted-foreground transition-colors hover:text-foreground">
                      <span className="w-5 shrink-0 font-mono text-xs leading-5 text-muted-foreground/70">{index + 1}.</span>
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </details>
            <ul className="mt-6 hidden space-y-1.5 border-t border-border pt-5 text-sm lg:block">
              {LEGAL_PAGES.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    aria-current={page.href === current ? "page" : undefined}
                    className={cn("rounded transition-colors", page.href === current ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
                  >
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Bölümler */}
        <div className="min-w-0 lg:col-span-8 lg:col-start-5">
          <div className="space-y-12">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-baslik`} className="scroll-mt-28">
                <h2 id={`${section.id}-baslik`} className="flex items-baseline gap-3 font-serif text-2xl font-normal text-foreground md:text-3xl">
                  <span className="font-mono text-sm text-brand-accent">{String(index + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                <div className={cn(PROSE, "mt-4")}>{section.content}</div>
              </section>
            ))}
          </div>

          <div className="mt-14 flex flex-col gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
            <div>
              <p className="font-semibold text-foreground">Sorun mu var?</p>
              <p className="mt-1 text-sm text-muted-foreground">Kişisel verilerin ya da bu metinlerle ilgili her soru için bize yaz.</p>
            </div>
            <a
              href={`mailto:${LEGAL.email}`}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light"
            >
              <Mail className="h-4 w-4" />
              {LEGAL.email}
            </a>
          </div>

          <nav aria-label="Diğer yasal metinler" className="mt-8 flex flex-wrap gap-2 lg:hidden">
            {LEGAL_PAGES.filter((page) => page.href !== current).map((page) => (
              <Link key={page.href} href={page.href} className="inline-flex h-9 items-center rounded-full border border-border px-3.5 text-sm text-muted-foreground hover:text-foreground">
                {page.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </article>
  );
}
