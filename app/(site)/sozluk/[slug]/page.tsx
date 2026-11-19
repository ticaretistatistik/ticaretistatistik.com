import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Lightbulb, PenLine, Users } from "lucide-react";
import { letterOf, termSlug } from "@/lib/glossary";
import { getPublishedTerm, getPublishedTerms } from "@/lib/glossary-data";
import { cn } from "@/lib/utils";

export const revalidate = 600;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return (await getPublishedTerms()).map((term) => ({ slug: term.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const term = await getPublishedTerm(params.slug);
  if (!term) return {};
  const title = term.en ? `${term.term} (${term.en})` : term.term;
  return {
    title: `${title} — İstatistik Sözlüğü`,
    description: term.definition.slice(0, 160),
    openGraph: { title, description: term.definition.slice(0, 200), type: "article" },
  };
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export default async function TermPage(props: Props) {
  const params = await props.params;
  const [term, terms] = await Promise.all([getPublishedTerm(params.slug), getPublishedTerms()]);
  if (!term) notFound();

  const index = terms.findIndex((item) => item.id === term.id);
  const previous = index > 0 ? terms[index - 1] : null;
  const next = index < terms.length - 1 ? terms[index + 1] : null;
  const bySlug = new Map(terms.map((item) => [item.slug, item]));

  // Arama motorları için yapılandırılmış veri (schema.org DefinedTerm)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "DefinedTerm",
    name: term.term,
    alternateName: term.en ?? undefined,
    description: term.definition,
    inDefinedTermSet: { "@type": "DefinedTermSet", name: "İstatistik Sözlüğü", url: "https://ticaretistatistik.com/sozluk" },
  };

  return (
    <article className="bg-background">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="relative isolate overflow-hidden border-b border-border">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_0%,black_15%,transparent_75%)]"
        />
        <div className="mx-auto w-full max-w-3xl px-4 pb-12 pt-10 sm:px-6 md:pb-16 md:pt-16">
          <Link href="/sozluk" className={cn("group inline-flex items-center gap-2 rounded-full text-sm font-medium text-muted-foreground hover:text-foreground", focusRing)}>
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" />
            İstatistik sözlüğü
          </Link>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">Harf {letterOf(term.term)}</p>
          <h1 className="mt-3 font-serif text-[clamp(2.5rem,6vw,4.25rem)] font-normal leading-[1.02] tracking-[-0.02em] text-foreground">{term.term}</h1>
          {term.en && (
            <p className="mt-3 text-lg text-muted-foreground">
              İngilizce: <span lang="en" className="italic text-foreground">{term.en}</span>
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 md:py-16">
        <p className="text-xl leading-relaxed text-foreground md:text-2xl md:leading-relaxed">{term.definition}</p>

        {term.example && (
          <figure className="mt-10 rounded-2xl border border-border bg-card p-6 md:p-8">
            <figcaption className="inline-flex items-center gap-2 text-sm font-semibold text-brand-accent">
              <Lightbulb className="h-4 w-4" />
              Örnek
            </figcaption>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground">{term.example}</p>
          </figure>
        )}

        {term.related.length > 0 && (
          <section aria-labelledby="ilgili" className="mt-10">
            <h2 id="ilgili" className="text-sm font-semibold text-foreground">
              İlgili terimler
            </h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {term.related.map((name) => {
                const target = bySlug.get(termSlug(name));
                return (
                  <li key={name}>
                    {target ? (
                      <Link
                        href={`/sozluk/${target.slug}`}
                        className={cn("inline-flex h-9 items-center rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground hover:border-brand-accent hover:text-brand-accent", focusRing)}
                      >
                        {target.term}
                      </Link>
                    ) : (
                      <Link
                        href={`/sozluk/oner?ad=${encodeURIComponent(name)}`}
                        title="Bu terim henüz sözlükte yok — önermek için tıkla"
                        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-border px-4 text-sm text-muted-foreground hover:text-foreground", focusRing)}
                      >
                        {name}
                        <span className="text-xs">· öner</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-border bg-card/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Users className="mt-0.5 h-4 w-4 shrink-0" />
            {term.contributors.length ? (
              <span>
                Katkıda bulunanlar: <span className="text-foreground">{term.contributors.join(", ")}</span>
              </span>
            ) : (
              <span>Topluluk tarafından hazırlandı.</span>
            )}
          </p>
          <Link
            href={`/sozluk/oner?terim=${term.slug}`}
            className={cn("inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted", focusRing)}
          >
            <PenLine className="h-4 w-4" />
            Bu tanımı geliştir
          </Link>
        </div>

        <nav aria-label="Diğer terimler" className="mt-12 grid grid-cols-2 gap-3 border-t border-border pt-8">
          {previous ? (
            <Link href={`/sozluk/${previous.slug}`} className={cn("group rounded-2xl border border-border p-4 hover:bg-muted/50", focusRing)}>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <ArrowLeft className="h-3.5 w-3.5" />
                Önceki
              </span>
              <span className="mt-1 block font-semibold text-foreground">{previous.term}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/sozluk/${next.slug}`} className={cn("group rounded-2xl border border-border p-4 text-right hover:bg-muted/50", focusRing)}>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                Sonraki
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span className="mt-1 block font-semibold text-foreground">{next.term}</span>
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}
