"use client";

import { useMemo, useState } from "react";
import { Linkedin, MessageCircle, Search } from "lucide-react";
import type { Alumnus } from "@/lib/network";
import { cn, initials } from "@/lib/utils";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function AlumnusCard({ alumnus }: { alumnus: Alumnus }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/15">
      <div className="flex items-start gap-4">
        {alumnus.image ? (
          <img src={alumnus.image} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-mid to-brand-navy font-serif text-xl text-white">
            {initials(alumnus.name)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-foreground">{alumnus.name}</h3>
          {alumnus.role && <p className="mt-0.5 text-sm text-muted-foreground">{alumnus.role}</p>}
          {alumnus.company && <p className="text-sm font-medium text-foreground">{alumnus.company}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs text-foreground">{alumnus.sector}</span>
        <span className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          {alumnus.gradYear} {alumnus.degree && alumnus.degree !== "Lisans" ? `${alumnus.degree.toLocaleLowerCase("tr")} ` : ""}mezunu
        </span>
        {alumnus.mentor && (
          <span className="rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            Mentör
          </span>
        )}
      </div>

      {(alumnus.linkedin || alumnus.mentorHref) && (
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
          {alumnus.linkedin && (
            <a
              href={alumnus.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className={cn("inline-flex h-9 items-center gap-2 rounded-full border border-border px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted", focusRing)}
            >
              <Linkedin className="h-4 w-4" />
              LinkedIn
              <span className="sr-only">— {alumnus.name} (yeni sekmede açılır)</span>
            </a>
          )}
          {alumnus.mentorHref && (
            <a
              href={alumnus.mentorHref}
              className={cn("inline-flex h-9 items-center gap-2 rounded-full bg-brand-accent px-3.5 text-sm font-medium text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light", focusRing)}
            >
              <MessageCircle className="h-4 w-4" />
              Mentörlük iste
              <span className="sr-only">— {alumnus.name}</span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}

/** Mezun rehberi: arama, sektör filtresi ve "mentör" süzgeci. */
export function AlumniDirectory({ alumni }: { alumni: Alumnus[] }) {
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState<string | null>(null);
  const [mentorOnly, setMentorOnly] = useState(false);

  const sectors = useMemo(() => Array.from(new Set(alumni.map((alumnus) => alumnus.sector))), [alumni]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return alumni.filter(
      (alumnus) =>
        (!sector || alumnus.sector === sector) &&
        (!mentorOnly || alumnus.mentor) &&
        (!q || `${alumnus.name} ${alumnus.company ?? ""} ${alumnus.role ?? ""}`.toLocaleLowerCase("tr").includes(q)),
    );
  }, [alumni, query, sector, mentorOnly]);

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-9 items-center rounded-full border px-3.5 text-sm transition-colors",
      active ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
      focusRing,
    );

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sektöre göre filtrele">
          <button type="button" aria-pressed={sector === null} onClick={() => setSector(null)} className={chip(sector === null)}>
            Tüm sektörler
          </button>
          {sectors.map((name) => (
            <button key={name} type="button" aria-pressed={sector === name} onClick={() => setSector(sector === name ? null : name)} className={chip(sector === name)}>
              {name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-pressed={mentorOnly} onClick={() => setMentorOnly((value) => !value)} className={chip(mentorOnly)}>
            Mentörler
          </button>
          <label className="relative block">
            <span className="sr-only">Mezun ara</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="İsim, şirket veya görev ara"
              className="h-9 w-64 rounded-full border border-border bg-card pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none"
            />
          </label>
        </div>
      </div>

      <p className="mb-4 font-mono text-xs text-muted-foreground" aria-live="polite">
        {visible.length} mezun
      </p>

      {visible.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((alumnus) => (
            <li key={alumnus.id}>
              <AlumnusCard alumnus={alumnus} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center text-sm text-muted-foreground">
          Bu filtrelere uyan mezun bulunamadı.
        </p>
      )}
    </div>
  );
}
