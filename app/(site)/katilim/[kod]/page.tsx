import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, CheckCircle2, Clock, Info, MapPin, Settings2 } from "lucide-react";
import { PassQr } from "@/components/events/pass-qr";
import { Pill } from "@/components/mentorship/parts";
import { eventHref } from "@/lib/event-media";
import { CODE_PATTERN, REGISTRATION_STATE, eventDateLabel, eventTimeLabel, registerHref, registrationState } from "@/lib/event-registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
// Kartın kodu adreste olduğu için arama motorlarına ve dış sitelere aktarılmaz
export const metadata: Metadata = { title: "Giriş kartı", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** Kod gizli olduğu için sunucuda gizli anahtarla okunur; yalnızca karttaki bilgiler seçilir (e-posta, telefon, cevaplar değil). */
async function loadPass(code: string) {
  if (!CODE_PATTERN.test(code) || !isSupabaseConfigured()) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("event_registrations")
    .select("id, event_uid, profile_id, full_name, status, checked_in_at, queued_at, event_forms!inner(title, starts_at, location)")
    .eq("pass_code", code)
    .maybeSingle();
  if (!data) return null;
  let position: number | null = null;
  if (data.status === "waitlisted") {
    const { count } = await admin
      .from("event_registrations")
      .select("id", { count: "exact", head: true })
      .eq("event_uid", data.event_uid)
      .eq("status", "waitlisted")
      .lt("queued_at", data.queued_at);
    position = (count ?? 0) + 1;
  }
  return { ...data, position };
}

const timeFormat = new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });

export default async function PassPage(props: { params: Promise<{ kod: string }>; searchParams: Promise<{ durum?: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const pass = await loadPass(params.kod.toLowerCase());
  if (!pass) notFound();

  const event = pass.event_forms;
  const state = registrationState(pass);
  const started = new Date(event.starts_at).getTime() <= Date.now();

  const banner =
    searchParams.durum === "yeni"
      ? pass.status === "waitlisted"
        ? "Yedek listeye alındın. Yer açılırsa kendiliğinden kayıtlı olursun."
        : "Kaydın alındı! Girişte bu QR kodu okutulacak."
      : searchParams.durum === "zaten"
        ? "Bu etkinliğe zaten kayıtlısın; giriş kartın aşağıda."
        : null;

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
      <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">Giriş kartı</p>

      {banner && (
        <p role="status" className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {banner}
        </p>
      )}

      <div className="mt-5 overflow-hidden rounded-3xl border border-border bg-card">
        <div className="border-b border-dashed border-border px-6 py-6">
          <Link href={eventHref(pass.event_uid)} className="font-serif text-2xl leading-tight text-foreground hover:underline">
            {event.title}
          </Link>
          <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 shrink-0" />
              {eventDateLabel(event.starts_at)}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0" />
              {eventTimeLabel(event.starts_at)}
            </p>
            {event.location && (
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                {event.location}
              </p>
            )}
          </div>
        </div>

        <div className="px-6 py-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Katılımcı</p>
          <p className="mt-1 text-xl font-semibold text-foreground">{pass.full_name}</p>
          <div className="mt-3 flex justify-center">
            <Pill tone={REGISTRATION_STATE[state].tone}>
              {state === "waitlisted" && pass.position ? `Yedek listede · ${pass.position}. sıra` : REGISTRATION_STATE[state].label}
              {state === "attended" && pass.checked_in_at && ` · ${timeFormat.format(new Date(pass.checked_in_at))}`}
            </Pill>
          </div>

          {pass.status !== "cancelled" ? (
            <div className={cn("mt-6", state === "attended" && "opacity-50")}>
              <PassQr path={`/katilim/${params.kod.toLowerCase()}`} label={`${pass.full_name} için giriş QR kodu`} />
              <p className="mt-3 text-xs text-muted-foreground">Girişte bu kodu okut. Ekran parlaklığını artırmak okumayı hızlandırır.</p>
            </div>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">Bu kayıt iptal edilmiş; giriş kartı geçersiz.</p>
          )}
        </div>
      </div>

      {pass.status !== "cancelled" && !pass.checked_in_at && !started && (
        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          {pass.profile_id ? (
            <>
              <Settings2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Katılamayacaksan{" "}
                <Link href={registerHref(pass.event_uid)} className="font-medium text-foreground underline underline-offset-2">
                  kaydını yönet
                </Link>{" "}
                sayfasından iptal et; yerin sıradaki kişiye geçer.
              </span>
            </>
          ) : (
            <>
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Katılamayacaksan kayıt e-postandaki bağlantıdan iptal edebilirsin; yerin sıradaki kişiye geçer.
            </>
          )}
        </p>
      )}
    </section>
  );
}
