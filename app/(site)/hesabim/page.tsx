import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowRight, CalendarDays, Check, CheckCircle2, GraduationCap, IdCard, Linkedin, LayoutDashboard, Mail, Ticket, UserPlus } from "lucide-react";
import { cancelMentorshipRequest } from "@/app/(site)/mentorluk/actions";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { MeetingInfo, Pill, TopicChips, shortDate } from "@/components/mentorship/parts";
import { requireSession } from "@/lib/auth";
import { REGISTRATION_STATE, dateTimeLabel, passHref, registrationState } from "@/lib/event-registration";
import { MENTOR_STATUS, REQUEST_STATUS, mentorHeadline, type MentorshipStatus } from "@/lib/mentorship";
import { MEMBER_STATE, memberState, type MemberState } from "@/lib/membership";
import { ALUMNI_STATUS } from "@/lib/network";
import { getPublicMentors } from "@/lib/mentorship-data";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Hesabım", robots: { index: false } };

const FLASH: Record<string, { ok: boolean; text: string }> = {
  "basvuru=alindi": { ok: true, text: "Başvurun alındı. Eşleştirme yapıldığında durumunu burada göreceksin." },
  "mentor=alindi": { ok: true, text: "Mentör başvurun alındı. Topluluk yönetimi inceledikten sonra mentör panelin açılacak." },
  "geri-cekildi=1": { ok: true, text: "Başvurun geri çekildi." },
  "hata=geri-cekilemedi": { ok: false, text: "Başvuru geri çekilemedi; durumu değişmiş olabilir." },
  "mezun=alindi": { ok: true, text: "Mezun profilin alındı. Topluluk yönetimi onayladıktan sonra rehberde görünecek." },
  "mezun=silindi": { ok: true, text: "Mezun kaydın silindi; rehberden kaldırıldı." },
};

const MEMBER_TEXT: Record<MemberState, string> = {
  pending: "Üyelik başvurun onay bekliyor. Onaylandığında dijital kartın açılacak.",
  active: "Dijital üyelik kartın hazır; etkinliklerde QR kodunu okutabilirsin.",
  expired: "Kartının süresi doldu. Yeni dönem için üyeliğini yenile.",
  rejected: "Üyelik başvurun onaylanmadı; bilgilerini düzenleyip yeniden başvurabilirsin.",
  inactive: "Üyeliğin şu an pasif.",
};

const STEPS = ["Başvuru alındı", "Eşleştirme", "Mentör onayı", "Görüşmeler"];
const STEP_INDEX: Partial<Record<MentorshipStatus, number>> = { pending: 1, matched: 2, active: 3, completed: 4 };

const button =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";

