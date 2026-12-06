import type { Metadata } from "next";
import { CalendarDays, Link2Off, MapPin } from "lucide-react";
import { DoorScanner } from "@/components/events/door-scanner";
import { doorEntries, doorEvent } from "@/lib/event-door";
import { dateTimeLabel } from "@/lib/event-registration";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";
// Linkin kodu adreste: arama motorlarına ve dış sitelere aktarılmaz
export const metadata: Metadata = { title: "Yoklama", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Kapıdaki gönüllülerin hesapsız açtığı yoklama ekranı (link panelden oluşturulur). */
export default async function DoorPage(props: { params: Promise<{ token: string }> }) {
  const { token: raw } = await props.params;
  const token = raw.toLowerCase();
  const event = isSupabaseConfigured() ? await doorEvent(token) : null;

  if (!event) {
    return (
      <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <Link2Off className="h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-serif text-2xl text-foreground">Bu yoklama linki kapatılmış</h1>
        <p className="mt-2 text-sm text-muted-foreground">Link yenilenmiş ya da kapatılmış olabilir. Etkinlik ekibinden yeni linki iste.</p>
      </section>
    );
  }

  const entries = await doorEntries(event.uid);
  return (
    <section className="mx-auto w-full max-w-xl px-4 pb-16 pt-6 sm:px-6">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">Yoklama</p>
      <h1 className="mt-2 font-serif text-2xl leading-tight text-foreground md:text-3xl">{event.title}</h1>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4" />
          {dateTimeLabel(event.startsAt)}
        </span>
        {event.location && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {event.location}
          </span>
        )}
      </p>
      <div className="mt-6">
        <DoorScanner token={token} capacity={event.capacity} initialEntries={entries} />
      </div>
    </section>
  );
}
