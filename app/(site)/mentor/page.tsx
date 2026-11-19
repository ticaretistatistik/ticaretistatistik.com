import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowLeft, Check, CheckCircle2, Inbox, Linkedin, Mail, X } from "lucide-react";
import { completeMentorshipAsMentor, respondToMentorship } from "@/app/(site)/mentorluk/actions";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { MentorForm } from "@/components/mentorship/forms";
import { MeetingInfo, Pill, TopicChips, shortDate } from "@/components/mentorship/parts";
import { requireSession } from "@/lib/auth";
import { MENTOR_STATUS, type MentorshipRequestRow } from "@/lib/mentorship";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mentör paneli", robots: { index: false } };

const FLASH: Record<string, { ok: boolean; text: string }> = {
  "kabul=1": { ok: true, text: "Talebi kabul ettin. Öğrencinin e-postası aşağıda; ilk görüşmeyi planlamak için ona yazabilirsin." },
  "ret=1": { ok: true, text: "Talep birime geri gönderildi; öğrenci başka bir mentörle eşleştirilecek." },
  "tamamlandi=1": { ok: true, text: "Mentörlük tamamlandı olarak işaretlendi. Emeğin için teşekkürler!" },
  "hata=yanit": { ok: false, text: "Yanıt kaydedilemedi; talep artık yanıt beklemiyor olabilir." },
  "hata=tamamlama": { ok: false, text: "Mentörlük tamamlanamadı." },
};

const button =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

