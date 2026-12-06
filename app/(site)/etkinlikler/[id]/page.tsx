import { getEvents, type CalendarEvent } from "@/lib/calendar";
import { notFound } from "next/navigation";
import { Calendar, MapPin, Clock, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Metadata } from "next";
import { EventPoster } from "@/components/events/event-poster";
import { LinkedText } from "@/components/events/linked-text";
import { PhotoGallery } from "@/components/events/photo-gallery";
import { RegistrationCallout } from "@/components/events/registration-cta";
import { mediaUrl } from "@/lib/event-media";
import { getEventMedia } from "@/lib/event-media-data";
import { getEventForm } from "@/lib/event-registration-data";
import { calendarText } from "@/lib/event-text";

interface Props {
  params: Promise<{ id: string }>;
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Etkinlik takvimden, görseller veritabanından; takvimden kaldırılmış ama fotoğrafı olan etkinlikler de açılır. */
async function loadEvent(params: Awaited<Props["params"]>) {
  const uid = decode(params.id);
  const [events, media] = await Promise.all([getEvents(), getEventMedia(uid)]);
  const fromCalendar = events.find((e) => e.id === uid || e.id === params.id);
  const event: CalendarEvent | null =
    fromCalendar ??
    (media
      ? {
          id: media.uid,
          title: media.title,
          date: dateFormat.format(new Date(media.startsAt)),
          time: "",
          location: "",
          description: "",
          status: "past",
          category: "Etkinlik",
          rawDate: new Date(media.startsAt),
        }
      : null);
  return { event, media };
}

export async function generateStaticParams() {
  const events = await getEvents();
  return events.map((event) => ({
    id: event.id,
  }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const { event, media } = await loadEvent(params);

  if (!event) {
    return { title: "Etkinlik Bulunamadı" };
  }

  const description = calendarText(event.description).replace(/\s+/g, " ").slice(0, 160) || undefined;
  const image = media?.poster ?? media?.photos[0] ?? null;
  return {
    title: `${event.title} - Etkinlik Detayı`,
    description,
    openGraph: image ? { title: event.title, description, images: [{ url: mediaUrl(image.path), width: image.width, height: image.height }] } : undefined,
  };
}

export default async function EventDetailPage(props: Props) {
  const params = await props.params;
  const [{ event, media }, form] = await Promise.all([loadEvent(params), getEventForm(decode(params.id))]);

  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-background py-16">
      <div className="container-custom max-w-3xl mx-auto">
        <Link 
          href="/etkinlikler" 
          className="inline-flex items-center text-sm font-medium text-zinc-500 hover:text-brand-accent transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Tüm Etkinliklere Dön
        </Link>
        
        <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-8 md:p-12 shadow-sm">
          {media?.poster && (
            <EventPoster
              image={media.poster}
              alt={`${event.title} afişi`}
              size="full"
              priority
              className="-mx-8 -mt-8 mb-8 h-[22rem] rounded-t-3xl md:-mx-12 md:-mt-12 md:mb-10 md:h-[32rem]"
            />
          )}
          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-brand-accent/10 text-brand-accent text-sm font-bold tracking-wide uppercase mb-6">
            {event.category}
          </div>
          
          <h1 className="text-3xl md:text-4xl font-bold text-brand-ink dark:text-white mb-8 leading-tight">
            {event.title}
          </h1>

          <div className="flex flex-col md:flex-row gap-6 mb-10 pb-10 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center text-zinc-600 dark:text-zinc-400">
              <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mr-4 shrink-0">
                <Calendar className="w-5 h-5 text-brand-accent" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Tarih</p>
                <p className="font-medium">{event.date}</p>
              </div>
            </div>
            
            {event.time && <div className="flex items-center text-zinc-600 dark:text-zinc-400">
              <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mr-4 shrink-0">
                <Clock className="w-5 h-5 text-brand-accent" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Saat</p>
                <p className="font-medium">{event.time}</p>
              </div>
            </div>}
            
            {event.location && <div className="flex items-center text-zinc-600 dark:text-zinc-400">
              <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mr-4 shrink-0">
                <MapPin className="w-5 h-5 text-brand-accent" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Konum</p>
                <p className="font-medium">{event.location}</p>
              </div>
            </div>}
          </div>

          {event.status === "upcoming" && <RegistrationCallout form={form} />}

          {event.description && (
            <div className="prose dark:prose-invert max-w-none text-zinc-600 dark:text-zinc-300">
              <h3 className="text-xl font-semibold mb-4 text-brand-ink dark:text-white">Etkinlik Hakkında</h3>
              {/* Takvim açıklaması HTML olarak basılmaz (betik eklenmesine açık olurdu) */}
              <LinkedText html={event.description} className="leading-relaxed whitespace-pre-wrap break-words" />
            </div>
          )}

          {media && media.photos.length > 0 && (
            <div className="mt-12 pt-10 border-t border-zinc-100 dark:border-zinc-800">
              <h3 className="text-xl font-semibold mb-6 text-brand-ink dark:text-white">
                Fotoğraflar <span className="font-normal text-zinc-400">({media.photos.length})</span>
              </h3>
              <PhotoGallery photos={media.photos} title={event.title} />
            </div>
          )}

          {event.location && event.location !== "Konum belirtilmedi" && !event.location.toLowerCase().includes("online") && (
            <div className="mt-12 pt-10 border-t border-zinc-100 dark:border-zinc-800">
              <h3 className="text-xl font-semibold mb-6 text-brand-ink dark:text-white">Harita</h3>
              <div className="w-full h-64 md:h-96 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-inner">
                <iframe
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.google.com/maps?q=${encodeURIComponent(event.location)}&output=embed`}
                ></iframe>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
