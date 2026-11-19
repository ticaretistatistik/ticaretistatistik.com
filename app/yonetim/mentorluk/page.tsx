import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2, GraduationCap, Linkedin, Mail, Sparkles } from "lucide-react";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { MeetingInfo, Pill, TopicChips, shortDate } from "@/components/mentorship/parts";
import { requireRole } from "@/lib/auth";
import { MENTOR_STATUS, REQUEST_STATUS, mentorHeadline, topicOverlap, type MentorRow, type MentorStatus, type MentorshipRequestRow, type MentorshipStatus } from "@/lib/mentorship";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import {
  assignMentorAction,
  completeRequestAction,
  rejectRequestAction,
  reviewMentorAction,
  unassignMentorAction,
} from "./actions";

export const metadata: Metadata = { title: "Mentörlük" };

const REQUEST_FILTERS: { key: string; label: string; statuses: MentorshipStatus[] }[] = [
  { key: "yeni", label: "Eşleştirme bekleyen", statuses: ["pending"] },
  { key: "yanit", label: "Mentör yanıtı bekleyen", statuses: ["matched"] },
  { key: "suren", label: "Süren", statuses: ["active"] },
  { key: "kapanan", label: "Kapanan", statuses: ["completed", "rejected", "cancelled"] },
];
const MENTOR_FILTERS: { key: string; label: string; statuses: MentorStatus[] }[] = [
  { key: "bekleyen", label: "Başvuru bekleyen", statuses: ["pending"] },
  { key: "onayli", label: "Onaylı", statuses: ["approved"] },
  { key: "diger", label: "Pasif / onaylanmayan", statuses: ["inactive", "rejected"] },
];

const OK: Record<string, string> = {
  eslestirildi: "Başvuru mentöre atandı; mentörün onayı bekleniyor.",
  "geri-alindi": "Eşleşme geri alındı; başvuru yeniden eşleştirme bekliyor.",
  kapatildi: "Başvuru kapatıldı; öğrenci notu görecek.",
  tamamlandi: "Mentörlük tamamlandı olarak işaretlendi.",
  "mentor-approved": "Mentör onaylandı; profili listede görünüyor ve paneli açıldı.",
  "mentor-rejected": "Mentör başvurusu onaylanmadı.",
  "mentor-inactive": "Mentör pasife alındı; yanıt bekleyen talepleri yeniden eşleştirmeye döndü.",
};
const ERR: Record<string, string> = {
  kontenjan: "Mentörün kontenjanı dolu.",
  reddetti: "Bu mentör bu talebi daha önce reddetti; başka bir mentör seç.",
  onaysiz: "Seçilen mentör onaylı değil.",
  yetki: "Bu işlem için yetkin yok.",
  durum: "İşlem yapılamadı; kaydın durumu değişmiş olabilir. Sayfayı yenile.",
};

const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none";

