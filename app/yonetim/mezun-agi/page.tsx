import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CalendarDays, CheckCircle2, ChevronDown, EyeOff, Linkedin, Mail, MapPin, Trash2 } from "lucide-react";
import { OpportunityForm } from "@/components/admin/opportunity-form";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill, shortDate } from "@/components/mentorship/parts";
import { requireRole } from "@/lib/auth";
import { ALUMNI_STATUS, OPPORTUNITY_LABEL, type AlumniRow, type AlumniStatus, type OpportunityRow } from "@/lib/network";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { deleteOpportunityAction, reviewAlumniAction, toggleOpportunityAction } from "./actions";

export const metadata: Metadata = { title: "Mezun ağı" };

const ALUMNI_FILTERS: { key: string; label: string; statuses: AlumniStatus[] }[] = [
  { key: "bekleyen", label: "Onay bekleyen", statuses: ["pending"] },
  { key: "onayli", label: "Rehberde", statuses: ["approved"] },
  { key: "diger", label: "Pasif / onaylanmayan", statuses: ["inactive", "rejected"] },
];
const OPPORTUNITY_FILTERS = [
  { key: "aktif", label: "Yayında" },
  { key: "gizli", label: "Gizli" },
  { key: "gecmis", label: "Süresi geçmiş" },
] as const;

const OK: Record<string, string> = {
  "mezun-approved": "Mezun onaylandı; profili rehberde görünüyor.",
  "mezun-rejected": "Mezun başvurusu onaylanmadı.",
  "mezun-inactive": "Mezun pasife alındı; rehberden kaldırıldı.",
  "ilan-yayinda": "İlan yayına alındı.",
  "ilan-gizli": "İlan gizlendi.",
  "ilan-silindi": "İlan silindi.",
};

const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none";

