import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Notice, secondaryButton } from "@/app/(site)/mentorluk/form-shell";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { eventHref } from "@/lib/event-media";
import { CODE_PATTERN, eventDateLabel } from "@/lib/event-registration";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { cancelByToken } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Kaydı iptal et", robots: { index: false, follow: false }, referrer: "no-referrer" };

const dangerButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-rose-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export default async function CancelRegistrationPage(props: { params: Promise<{ token: string }>; searchParams: Promise<{ durum?: string; hata?: string }> }) {
  const [params, searchParams] = await Promise.all([props.params, props.searchParams]);
  const token = params.token.toLowerCase();
  if (!CODE_PATTERN.test(token) || !isSupabaseConfigured()) notFound();

  const { data: row } = await createAdminClient()
    .from("event_registrations")
    .select("event_uid, full_name, status, checked_in_at, event_forms!inner(title, starts_at)")
    .eq("cancel_token", token)
    .maybeSingle();
  if (!row) notFound();

  const event = row.event_forms;
  const started = new Date(event.starts_at).getTime() <= Date.now();
  const back = (
    <Link href={eventHref(row.event_uid)} className={secondaryButton}>
      Etkinlik sayfası
    </Link>
  );

  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-14 sm:px-6">
      <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">Etkinlik kaydı</p>
      <div className="mt-5 rounded-3xl border border-border bg-card p-6 md:p-10">
        {row.status === "cancelled" ? (
          <Notice title={searchParams.durum === "iptal" ? "Kaydın iptal edildi" : "Bu kayıt zaten iptal edilmiş"} action={back}>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {event.title} için yerin sıradaki kişiye geçti.
            </span>
          </Notice>
        ) : row.checked_in_at || started || searchParams.hata ? (
          <Notice title="Kayıt iptal edilemez" action={back}>
            {row.checked_in_at ? "Etkinliğe girişin yapılmış." : "Etkinlik başladığı için kayıt artık iptal edilemiyor."}
          </Notice>
        ) : (
          <Notice
            title="Kaydını iptal etmek istiyor musun?"
            action={
              <>
                <ConfirmButton action={cancelByToken} fields={{ token }} className={dangerButton}>
                  <XCircle className="h-4 w-4" />
                  Evet, kaydımı iptal et
                </ConfirmButton>
                {back}
              </>
            }
          >
            <strong className="text-foreground">{row.full_name}</strong>, <strong className="text-foreground">{event.title}</strong> ({eventDateLabel(event.starts_at)}) kaydın iptal
            edilecek. Kontenjan doluysa yerin yedek listedeki ilk kişiye geçer; bu işlem geri alınamaz.
          </Notice>
        )}
      </div>
    </section>
  );
}
