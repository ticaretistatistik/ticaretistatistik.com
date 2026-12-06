import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock, Info, MapPin } from "lucide-react";
import { EventMediaManager } from "@/components/admin/event-media/event-media-manager";
import { RegistrationPanel } from "@/components/admin/event-registration/registration-panel";
import { requireRole } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { eventHref, type EventPhoto, type StoredImage } from "@/lib/event-media";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Etkinlik" };

const TABS = [
  { key: "gorseller", label: "Görseller" },
  { key: "kayit", label: "Kayıt ve yoklama" },
] as const;

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function EventMediaPage(props: { params: Promise<{ uid: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const tab = searchParams.sekme === "kayit" ? "kayit" : "gorseller";
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const uid = decode(params.uid);
  const supabase = await createClient();
  const [events, { data: media }, { data: form }] = await Promise.all([
    getEvents().catch(() => []),
    supabase
      .from("event_media")
      .select("title, starts_at, poster_path, poster_width, poster_height, event_photos(id, path, width, height, position, created_at)")
      .eq("event_uid", uid)
      .order("position", { referencedTable: "event_photos" })
      .order("created_at", { referencedTable: "event_photos" })
      .maybeSingle(),
    supabase.from("event_forms").select("title, starts_at").eq("event_uid", uid).maybeSingle(),
  ]);
  const event = events.find((item) => item.id === uid);
  // Takvimden kalkmış etkinlik, görseli ya da kayıt formu varsa yine açılır
  if (!event && !media && !form) notFound();

  const title = event?.title ?? media?.title ?? form?.title ?? "";
  const startsAt = event?.rawDate.toISOString() ?? form?.starts_at ?? media?.starts_at ?? null;
  const poster: StoredImage | null =
    media?.poster_path && media.poster_width && media.poster_height ? { path: media.poster_path, width: media.poster_width, height: media.poster_height } : null;
  const photos: EventPhoto[] = (media?.event_photos ?? []).map((photo) => ({ id: photo.id, path: photo.path, width: photo.width, height: photo.height }));

  return (
    <div>
      <Link href="/yonetim/etkinlikler" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Etkinlikler
      </Link>
      <h1 className="mt-3 font-serif text-3xl font-normal text-foreground md:text-4xl">{title}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4" />
          {event?.date ?? (startsAt ? dateFormat.format(new Date(startsAt)) : "")}
        </span>
        {event && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {event.time}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {event.location}
            </span>
          </>
        )}
        <Link href={eventHref(uid)} target="_blank" className="inline-flex items-center gap-1 font-medium text-brand-accent hover:underline">
          Sitede gör
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {!event && (
        <p className="mt-6 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Bu etkinlik takvimden kaldırılmış. Görselleri sitede arşivde görünmeye devam eder; istemiyorsan aşağıdan hepsini silebilirsin. Kayıtlar ve yoklama
          &ldquo;Kayıt ve yoklama&rdquo; sekmesinde durur.
        </p>
      )}

      <nav aria-label="Bölüm" className="mt-8 flex gap-1 border-b border-border">
        {TABS.map((item) => (
          <Link
            key={item.key}
            href={`/yonetim/etkinlikler/${encodeURIComponent(uid)}${item.key === "kayit" ? "?sekme=kayit" : ""}`}
            aria-current={tab === item.key ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
              tab === item.key ? "border-brand-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {tab === "kayit" ? (
          <RegistrationPanel uid={uid} title={title} startsAt={startsAt} searchParams={searchParams} />
        ) : (
          <EventMediaManager uid={uid} title={title} poster={poster} photos={photos} />
        )}
      </div>
    </div>
  );
}
