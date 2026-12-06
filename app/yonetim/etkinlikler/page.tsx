import type { Metadata } from "next";
import Link from "next/link";
import { CalendarX2, ChevronRight, ClipboardCheck, ImageIcon, Images, Search } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { mediaUrl, thumbPath } from "@/lib/event-media";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Etkinlikler" };

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

interface Row {
  uid: string;
  title: string;
  date: Date;
  meta: string;
  posterPath: string | null;
  photoCount: number;
  /** Kayıt formu: açık mı ve iptal edilmemiş kayıt sayısı */
  registration: { open: boolean; count: number } | null;
}

const normalize = (text: string) => text.toLocaleLowerCase("tr");

function EventList({ title, rows, empty }: { title: string; rows: Row[]; empty?: string }) {
  if (!rows.length && !empty) return null;
  return (
    <section className="mt-8">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {title} <span className="font-mono font-normal">({rows.length})</span>
      </h2>
      {rows.length ? (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {rows.map((row) => (
            <li key={row.uid}>
              <Link
                href={`/yonetim/etkinlikler/${encodeURIComponent(row.uid)}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
              >
                <span className="flex h-14 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                  {row.posterPath ? (
                    <img src={mediaUrl(thumbPath(row.posterPath))} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground/60" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-foreground">{row.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{row.meta}</span>
                </span>
                <span className="hidden shrink-0 items-center gap-2 sm:flex">
                  {row.registration && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
                        row.registration.open ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" />
                      {row.registration.open ? "Kayıt açık" : "Kayıt"} · {row.registration.count}
                    </span>
                  )}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs",
                      row.posterPath ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {row.posterPath ? "Afiş var" : "Afiş yok"}
                  </span>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs", row.photoCount ? "bg-brand-accent/10 text-brand-accent" : "bg-muted text-muted-foreground")}>
                    <Images className="h-3.5 w-3.5" />
                    {row.photoCount}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}

export default async function EventMediaListPage(props: { searchParams: Promise<{ q?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const supabase = await createClient();
  const [events, { data: media }, { data: forms }, { data: counts }] = await Promise.all([
    getEvents().catch(() => []),
    supabase.from("event_media").select("event_uid, title, starts_at, poster_path, event_photos(count)"),
    supabase.from("event_forms").select("event_uid, title, starts_at, is_open"),
    supabase.rpc("event_registration_counts"),
  ]);
  const byUid = new Map((media ?? []).map((row) => [row.event_uid, row]));
  const countOf = new Map((counts ?? []).map((row) => [row.event_uid, row.registered + row.waitlisted]));
  const formOf = new Map((forms ?? []).map((row) => [row.event_uid, row]));
  const registrationOf = (uid: string) => {
    const form = formOf.get(uid);
    return form ? { open: form.is_open, count: countOf.get(uid) ?? 0 } : null;
  };
  const query = normalize((searchParams.q ?? "").trim().slice(0, 80));
  const matches = (row: Row) => !query || normalize(`${row.title} ${row.meta}`).includes(query);

  const rows: (Row & { upcoming: boolean })[] = events.map((event) => {
    const saved = byUid.get(event.id);
    return {
      uid: event.id,
      title: event.title,
      date: event.rawDate,
      meta: [event.date, event.time, event.category].filter(Boolean).join(" · "),
      posterPath: saved?.poster_path ?? null,
      photoCount: saved?.event_photos?.[0]?.count ?? 0,
      registration: registrationOf(event.id),
      upcoming: event.status === "upcoming",
    };
  });
  const calendarIds = new Set(events.map((event) => event.id));
  const orphans: Row[] = (media ?? [])
    .filter((row) => !calendarIds.has(row.event_uid))
    .map((row) => ({
      uid: row.event_uid,
      title: row.title,
      date: new Date(row.starts_at),
      meta: `${dateFormat.format(new Date(row.starts_at))} · takvimde artık yok`,
      posterPath: row.poster_path,
      photoCount: row.event_photos?.[0]?.count ?? 0,
      registration: registrationOf(row.event_uid),
    }));
  // Görseli olmayan ama kayıt formu kalan, takvimden kaldırılmış etkinlikler
  for (const form of forms ?? []) {
    if (calendarIds.has(form.event_uid) || byUid.has(form.event_uid)) continue;
    orphans.push({
      uid: form.event_uid,
      title: form.title,
      date: new Date(form.starts_at),
      meta: `${dateFormat.format(new Date(form.starts_at))} · takvimde artık yok`,
      posterPath: null,
      photoCount: 0,
      registration: registrationOf(form.event_uid),
    });
  }

  const upcoming = rows.filter((row) => row.upcoming && matches(row)).sort((a, b) => a.date.getTime() - b.date.getTime());
  const past = rows.filter((row) => !row.upcoming && matches(row)).sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Etkinlikler</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Etkinlikler Google Takvim&apos;den gelir; ad, tarih, yer ve açıklama takvimden düzenlenir. Buradan her etkinliğe afiş ve fotoğraf ekleyebilir, kayıt formu açıp kapıda yoklama alabilirsin.
      </p>

      <form role="search" className="mt-6 flex max-w-md items-center gap-2">
        <label htmlFor="etkinlik-ara" className="sr-only">
          Etkinlik ara
        </label>
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="etkinlik-ara"
            name="q"
            defaultValue={searchParams.q ?? ""}
            placeholder="Etkinlik ara"
            className="h-10 w-full rounded-full border border-border bg-background pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
          />
        </div>
      </form>

      {!events.length && (
        <p className="mt-6 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <CalendarX2 className="h-4 w-4" />
          Takvim şu an okunamadı ya da takvimde etkinlik yok.
        </p>
      )}
      <EventList title="Yaklaşan" rows={upcoming} empty={query ? "Aramaya uyan yaklaşan etkinlik yok." : "Takvimde yaklaşan etkinlik yok."} />
      <EventList title="Geçmiş" rows={past} empty={query ? "Aramaya uyan geçmiş etkinlik yok." : "Takvimde geçmiş etkinlik yok."} />
      <EventList title="Takvimden kaldırılmış" rows={orphans.filter(matches)} />
    </div>
  );
}
