"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, X } from "lucide-react";
import { TR_ALPHABET, letterOf, type GlossaryTerm } from "@/lib/glossary";
import { cn } from "@/lib/utils";

const normalize = (text: string) => text.toLocaleLowerCase("tr").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

/** Sözlük listesi: Türkçe/İngilizce arama ve harf dizini. */
export function GlossaryBrowser({ terms }: { terms: GlossaryTerm[] }) {
  const [query, setQuery] = useState("");
  const q = normalize(query.trim());

  const visible = useMemo(
    () => (q ? terms.filter((term) => normalize(`${term.term} ${term.en ?? ""} ${term.definition}`).includes(q)) : terms),
    [terms, q],
  );
  const groups = useMemo(() => {
    const map = new Map<string, GlossaryTerm[]>();
    visible.forEach((term) => map.set(letterOf(term.term), [...(map.get(letterOf(term.term)) ?? []), term]));
    return Array.from(map.entries());
  }, [visible]);
  const available = new Set(terms.map((term) => letterOf(term.term)));

  return (
    <div>
      <div className="sticky top-16 z-20 -mx-4 border-b border-border bg-background/90 px-4 py-4 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <label className="relative block">
          <span className="sr-only">Sözlükte ara</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Terim ara: ortalama, regression, varyans…"
            className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-11 text-base text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Aramayı temizle"
              className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <nav aria-label="Harf dizini" className="mt-3 flex flex-wrap gap-1">
          {TR_ALPHABET.map((letter) =>
            available.has(letter) && !q ? (
              <a
                key={letter}
                href={`#harf-${letter}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-sm font-medium text-foreground transition-colors hover:bg-brand-accent hover:text-brand-accent-foreground"
              >
                {letter}
              </a>
            ) : (
              <span key={letter} aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-sm text-muted-foreground/40">
                {letter}
              </span>
            ),
          )}
        </nav>
      </div>

      <p className="mt-6 font-mono text-xs text-muted-foreground" aria-live="polite">
        {q ? `“${query.trim()}” için ${visible.length} terim` : `${terms.length} terim`}
      </p>

      {groups.length ? (
        <div className="mt-4 space-y-10">
          {groups.map(([letter, items]) => (
            <section key={letter} id={`harf-${letter}`} aria-label={`${letter} harfi`} className="scroll-mt-48">
              <h2 className="font-serif text-4xl text-brand-accent">{letter}</h2>
              <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {items.map((term) => (
                  <li key={term.id}>
                    <Link
                      href={`/sozluk/${term.slug}`}
                      className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    >
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-lg font-semibold text-foreground">{term.term}</span>
                        {term.en && <span className="truncate text-sm italic text-muted-foreground">{term.en}</span>}
                      </span>
                      <span className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{term.definition}</span>
                      <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium text-brand-accent">
                        Devamı
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <div className={cn("mt-4 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center")}>
          <p className="text-muted-foreground">“{query.trim()}” sözlükte henüz yok.</p>
          <Link href={`/sozluk/oner?ad=${encodeURIComponent(query.trim())}`} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline">
            Bu terimi sen öner
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
