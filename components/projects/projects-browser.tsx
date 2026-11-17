"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Filter = "tumu" | "proje" | "anket";

interface BrowserItem {
  key: string;
  type: "proje" | "anket";
  card: ReactNode;
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: "tumu", label: "Tümü" },
  { id: "proje", label: "Projeler" },
  { id: "anket", label: "Anketler" },
];

const EMPTY_TEXT: Record<Filter, string> = {
  tumu: "Henüz yayınlanmış bir proje ya da anket yok.",
  proje: "Henüz yayınlanmış bir proje yok.",
  anket: "Henüz yayınlanmış bir anket yok. Yeni anketleri ilk olarak bu sayfada ve sosyal medya hesaplarımızda duyuracağız.",
};

/** Proje/anket kartlarını türe göre süzen sekmeler. Kartlar sunucuda üretilir. */
export function ProjectsBrowser({ items }: { items: BrowserItem[] }) {
  const [filter, setFilter] = useState<Filter>("tumu");
  const visible = filter === "tumu" ? items : items.filter((item) => item.type === filter);
  const count = (id: Filter) => (id === "tumu" ? items.length : items.filter((item) => item.type === id).length);

  return (
    <div>
      <div role="tablist" aria-label="Türe göre filtrele" className="mb-8 inline-flex rounded-full border border-border bg-card p-1">
        {FILTERS.map(({ id, label }) => {
          const selected = filter === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="projeler-listesi"
              onClick={() => setFilter(id)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent",
                selected ? "bg-brand-accent text-brand-accent-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
              <span className={cn("font-mono text-[11px]", selected ? "opacity-80" : "opacity-60")}>{count(id)}</span>
            </button>
          );
        })}
      </div>

      <div id="projeler-listesi" role="tabpanel" aria-live="polite">
        {visible.length > 0 ? (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {visible.map((item) => (
              <li key={item.key} className="h-full animate-fade-in [animation-duration:300ms]">
                {item.card}
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
            <p className="mx-auto max-w-md text-muted-foreground">{EMPTY_TEXT[filter]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