function StudentCard({ request, email, children }: { request: MentorshipRequestRow; email?: string | null; children?: React.ReactNode }) {
  return (
    <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-start gap-4">
        <UserAvatar name={request.full_name} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground">{request.full_name}</h3>
          <p className="text-sm text-muted-foreground">{[request.class_year, request.program].filter(Boolean).join(" · ")}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            <MeetingInfo meeting={request.meeting} />
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {email && (
            <a href={`mailto:${email}`} className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
              <Mail className="h-4 w-4" />
              {email}
            </a>
          )}
          {request.linkedin_url && (
            <a
              href={request.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${request.full_name} LinkedIn profili (yeni sekmede açılır)`}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
            >
              <Linkedin className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
      <div className="mt-4">
        <TopicChips topics={request.topics} />
      </div>
      <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground">{request.goals}</p>
      {children && <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">{children}</div>}
    </article>
  );
}

export default async function MentorPanelPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const { user } = await requireSession("/mentor");
  const supabase = await createClient();
  const [{ data: mentor }, { data: requests }, { data: contacts }] = await Promise.all([
    supabase.from("mentors").select("*").eq("profile_id", user.id).maybeSingle(),
    supabase.from("mentorship_requests").select("*").eq("mentor_id", user.id).order("matched_at", { ascending: false }),
    supabase.rpc("mentorship_contacts"),
  ]);

  if (!mentor || mentor.status !== "approved") {
    return (
      <div className="mx-auto w-full max-w-lg px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-foreground">Mentör paneli</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {mentor ? `Mentör kaydın: ${MENTOR_STATUS[mentor.status].label}. Panel, başvurun onaylandığında açılır.` : "Henüz bir mentör kaydın yok."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/hesabim" className={cn(button, "border border-border bg-card text-foreground hover:bg-muted")}>
            Hesabıma git
          </Link>
          {!mentor && (
            <Link href="/mentorluk/mentor-ol" className={cn(button, "bg-brand-accent text-brand-accent-foreground")}>
              Mentör ol
            </Link>
          )}
        </div>
      </div>
    );
  }

  const list = requests ?? [];
  const waiting = list.filter((request) => request.status === "matched");
  const active = list.filter((request) => request.status === "active");
  const completed = list.filter((request) => request.status === "completed");
  const emailOf = (id: string) => (contacts ?? []).find((contact) => contact.request_id === id)?.student_email;
  const busy = waiting.length + active.length;
  const flash = Object.entries(searchParams)
    .map(([key, value]) => FLASH[`${key}=${value}`])
    .find(Boolean);

  const stats = [
    { label: "Kontenjan", value: `${busy}/${mentor.capacity}` },
    { label: "Yanıt bekleyen", value: waiting.length },
    { label: "Süren", value: active.length },
    { label: "Tamamlanan", value: completed.length },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 md:pt-14">
      <Link href="/hesabim" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Hesabım
      </Link>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl text-foreground md:text-5xl">Mentör paneli</h1>
          <p className="mt-2 text-muted-foreground">
            {mentor.accepting ? "Yeni öğrenci kabul ediyorsun." : "Yeni öğrenci kabulün kapalı; profilinden açabilirsin."}
          </p>
        </div>
        <Pill tone="live">Onaylı mentör</Pill>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse gap-1 bg-card p-5">
            <dt className="text-xs text-muted-foreground">{stat.label}</dt>
            <dd className="font-serif text-3xl leading-none text-foreground">{stat.value}</dd>
          </div>
        ))}
      </dl>

      {flash && (
        <p
          role={flash.ok ? "status" : "alert"}
          className={cn(
            "mt-8 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            flash.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {flash.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          {flash.text}
        </p>
      )}

      <section aria-labelledby="bekleyen" className="mt-12">
        <h2 id="bekleyen" className="font-semibold text-foreground">
          Yanıt bekleyen talepler
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Birim seni bu öğrencilerle eşleştirdi. Kabul edince e-posta adresleriniz birbirinize açılır.</p>
        {waiting.length ? (
          <div className="mt-4 space-y-4">
            {waiting.map((request) => (
              <StudentCard key={request.id} request={request}>
                <ConfirmButton
                  action={respondToMentorship}
                  fields={{ id: request.id, accept: "1" }}
                  className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}
                >
                  <Check className="h-4 w-4" />
                  Kabul et
                </ConfirmButton>
                <ConfirmButton
                  action={respondToMentorship}
                  fields={{ id: request.id, accept: "0" }}
                  confirm={`${request.full_name} talebini birime geri göndermek istiyor musun? Öğrenci başka bir mentörle eşleştirilir.`}
                  className={cn(button, "text-muted-foreground hover:bg-muted hover:text-foreground")}
                >
                  <X className="h-4 w-4" />
                  Şu an uygun değilim
                </ConfirmButton>
                {request.matched_at && <span className="ml-auto text-xs text-muted-foreground">Eşleşme: {shortDate.format(new Date(request.matched_at))}</span>}
              </StudentCard>
            ))}
          </div>
        ) : (
          <p className="mt-4 flex items-center gap-2 rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            <Inbox className="h-4 w-4" />
            Şu an yanıt bekleyen talep yok.
          </p>
        )}
      </section>

      <section aria-labelledby="ogrencilerim" className="mt-12">
        <h2 id="ogrencilerim" className="font-semibold text-foreground">
          Öğrencilerim
        </h2>
        {active.length ? (
          <div className="mt-4 space-y-4">
            {active.map((request) => (
              <StudentCard key={request.id} request={request} email={emailOf(request.id)}>
                {request.accepted_at && <span className="text-xs text-muted-foreground">Başlangıç: {shortDate.format(new Date(request.accepted_at))}</span>}
                <span className="ml-auto" />
                <ConfirmButton
                  action={completeMentorshipAsMentor}
                  fields={{ id: request.id }}
                  confirm={`${request.full_name} ile mentörlüğü tamamlandı olarak işaretlemek istiyor musun?`}
                  className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Tamamlandı
                </ConfirmButton>
              </StudentCard>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">Süren bir mentörlüğün yok.</p>
        )}
        {completed.length > 0 && (
          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
            {completed.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                <span className="text-foreground">{request.full_name}</span>
                <span className="text-xs text-muted-foreground">Tamamlandı · {request.closed_at ? shortDate.format(new Date(request.closed_at)) : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="profilim" className="mt-12">
        <h2 id="profilim" className="font-semibold text-foreground">
          Profilim
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Mentör listesinde bu bilgilerle görünürsün. E-postan listede hiçbir zaman yer almaz.</p>
        <div className="mt-4 rounded-3xl border border-border bg-card p-6 md:p-8">
          <MentorForm mode="edit" mentor={mentor} />
        </div>
      </section>
    </div>
  );
}