export default async function NetworkAdminPage(
  props: { searchParams: Promise<{ sekme?: string; durum?: string; tamam?: string; hata?: string }> }
) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const supabase = await createClient();
  const [{ data: alumniRows }, { data: opportunityRows }, { data: mentorRows }, { data: usersData }] = await Promise.all([
    supabase.from("alumni").select("*").order("created_at", { ascending: false }),
    supabase.from("opportunities").select("*").order("created_at", { ascending: false }),
    supabase.from("mentors").select("profile_id, status"),
    // Mezun e-postaları için (birim kontrolü yukarıda yapıldı)
    createAdminClient().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const alumni = alumniRows ?? [];
  const opportunities = opportunityRows ?? [];
  const mentorStatus = new Map((mentorRows ?? []).map((row) => [row.profile_id, row.status]));
  const emails = new Map((usersData?.users ?? []).map((user) => [user.id, user.email ?? ""]));
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
  const expired = (opportunity: OpportunityRow) => Boolean(opportunity.deadline && opportunity.deadline < today);

  const tab = searchParams.sekme === "ilanlar" ? "ilanlar" : "mezunlar";
  const alumniFilter = ALUMNI_FILTERS.find((filter) => filter.key === searchParams.durum) ?? ALUMNI_FILTERS[0];
  const opportunityFilter = OPPORTUNITY_FILTERS.find((filter) => filter.key === searchParams.durum) ?? OPPORTUNITY_FILTERS[0];
  const opportunityGroup = (opportunity: OpportunityRow) => (expired(opportunity) ? "gecmis" : opportunity.published ? "aktif" : "gizli");
  const pendingAlumni = alumni.filter((alumnus) => alumnus.status === "pending").length;
  const notice = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: "İşlem yapılamadı; sayfayı yenileyip tekrar dene." } : null;
  const context = (extra: Record<string, string>) => ({ sekme: tab, durum: tab === "ilanlar" ? opportunityFilter.key : alumniFilter.key, ...extra });

  function AlumnusCard({ alumnus }: { alumnus: AlumniRow }) {
    const email = emails.get(alumnus.profile_id);
    const hidden = [!alumnus.listed && "rehberde gizli", !alumnus.show_company && "kurum gizli", !alumnus.show_linkedin && "LinkedIn gizli", !alumnus.show_photo && "fotoğraf gizli"].filter(Boolean);
    return (
      <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <UserAvatar name={alumnus.full_name} src={alumnus.photo_url} size="lg" className="!h-14 !w-14" />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-foreground">{alumnus.full_name}</h3>
            <p className="text-sm text-muted-foreground">{[alumnus.job_title, alumnus.company].filter(Boolean).join(" · ") || "Görev bilgisi yok"}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>
                {alumnus.grad_year} {alumnus.degree ?? ""} mezunu
              </span>
              {alumnus.sector && <span>{alumnus.sector}</span>}
              {alumnus.city && <span>{alumnus.city}</span>}
              <span>Başvuru {shortDate.format(new Date(alumnus.created_at))}</span>
              {email && (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </a>
              )}
              {alumnus.linkedin_url && (
                <a href={alumnus.linkedin_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground">
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mentorStatus.has(alumnus.profile_id) && <Pill tone="new">{mentorStatus.get(alumnus.profile_id) === "approved" ? "Mentör" : "Mentör başvurusu"}</Pill>}
            <Pill tone={ALUMNI_STATUS[alumnus.status].tone}>{ALUMNI_STATUS[alumnus.status].label}</Pill>
          </div>
        </div>
        {hidden.length > 0 && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <EyeOff className="h-3.5 w-3.5" />
            Mezunun tercihi: {hidden.join(", ")}
          </p>
        )}
        {alumnus.review_note && <p className="mt-2 text-xs text-muted-foreground">Karar notu: {alumnus.review_note}</p>}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {alumnus.status !== "approved" && (
            <ConfirmButton
              action={reviewAlumniAction}
              fields={context({ profile_id: alumnus.profile_id, status: "approved" })}
              className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}
            >
              <CheckCircle2 className="h-4 w-4" />
              {alumnus.status === "pending" ? "Onayla" : "Yeniden onayla"}
            </ConfirmButton>
          )}
          {alumnus.status === "approved" && (
            <ConfirmButton
              action={reviewAlumniAction}
              fields={context({ profile_id: alumnus.profile_id, status: "inactive" })}
              confirm={`${alumnus.full_name} rehberden kaldırılsın mı?`}
              className={cn(button, "border border-border text-foreground hover:bg-muted")}
            >
              Pasife al
            </ConfirmButton>
          )}
          {alumnus.status === "pending" && (
            <details className="w-full">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Onaylama</summary>
              <form action={reviewAlumniAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                {Object.entries(context({ profile_id: alumnus.profile_id, status: "rejected" })).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                <label htmlFor={`not-${alumnus.profile_id}`} className="sr-only">
                  Mezuna not
                </label>
                <input id={`not-${alumnus.profile_id}`} name="note" maxLength={500} placeholder="Mezuna kısa bir not (isteğe bağlı)" className={cn(fieldClass, "sm:flex-1")} />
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

  function OpportunityRowCard({ opportunity }: { opportunity: OpportunityRow }) {
    return (
      <li>
        <details className="group">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 hover:bg-muted/40 md:px-6 [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground">{opportunity.title}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-medium text-foreground/80">{opportunity.company}</span>
                <span>{OPPORTUNITY_LABEL[opportunity.type]}</span>
                {opportunity.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {opportunity.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" />
                  {opportunity.deadline ? `Son başvuru ${shortDate.format(new Date(opportunity.deadline))}` : "Sürekli açık"}
                </span>
              </p>
            </div>
            <span className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium text-foreground">
              Düzenle
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="border-t border-border bg-background/50 p-4 md:px-6 md:py-5">
            <OpportunityForm opportunity={opportunity} />
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <a href={opportunity.url} target="_blank" rel="noopener noreferrer" className="mr-auto inline-flex items-center gap-1 text-xs text-brand-accent hover:underline">
                Başvuru bağlantısını aç
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span className="sr-only">(yeni sekmede açılır)</span>
              </a>
              <ConfirmButton
                action={toggleOpportunityAction}
                fields={context({ id: opportunity.id, published: opportunity.published ? "0" : "1" })}
                className={cn(button, "border border-border text-foreground hover:bg-muted")}
              >
                {opportunity.published ? "Gizle" : "Yayına al"}
              </ConfirmButton>
              <ConfirmButton
                action={deleteOpportunityAction}
                fields={context({ id: opportunity.id })}
                confirm={`"${opportunity.title}" ilanı silinsin mi?`}
                className={cn(button, "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}
              >
                <Trash2 className="h-4 w-4" />
                Sil
              </ConfirmButton>
            </div>
          </div>
        </details>
      </li>
    );
  }

  const visibleAlumni = alumni.filter((alumnus) => alumniFilter.statuses.includes(alumnus.status));
  const visibleOpportunities = opportunities.filter((opportunity) => opportunityGroup(opportunity) === opportunityFilter.key);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Mezun ağı</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Mezun rehberi başvurularını onayla, staj ve iş ilanlarını yönet. Mezunlar profillerini ve görünürlük tercihlerini /mezun-agi/katil sayfasından kendileri düzenler.
          </p>
        </div>
        <a href="/mezun-agi" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          Herkese açık sayfa
          <ArrowUpRight className="h-4 w-4" />
          <span className="sr-only">(yeni sekmede açılır)</span>
        </a>
      </div>

      <nav aria-label="Bölüm" className="mt-8 flex gap-1 border-b border-border">
        {[
          { key: "mezunlar", label: "Mezunlar", count: pendingAlumni },
          { key: "ilanlar", label: "Staj ve iş ilanları", count: 0 },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/yonetim/mezun-agi?sekme=${item.key}`}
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

      {tab === "ilanlar" && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-5 md:p-6">
          <h2 className="mb-4 font-semibold text-foreground">Yeni ilan</h2>
          <OpportunityForm />
        </section>
      )}

      <nav aria-label="Duruma göre filtrele" className="mt-6 flex flex-wrap gap-2">
        {(tab === "ilanlar" ? OPPORTUNITY_FILTERS : ALUMNI_FILTERS).map((filter) => {
          const active = (tab === "ilanlar" ? opportunityFilter.key : alumniFilter.key) === filter.key;
          const count =
            tab === "ilanlar"
              ? opportunities.filter((opportunity) => opportunityGroup(opportunity) === filter.key).length
              : alumni.filter((alumnus) => (filter as (typeof ALUMNI_FILTERS)[number]).statuses.includes(alumnus.status)).length;
          return (
            <Link
              key={filter.key}
              href={`/yonetim/mezun-agi?sekme=${tab}&durum=${filter.key}`}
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

      <div className="mt-6">
        {tab === "mezunlar" ? (
          visibleAlumni.length ? (
            <div className="space-y-4">
              {visibleAlumni.map((alumnus) => (
                <AlumnusCard key={alumnus.profile_id} alumnus={alumnus} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede mezun yok.</p>
          )
        ) : visibleOpportunities.length ? (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {visibleOpportunities.map((opportunity) => (
              <OpportunityRowCard key={opportunity.id} opportunity={opportunity} />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede ilan yok.</p>
        )}
      </div>
    </div>
  );
}