export default async function AccountPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const { user, profile } = await requireSession("/hesabim");
  const supabase = await createClient();
  const [{ data: requests }, { data: mentor }, { data: contacts }, { data: assigned }, publicMentors, { data: alumnus }, { data: member }, { data: registrations }] = await Promise.all([
    supabase.from("mentorship_requests").select("*").eq("student_id", user.id).order("created_at", { ascending: false }),
    supabase.from("mentors").select("status, review_note").eq("profile_id", user.id).maybeSingle(),
    supabase.rpc("mentorship_contacts"),
    supabase.rpc("my_assigned_mentors"),
    getPublicMentors(),
    supabase.from("alumni").select("status, listed").eq("profile_id", user.id).maybeSingle(),
    supabase.from("members").select("status, valid_until").eq("profile_id", user.id).maybeSingle(),
    supabase
      .from("event_registrations")
      .select("id, status, checked_in_at, pass_code, event_forms!inner(title, starts_at)")
      .eq("profile_id", user.id)
      .neq("status", "cancelled")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);
  const membership = member ? memberState(member) : null;
  // Yaklaşan etkinlikler önce (yakın tarih en üstte), geçmişler sonra (yeni tarih en üstte)
  const now = Date.now();
  const myEvents = (registrations ?? []).sort((a, b) => {
    const ta = new Date(a.event_forms.starts_at).getTime();
    const tb = new Date(b.event_forms.starts_at).getTime();
    const pa = ta < now;
    const pb = tb < now;
    if (pa !== pb) return pa ? 1 : -1;
    return pa ? tb - ta : ta - tb;
  });

  const flash = Object.entries(searchParams)
    .map(([key, value]) => FLASH[`${key}=${value}`])
    .find(Boolean);
  const current = (requests ?? []).find((request) => ["pending", "matched", "active"].includes(request.status));
  const past = (requests ?? []).filter((request) => request !== current);
  const mentorOf = (id: string | null) => (id ? (assigned ?? []).find((item) => item.profile_id === id) : undefined);
  const contactOf = (id: string) => (contacts ?? []).find((item) => item.request_id === id);
  const preferredName = (id: string | null) => (id ? publicMentors.find((item) => item.profile_id === id)?.full_name : undefined);
  const firstName = (profile?.full_name ?? "").split(" ")[0];

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-20 pt-10 sm:px-6 md:pt-16">
      {/* Karşılama */}
      <header className="flex flex-wrap items-center gap-4">
        <UserAvatar name={profile?.full_name || user.email || "?"} src={profile?.avatar_url} size="lg" className="!h-16 !w-16 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-3xl text-foreground md:text-4xl">{firstName ? `Merhaba, ${firstName}` : "Hesabım"}</h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
        </div>
        {profile?.role && (
          <Link href="/yonetim" className={cn(button, "border border-border bg-card text-foreground hover:bg-muted")}>
            <LayoutDashboard className="h-4 w-4" />
            Yönetim paneli
          </Link>
        )}
      </header>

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

      {/* Topluluk üyeliği */}
      <section aria-labelledby="uyelik-kartim" className="mt-10">
        <h2 id="uyelik-kartim" className="font-semibold text-foreground">
          Üyelik kartım
        </h2>
        <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          <div>
            {membership && <Pill tone={MEMBER_STATE[membership].tone}>{MEMBER_STATE[membership].label}</Pill>}
            <p className={cn("max-w-md text-sm leading-relaxed text-muted-foreground", membership && "mt-3")}>
              {membership ? MEMBER_TEXT[membership] : "Topluluğa üye ol, QR kodlu dijital kartını al."}
            </p>
          </div>
          <Link href="/uyelik" className={cn(button, membership === "active" || !membership ? "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light" : "border border-border bg-background text-foreground hover:bg-muted")}>
            <IdCard className="h-4 w-4" />
            {membership === "active" ? "Kartımı göster" : membership ? "Üyeliğimi görüntüle" : "Üye ol"}
          </Link>
        </div>
      </section>

      {/* Etkinlik kayıtları */}
      <section aria-labelledby="etkinliklerim" className="mt-12">
        <h2 id="etkinliklerim" className="font-semibold text-foreground">
          Etkinliklerim
        </h2>
        {myEvents.length ? (
          <ul className="mt-4 divide-y divide-border rounded-3xl border border-border bg-card">
            {myEvents.map((item) => {
              const state = registrationState(item);
              const past = new Date(item.event_forms.starts_at).getTime() < now;
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 md:px-6">
                  <div className="min-w-0 flex-1">
                    <p className={cn("truncate font-medium", past ? "text-muted-foreground" : "text-foreground")}>{item.event_forms.title}</p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {dateTimeLabel(item.event_forms.starts_at)}
                    </p>
                  </div>
                  <Pill tone={REGISTRATION_STATE[state].tone}>{REGISTRATION_STATE[state].label}</Pill>
                  {!past && (
                    <Link href={passHref(item.pass_code)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-accent hover:underline">
                      <Ticket className="h-4 w-4" />
                      Giriş kartı
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-dashed border-border bg-card/60 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Kaydolduğun etkinlikler ve giriş kartların burada görünür.</p>
            <Link href="/etkinlikler" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
              <CalendarDays className="h-4 w-4" />
              Etkinliklere göz at
            </Link>
          </div>
        )}
      </section>

      {/* Öğrenci: başvuru */}
      <section aria-labelledby="basvurum" className="mt-12">
        <h2 id="basvurum" className="font-semibold text-foreground">
          Mentörlük başvurum
        </h2>

        {current ? (
          <div className="mt-4 rounded-3xl border border-border bg-card p-6 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Pill tone={REQUEST_STATUS[current.status].tone}>{REQUEST_STATUS[current.status].label}</Pill>
              <span className="text-xs text-muted-foreground">Başvuru: {shortDate.format(new Date(current.created_at))}</span>
            </div>

            {/* İlerleme */}
            <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Başvuru adımları">
              {STEPS.map((step, index) => {
                const reached = index < (STEP_INDEX[current.status] ?? 0);
                const now = index === (STEP_INDEX[current.status] ?? 0);
                return (
                  <li key={step} aria-current={now ? "step" : undefined}>
                    <div className={cn("h-1.5 rounded-full", reached ? "bg-brand-accent" : now ? "bg-brand-accent/40" : "bg-muted")} />
                    <p className={cn("mt-2 flex items-center gap-1 text-xs", reached || now ? "font-medium text-foreground" : "text-muted-foreground")}>
                      {reached && <Check className="h-3 w-3" />}
                      {step}
                    </p>
                  </li>
                );
              })}
            </ol>

            <p className="mt-6 text-sm leading-relaxed text-foreground">{REQUEST_STATUS[current.status].studentText}</p>
            {current.status_note && (
              <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">{current.status_note}</p>
            )}

            {/* Eşleşilen mentör */}
            {(() => {
              const assignedMentor = mentorOf(current.mentor_id);
              if (!assignedMentor) return null;
              const email = contactOf(current.id)?.mentor_email;
              return (
                <div className="mt-6 rounded-2xl border border-border bg-background p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Mentörün</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <UserAvatar name={assignedMentor.full_name} src={assignedMentor.photo_url} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">{assignedMentor.full_name}</p>
                      <p className="text-sm text-muted-foreground">{mentorHeadline(assignedMentor)}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        <MeetingInfo meeting={assignedMentor.meeting} />
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {email && (
                        <a href={`mailto:${email}`} className={cn(button, "h-10 bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
                          <Mail className="h-4 w-4" />
                          {email}
                        </a>
                      )}
                      {assignedMentor.linkedin_url && (
                        <a
                          href={assignedMentor.linkedin_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Mentörün LinkedIn profili (yeni sekmede açılır)"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
                        >
                          <Linkedin className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <details className="mt-6 text-sm">
              <summary className="cursor-pointer font-medium text-muted-foreground hover:text-foreground">Başvuru ayrıntıları</summary>
              <div className="mt-4 space-y-3">
                <TopicChips topics={current.topics} />
                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{current.goals}</p>
                {preferredName(current.preferred_mentor_id) && <p className="text-muted-foreground">Tercih ettiğin mentör: {preferredName(current.preferred_mentor_id)}</p>}
              </div>
            </details>

            {(current.status === "pending" || current.status === "matched") && (
              <div className="mt-6 border-t border-border pt-5">
                <ConfirmButton
                  action={cancelMentorshipRequest}
                  fields={{ id: current.id }}
                  confirm="Başvurunu geri çekmek istediğine emin misin?"
                  className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                >
                  Başvuruyu geri çek
                </ConfirmButton>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-dashed border-border bg-card/60 p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Kariyer planı, staj ya da yüksek lisans… Sektördeki mezunlarımızdan ve profesyonellerden rehberlik almak için başvur.
            </p>
            <Link href="/mentorluk/basvuru" className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
              Mentör talep et
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {past.length > 0 && (
          <ul className="mt-4 divide-y divide-border rounded-2xl border border-border bg-card">
            {past.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm">
                <span className="text-muted-foreground">
                  {shortDate.format(new Date(request.created_at))}
                  {mentorOf(request.mentor_id) && ` · ${mentorOf(request.mentor_id)!.full_name}`}
                </span>
                <span className="flex items-center gap-2">
                  {request.status === "rejected" && request.status_note && <span className="text-xs text-muted-foreground">{request.status_note}</span>}
                  <Pill tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</Pill>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Mentör */}
      <section aria-labelledby="mentorlugum" className="mt-12">
        <h2 id="mentorlugum" className="font-semibold text-foreground">
          Mentörlüğüm
        </h2>
        <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          {mentor ? (
            <>
              <div>
                <Pill tone={MENTOR_STATUS[mentor.status].tone}>{MENTOR_STATUS[mentor.status].label}</Pill>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {mentor.status === "approved"
                    ? "Sana atanan öğrencileri ve profilini mentör panelinden yönetebilirsin."
                    : mentor.status === "pending"
                      ? "Mentör başvurun topluluk yönetiminde. Onaylandığında mentör panelin açılacak."
                      : mentor.status === "inactive"
                        ? "Mentörlüğün şu an pasif. Yeniden aktif olmak için topluluk yönetimine yaz."
                        : "Mentör başvurun bu dönem için onaylanmadı."}
                </p>
                {mentor.review_note && <p className="mt-2 max-w-md text-sm text-foreground">Not: {mentor.review_note}</p>}
              </div>
              {mentor.status === "approved" && (
                <Link href="/mentor" className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
                  Mentör paneli
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </>
          ) : (
            <>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                Mezunsan ya da sektörde çalışıyorsan deneyimini öğrencilerle paylaşabilirsin.
              </p>
              <Link href="/mentorluk/mentor-ol" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                <UserPlus className="h-4 w-4" />
                Mentör ol
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Mezun ağı */}
      <section aria-labelledby="mezun-agi" className="mt-12">
        <h2 id="mezun-agi" className="font-semibold text-foreground">
          Mezun ağı
        </h2>
        <div className="mt-4 flex flex-col items-start gap-4 rounded-3xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
          {alumnus ? (
            <>
              <div>
                <Pill tone={ALUMNI_STATUS[alumnus.status].tone}>{ALUMNI_STATUS[alumnus.status].label}</Pill>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {alumnus.status === "approved"
                    ? alumnus.listed
                      ? "Profilin mezun rehberinde görünüyor."
                      : "Profilin onaylı ama rehberde gizli."
                    : alumnus.status === "pending"
                      ? "Profilin onay bekliyor."
                      : "Profilin şu an rehberde değil."}
                </p>
              </div>
              <Link href="/mezun-agi/katil" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                Profilimi düzenle
              </Link>
            </>
          ) : (
            <>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">Mezunsan rehbere katıl; öğrenciler ve diğer mezunlar seni bulabilsin.</p>
              <Link href="/mezun-agi/katil" className={cn(button, "border border-border bg-background text-foreground hover:bg-muted")}>
                <GraduationCap className="h-4 w-4" />
                Ağa katıl
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
