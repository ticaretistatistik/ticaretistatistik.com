import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AlertCircle, CalendarDays, CheckCircle2, Clock, LogIn, MapPin, Ticket, Users, XCircle } from "lucide-react";
import { FormShell, Notice, primaryButton, secondaryButton } from "@/app/(site)/mentorluk/form-shell";
import { RegistrationForm } from "@/components/events/registration-form";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill } from "@/components/mentorship/parts";
import { getSession } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { eventHref } from "@/lib/event-media";
import { REGISTRATION_STATE, closesAt, dateTimeLabel, passHref, registerHref, registrationState } from "@/lib/event-registration";
import { getEventForm } from "@/lib/event-registration-data";
import { createClient } from "@/lib/supabase/server";
import { turnstileSiteKey } from "@/lib/turnstile";
import { cancelMyRegistration } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Etkinlik kaydı", robots: { index: false } };

const FLASH: Record<string, { tone: "ok" | "bad"; text: string }> = {
  "iptal=tamam": { tone: "ok", text: "Kaydın iptal edildi. Yerin sıradaki kişiye geçti." },
  "hata=iptal": { tone: "bad", text: "Kaydın iptal edilemedi: etkinlik başlamış ya da girişin yapılmış olabilir." },
};

function decode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function EventRegistrationPage(props: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const uid = decode(params.id);
  const [events, form, session] = await Promise.all([getEvents(), getEventForm(uid, { fresh: true }), getSession()]);
  const event = events.find((item) => item.id === uid);
  if (!event && !form) notFound();

  const title = event?.title ?? form?.title ?? "Etkinlik";
  const back = { backHref: eventHref(uid), backLabel: "Etkinlik sayfası" };
  const flash = Object.entries(searchParams)
    .map(([key, value]) => FLASH[`${key}=${value}`])
    .find(Boolean);

  const intro = (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {event && (
        <>
          <span className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" />
            {event.date}
          </span>
          {event.time && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {event.time}
            </span>
          )}
          {event.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {event.location}
            </span>
          )}
        </>
      )}
      {form?.capacity && (
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-4 w-4" />
          {form.registered}/{form.capacity} kişi
        </span>
      )}
    </div>
  );

  if (!form || form.availability === "closed") {
    return (
      <FormShell {...back} eyebrow="Etkinlik kaydı" title={title} intro={intro}>
        <Notice title={form ? "Kayıtlar kapandı" : "Bu etkinlik için kayıt formu yok"} action={<Link href={eventHref(uid)} className={secondaryButton}>Etkinliğe dön</Link>}>
          {form ? "Bu etkinliğe artık kayıt alınmıyor." : "Etkinliğe katılım için kayıt gerekmiyor ya da form henüz açılmadı."}
        </Notice>
      </FormShell>
    );
  }

  if (form.access === "login" && !session) redirect(`/giris?next=${encodeURIComponent(registerHref(uid))}`);

  const supabase = await createClient();
  const [{ data: existing }, { data: member }] = session
    ? await Promise.all([
        supabase.from("event_registrations").select("status, checked_in_at, pass_code, queued_at").eq("event_uid", uid).eq("profile_id", session.user.id).maybeSingle(),
        supabase.from("members").select("full_name, department, class_year").eq("profile_id", session.user.id).maybeSingle(),
      ])
    : [{ data: null }, { data: null }];

  const active = existing && existing.status !== "cancelled" ? existing : null;
  const siteKey = session ? null : turnstileSiteKey();
  const waitlist = form.availability === "waitlist";

  return (
    <FormShell
      {...back}
      eyebrow="Etkinlik kaydı"
      title={title}
      intro={
        <>
          {intro}
          {!active && <p className="mt-3 text-sm">Son kayıt: {dateTimeLabel(closesAt(form))}</p>}
        </>
      }
    >
      {flash && (
        <p
          role="status"
          className={
            flash.tone === "ok"
              ? "mb-8 flex items-start gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
              : "mb-8 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          }
        >
          {flash.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          {flash.text}
        </p>
      )}

      {active ? (
        <div className="text-center">
          <Pill tone={REGISTRATION_STATE[registrationState(active)].tone}>{REGISTRATION_STATE[registrationState(active)].label}</Pill>
          <h2 className="mt-4 font-serif text-2xl text-foreground">{active.status === "waitlisted" ? "Yedek listedesin" : "Bu etkinliğe kayıtlısın"}</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            {active.status === "waitlisted"
              ? "Yer açılırsa sıradaki kişi olarak kendiliğinden kayıtlı olursun; giriş kartında sıranı görebilirsin."
              : "Girişte giriş kartındaki QR kodu okutulur. Katılamayacaksan kaydını iptal et ki yerin başkasına geçsin."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={passHref(active.pass_code)} className={primaryButton}>
              <Ticket className="h-4 w-4" />
              Giriş kartımı aç
            </Link>
            {!active.checked_in_at && (
              <ConfirmButton action={cancelMyRegistration} fields={{ event_uid: uid }} confirm="Kaydını iptal etmek istediğine emin misin? Yerin sıradaki kişiye geçer." className={secondaryButton}>
                <XCircle className="h-4 w-4" />
                Kaydımı iptal et
              </ConfirmButton>
            )}
          </div>
        </div>
      ) : form.access === "open" && !session && !siteKey ? (
        <Notice title="Form şu an kapalı">Robot doğrulaması yapılandırılmadığı için girişsiz kayıt şu an alınamıyor. Lütfen daha sonra tekrar dene.</Notice>
      ) : (
        <>
          {waitlist && (
            <p className="mb-6 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
              <Users className="mt-0.5 h-4 w-4 shrink-0" />
              Kontenjan doldu. Kaydolursan yedek listeye alınırsın; yer açılırsa sıradaki kişi olarak kendiliğinden kayıtlı olursun.
            </p>
          )}
          {!session && (
            <p className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
              Google ile giriş yaparsan bilgilerin dolar ve kaydını Hesabım sayfasından takip edersin.
              <Link href={`/giris?next=${encodeURIComponent(registerHref(uid))}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-accent hover:underline">
                <LogIn className="h-4 w-4" />
                Giriş yap
              </Link>
            </p>
          )}
          <RegistrationForm
            eventUid={uid}
            questions={form.questions}
            accountEmail={session?.user.email ?? null}
            siteKey={siteKey}
            waitlist={waitlist}
            defaults={{
              fullName: member?.full_name ?? session?.profile?.full_name ?? undefined,
              department: member?.department ?? undefined,
              classYear: member?.class_year ?? undefined,
            }}
          />
        </>
      )}
    </FormShell>
  );
}