function Hidden({ values }: { values: Record<string, string> }) {
  return (
    <>
      {Object.entries(values).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

export default async function MentorshipAdminPage(
  props: { searchParams: Promise<{ sekme?: string; durum?: string; tamam?: string; hata?: string }> }
) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const supabase = await createClient();
  const [{ data: requestRows }, { data: mentorRows }, { data: contacts }, { data: usersData }] = await Promise.all([
    supabase.from("mentorship_requests").select("*").order("created_at", { ascending: false }),
    supabase.from("mentors").select("*").order("created_at", { ascending: false }),
    supabase.rpc("mentorship_contacts"),
    // Mentör e-postaları için (birim kontrolü yukarıda yapıldı)
    createAdminClient().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const requests = requestRows ?? [];
  const mentors = mentorRows ?? [];
  const emailOfUser = new Map((usersData?.users ?? []).map((user) => [user.id, user.email ?? ""]));
  const studentEmail = (requestId: string) => (contacts ?? []).find((contact) => contact.request_id === requestId)?.student_email;
  const mentorById = new Map(mentors.map((mentor) => [mentor.profile_id, mentor]));
  const busy = new Map<string, number>();
  requests.forEach((request) => {
    if (request.mentor_id && (request.status === "matched" || request.status === "active")) busy.set(request.mentor_id, (busy.get(request.mentor_id) ?? 0) + 1);
  });

  const tab = searchParams.sekme === "mentorler" ? "mentorler" : "basvurular";
  const requestFilter = REQUEST_FILTERS.find((filter) => filter.key === searchParams.durum) ?? REQUEST_FILTERS[0];
  const mentorFilter = MENTOR_FILTERS.find((filter) => filter.key === searchParams.durum) ?? MENTOR_FILTERS[0];
  const pendingRequests = requests.filter((request) => request.status === "pending").length;
  const pendingMentors = mentors.filter((mentor) => mentor.status === "pending").length;
  const notice = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: ERR[searchParams.hata] } : null;

  /** Bir başvuru için atanabilecek mentörler: tercih edilen önce, sonra ortak konu ve boş yer sayısına göre. */
  function candidates(request: MentorshipRequestRow) {
    return mentors
      .filter((mentor) => mentor.status === "approved" && mentor.profile_id !== request.student_id)
      .map((mentor) => {
        const free = mentor.capacity - (busy.get(mentor.profile_id) ?? 0);
        const declined = request.declined_by.includes(mentor.profile_id);
        const preferred = mentor.profile_id === request.preferred_mentor_id;
        const overlap = topicOverlap(request.topics, mentor.topics);
        const disabled = declined || free <= 0 || !mentor.accepting;
        const notes = [`${overlap} ortak konu`, free > 0 ? `${free} boş yer` : "kontenjan dolu"];
        if (preferred) notes.unshift("öğrencinin tercihi");
        if (declined) notes.push("bu talebi reddetti");
        if (!mentor.accepting) notes.push("yeni öğrenci almıyor");
        return { mentor, free, preferred, overlap, disabled, label: `${mentor.full_name} — ${notes.join(" · ")}` };
      })
      .sort((a, b) => Number(a.disabled) - Number(b.disabled) || Number(b.preferred) - Number(a.preferred) || b.overlap - a.overlap || b.free - a.free);
  }

  const context = (extra: Record<string, string>) => ({ sekme: tab, durum: tab === "mentorler" ? mentorFilter.key : requestFilter.key, ...extra });

  function RequestCard({ request }: { request: MentorshipRequestRow }) {
    const preferred = request.preferred_mentor_id ? mentorById.get(request.preferred_mentor_id) : undefined;
    const assigned = request.mentor_id ? mentorById.get(request.mentor_id) : undefined;
    const email = studentEmail(request.id);
    const options = request.status === "pending" ? candidates(request) : [];
    const firstEnabled = options.find((option) => !option.disabled);

    return (
      <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <UserAvatar name={request.full_name} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground">{request.full_name}</h3>
            <p className="text-sm text-muted-foreground">{[request.class_year, request.program].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Başvuru {shortDate.format(new Date(request.created_at))}</span>
              <MeetingInfo meeting={request.meeting} />
              {email && (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </a>
              )}
              {request.linkedin_url && (
                <a href={request.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              )}
            </p>
          </div>
          <Pill tone={REQUEST_STATUS[request.status].tone}>{REQUEST_STATUS[request.status].label}</Pill>
        </div>

        <div className="mt-4">
          <TopicChips topics={request.topics} highlight={preferred?.topics} />
        </div>
        <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-foreground">{request.goals}</p>
        {preferred && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-brand-accent" />
            Tercihi: <span className="font-medium text-foreground">{preferred.full_name}</span>
          </p>
        )}
        {request.status_note && <p className="mt-3 rounded-xl border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">Öğrenciye görünen not: {request.status_note}</p>}

        <div className="mt-5 border-t border-border pt-4">
          {request.status === "pending" && (
            <div className="space-y-3">
              {options.length ? (
                <form action={assignMentorAction} className="flex flex-col gap-2 sm:flex-row">
                  <Hidden values={context({ request_id: request.id })} />
                  <label htmlFor={`mentor-${request.id}`} className="sr-only">
                    {request.full_name} için mentör
                  </label>
                  <select id={`mentor-${request.id}`} name="mentor_id" defaultValue={firstEnabled?.mentor.profile_id} className={cn(fieldClass, "sm:flex-1")}>
                    {options.map((option) => (
                      <option key={option.mentor.profile_id} value={option.mentor.profile_id} disabled={option.disabled}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <button type="submit" disabled={!firstEnabled} className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid disabled:opacity-50 dark:hover:bg-brand-light")}>
                    Eşleştir
                  </button>
                </form>
              ) : (
                <p className="text-sm text-muted-foreground">Henüz onaylı mentör yok. Önce Mentörler sekmesinden başvuruları onayla.</p>
              )}
              <details>
                <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Uygun değil olarak kapat</summary>
                <form action={rejectRequestAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                  <Hidden values={context({ request_id: request.id })} />
                  <label htmlFor={`not-${request.id}`} className="sr-only">
                    Öğrenciye not
                  </label>
                  <input id={`not-${request.id}`} name="note" maxLength={500} placeholder="Öğrenciye kısa bir not (isteğe bağlı)" className={cn(fieldClass, "sm:flex-1")} />
                  <button type="submit" className={cn(button, "border border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}>
                    Başvuruyu kapat
                  </button>
                </form>
              </details>
            </div>
          )}

          {(request.status === "matched" || request.status === "active" || request.status === "completed") && assigned && (
            <div className="flex flex-wrap items-center gap-3">
              <UserAvatar name={assigned.full_name} src={assigned.photo_url} />
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-medium text-foreground">{assigned.full_name}</p>
                <p className="text-xs text-muted-foreground">
                  {request.status === "matched" && request.matched_at && `Eşleştirildi ${shortDate.format(new Date(request.matched_at))} · yanıt bekleniyor`}
                  {request.status === "active" && request.accepted_at && `Kabul ${shortDate.format(new Date(request.accepted_at))}`}
                  {request.status === "completed" && request.closed_at && `Tamamlandı ${shortDate.format(new Date(request.closed_at))}`}
                  {emailOfUser.get(assigned.profile_id) && ` · ${emailOfUser.get(assigned.profile_id)}`}
                </p>
              </div>
              {request.status === "matched" && (
                <ConfirmButton
                  action={unassignMentorAction}
                  fields={context({ request_id: request.id })}
                  confirm="Eşleşme geri alınsın mı? Başvuru yeniden eşleştirme bekleyecek."
                  className={cn(button, "border border-border text-foreground hover:bg-muted")}
                >
                  Eşleşmeyi geri al
                </ConfirmButton>
              )}
              {request.status === "active" && (
                <ConfirmButton
                  action={completeRequestAction}
                  fields={context({ request_id: request.id })}
                  confirm="Bu mentörlük tamamlandı olarak işaretlensin mi?"
                  className={cn(button, "border border-border text-foreground hover:bg-muted")}
                >
                  Tamamlandı
                </ConfirmButton>
              )}
            </div>
          )}

          {(request.status === "rejected" || request.status === "cancelled") && (
            <p className="text-xs text-muted-foreground">{request.closed_at && `Kapandı ${shortDate.format(new Date(request.closed_at))}`}</p>
          )}
        </div>
      </article>
    );
  }

  function MentorAdminCard({ mentor }: { mentor: MentorRow }) {
    const load = busy.get(mentor.profile_id) ?? 0;
    const email = emailOfUser.get(mentor.profile_id);
    return (
      <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <UserAvatar name={mentor.full_name} src={mentor.photo_url} size="lg" className="!h-14 !w-14" />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground">{mentor.full_name}</h3>
            <p className="text-sm text-muted-foreground">{mentorHeadline(mentor) || "Unvan yok"}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {mentor.is_alumni && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5" />
                  Mezun{mentor.grad_year ? ` ${mentor.grad_year}` : ""}
                </span>
              )}
              {mentor.sector && <span>{mentor.sector}</span>}
              <span>Başvuru {shortDate.format(new Date(mentor.created_at))}</span>
              {email && (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </a>
              )}
              {mentor.linkedin_url && (
                <a href={mentor.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              )}
            </p>
          </div>
          <Pill tone={MENTOR_STATUS[mentor.status].tone}>{MENTOR_STATUS[mentor.status].label}</Pill>
        </div>
        <div className="mt-4">
          <TopicChips topics={mentor.topics} />
        </div>
        {mentor.bio && <p className="mt-4 text-sm leading-relaxed text-foreground">{mentor.bio}</p>}
        {mentor.motivation && (
          <div className="mt-4 rounded-xl border border-border bg-muted/40 p-3 text-sm">
            <p className="text-xs font-medium text-muted-foreground">Başvuru notu (yalnızca birim görür)</p>
            <p className="mt-1 whitespace-pre-line text-foreground">{mentor.motivation}</p>
          </div>
        )}
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>
            Kontenjan {load}/{mentor.capacity}
          </span>
          <MeetingInfo meeting={mentor.meeting} />
          <span>{mentor.listed ? "Listede görünüyor" : "Listede gizli"}</span>
          <span>{mentor.accepting ? "Yeni öğrenci alıyor" : "Yeni öğrenci almıyor"}</span>
        </p>
        {mentor.review_note && <p className="mt-3 text-xs text-muted-foreground">Karar notu: {mentor.review_note}</p>}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {mentor.status !== "approved" && (
            <ConfirmButton
              action={reviewMentorAction}
              fields={context({ mentor_id: mentor.profile_id, status: "approved" })}
              className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}
            >
              <CheckCircle2 className="h-4 w-4" />
              {mentor.status === "pending" ? "Onayla" : "Yeniden onayla"}
            </ConfirmButton>
          )}
          {mentor.status === "approved" && (
            <ConfirmButton
              action={reviewMentorAction}
              fields={context({ mentor_id: mentor.profile_id, status: "inactive" })}
              confirm={`${mentor.full_name} pasife alınsın mı? Listeden kalkar; yanıt bekleyen talepleri yeniden eşleştirmeye döner, süren mentörlükleri devam eder.`}
              className={cn(button, "border border-border text-foreground hover:bg-muted")}
            >
              Pasife al
            </ConfirmButton>
          )}
          {mentor.status === "pending" && (
            <details className="w-full">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Onaylama</summary>
              <form action={reviewMentorAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <Hidden values={context({ mentor_id: mentor.profile_id, status: "rejected" })} />
                <label htmlFor={`ret-${mentor.profile_id}`} className="sr-only">
                  Mentöre not
                </label>
                <input id={`ret-${mentor.profile_id}`} name="note" maxLength={500} placeholder="Mentöre kısa bir not (isteğe bağlı)" className={cn(fieldClass, "sm:flex-1")} />
                <button type="submit" className={cn(button, "border border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}>
                  Başvuruyu onaylama
                </button>
              </form>
            </details>
          )}
        </div>
      </article>
    );
  }

  const visibleRequests = requests.filter((request) => requestFilter.statuses.includes(request.status));
  const visibleMentors = mentors.filter((mentor) => mentorFilter.statuses.includes(mentor.status));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Mentörlük</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Öğrenci başvurularını mentörlerle eşleştir, mentör başvurularını onayla. Öğrenci ve mentörler kendi sayfalarından (Hesabım, Mentör paneli) durumu takip eder.
          </p>
        </div>
        <a href="/mentorluk" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          Herkese açık sayfa
          <ArrowUpRight className="h-4 w-4" />
          <span className="sr-only">(yeni sekmede açılır)</span>
        </a>
      </div>

      <nav aria-label="Bölüm" className="mt-8 flex gap-1 border-b border-border">
        {[
          { key: "basvurular", label: "Öğrenci başvuruları", count: pendingRequests },
          { key: "mentorler", label: "Mentörler", count: pendingMentors },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/yonetim/mentorluk?sekme=${item.key}`}
            aria-current={tab === item.key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
              tab === item.key ? "border-brand-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            {item.count > 0 && <span className="rounded-full bg-brand-accent px-1.5 py-px font-mono text-[11px] text-brand-accent-foreground">{item.count}</span>}
          </Link>
        ))}
      </nav>

      {notice?.text && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            notice.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {notice.text}
        </p>
      )}

      <nav aria-label="Duruma göre filtrele" className="mt-6 flex flex-wrap gap-2">
        {(tab === "mentorler" ? MENTOR_FILTERS : REQUEST_FILTERS).map((filter) => {
          const active = (tab === "mentorler" ? mentorFilter.key : requestFilter.key) === filter.key;
          const count =
            tab === "mentorler"
              ? mentors.filter((mentor) => (filter.statuses as MentorStatus[]).includes(mentor.status)).length
              : requests.filter((request) => (filter.statuses as MentorshipStatus[]).includes(request.status)).length;
          return (
            <Link
              key={filter.key}
              href={`/yonetim/mentorluk?sekme=${tab}&durum=${filter.key}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
                active ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {filter.label}
              <span className="font-mono text-[11px] opacity-70">{count}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 space-y-4">
        {tab === "basvurular" ? (
          visibleRequests.length ? (
            visibleRequests.map((request) => <RequestCard key={request.id} request={request} />)
          ) : (
            <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede başvuru yok.</p>
          )
        ) : visibleMentors.length ? (
          visibleMentors.map((mentor) => <MentorAdminCard key={mentor.profile_id} mentor={mentor} />)
        ) : (
          <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede mentör yok.</p>
        )}
      </div>
    </div>
  );
}
