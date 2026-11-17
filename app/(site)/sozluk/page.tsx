import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenText, CheckCircle2, PenLine, Sparkles, Users } from "lucide-react";
import { GlossaryBrowser } from "@/components/glossary/glossary-browser";
import { Eyebrow } from "@/components/ui/section-heading";
import { termOfTheDay } from "@/lib/glossary";
import { getPublishedTerms } from "@/lib/glossary-data";
import { cn } from "@/lib/utils";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "İstatistik Sözlüğü",
  description: "Öğrencilerin katkısıyla büyüyen Türkçe istatistik ve veri bilimi terimleri sözlüğü: tanımlar, örnekler ve İngilizce karşılıklar.",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const steps = [
  { icon: PenLine, title: "Öner", text: "Yeni bir terim ya da mevcut bir tanım için düzeltme öner; giriş yapman gerekmez." },
  { icon: CheckCircle2, title: "İnceleme", text: "Topluluk yönetimi anlamı, dili ve örneği kontrol eder; gerekirse küçük düzenlemeler yapar." },
  { icon: Users, title: "Yayın", text: "Onaylanan terim sözlükte yayınlanır; istersen adın katkıda bulunanlar arasında görünür." },
];

export default async function GlossaryPage() {
  const terms = await getPublishedTerms();
  const today = termOfTheDay(terms);
  const contributorCount = new Set(terms.flatMap((term) => term.contributors)).size;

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
        <div className="container-custom grid grid-cols-1 items-end gap-10 pb-12 pt-12 md:pb-16 md:pt-20 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Eyebrow className="animate-fade-up">Topluluk projesi</Eyebrow>
            <h1 className="mt-6 animate-fade-up font-serif text-[clamp(2.75rem,6vw,4.75rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground [animation-delay:80ms]">
              İstatistik sözlüğü.
            </h1>
            <p className="mt-6 max-w-2xl animate-fade-up text-lg leading-relaxed text-muted-foreground [animation-delay:160ms]">
              “Bu terim ne demek?” sorusunun Türkçe, sade ve örnekli cevabı. Sözlük, öğrencilerin katkısıyla büyüyor; eksik gördüğün terimi sen de
              önerebilirsin.
            </p>
            <div className="mt-8 flex animate-fade-up flex-wrap items-center gap-3 [animation-delay:240ms]">
              <Link
                href="/sozluk/oner"
                className={cn("inline-flex h-12 items-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
              >
                <PenLine className="h-4 w-4" />
                Terim öner
              </Link>
              <a href="#katki" className={cn("inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground hover:bg-muted", focusRing)}>
                Nasıl katkı verilir?
              </a>
            </div>
          </div>

          {/* Günün terimi */}
          {today && (
            <Link
              href={`/sozluk/${today.slug}`}
              className={cn(
                "group relative isolate animate-fade-up overflow-hidden rounded-3xl bg-brand-navy p-7 text-white ring-1 ring-transparent [animation-delay:200ms] dark:ring-white/10 lg:col-span-5",
                focusRing,
              )}
            >
              <div aria-hidden="true" className="absolute inset-0 -z-10 bg-dots text-white/[0.10] [mask-image:radial-gradient(ellipse_at_top_right,black,transparent_70%)]" />
              <p className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-brand-light">
                <Sparkles className="h-3.5 w-3.5" />
                Günün terimi
              </p>
              <p className="mt-5 font-serif text-4xl leading-none">{today.term}</p>
              {today.en && <p className="mt-2 text-sm italic text-white/60">{today.en}</p>}
              <p className="mt-5 line-clamp-3 leading-relaxed text-white/80">{today.definition}</p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-light">
                Terime git
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
            </Link>
          )}
        </div>
        <dl className="container-custom flex flex-wrap gap-x-8 gap-y-2 pb-10 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <BookOpenText className="h-4 w-4" />
            <dt className="sr-only">Terim sayısı</dt>
            <dd>
              <strong className="text-foreground">{terms.length}</strong> terim
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <dt className="sr-only">Katkıda bulunan</dt>
            <dd>
              <strong className="text-foreground">{contributorCount}</strong> katkıda bulunan
            </dd>
          </div>
        </dl>
      </section>

      {/* TERİMLER */}
      <section aria-label="Terimler" className="border-t border-border">
        <div className="container-custom py-10 md:py-14">
          {terms.length ? (
            <GlossaryBrowser terms={terms} />
          ) : (
            <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-muted-foreground">Sözlük henüz boş. İlk terimi sen öner!</p>
          )}
        </div>
      </section>

      {/* KATKI */}
      <section id="katki" aria-labelledby="katki-baslik" className="scroll-mt-24 border-t border-border bg-card/40">
        <div className="container-custom py-14 md:py-20">
          <h2 id="katki-baslik" className="font-serif text-3xl font-normal text-foreground md:text-[2.5rem]">
            Sözlüğü birlikte büyütelim
          </h2>
          <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="flex flex-col rounded-2xl border border-border bg-card p-6">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-4xl leading-none text-brand-accent">{String(index + 1).padStart(2, "0")}</span>
                  <step.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <h3 className="mt-6 font-semibold text-foreground">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
          <Link
            href="/sozluk/oner"
            className={cn("mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
          >
            Terim öner
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
