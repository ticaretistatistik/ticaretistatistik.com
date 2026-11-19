import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, AlertTriangle, CheckCircle2, Mail, Trash2 } from "lucide-react";
import { MemberDutyForm } from "@/components/admin/member-duty-form";
import { UserAvatar } from "@/components/admin/user-avatar";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill, shortDate } from "@/components/mentorship/parts";
import { requireRole } from "@/lib/auth";
import { MEMBER_STATE, dutyLines, memberNoLabel, memberState, validUntilLabel, type MemberRow, type MemberState } from "@/lib/membership";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { deleteMemberAction, reviewMemberAction, saveMemberDutyAction } from "./actions";

export const metadata: Metadata = { title: "Üyeler" };

const FILTERS: { key: string; label: string; states: MemberState[] }[] = [
  { key: "bekleyen", label: "Onay bekleyen", states: ["pending"] },
  { key: "aktif", label: "Aktif", states: ["active"] },
  { key: "suresi-dolan", label: "Süresi dolan", states: ["expired"] },
  { key: "diger", label: "Pasif / onaylanmayan", states: ["inactive", "rejected"] },
];

const OK: Record<string, string> = {
  approved: "Üyelik onaylandı; kart üyenin hesabında açıldı.",
  rejected: "Başvuru onaylanmadı.",
  inactive: "Üye pasife alındı; kartı artık geçersiz.",
  gorev: "Görev ve birim güncellendi; kartta görünüyor.",
  silindi: "Üyelik kaydı silindi.",
};

const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none";

export default async function MembersAdminPage(
  props: { searchParams: Promise<{ durum?: string; tamam?: string; hata?: string }> }
) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const [{ data: rows }, { data: usersData }] = await Promise.all([
    (await createClient()).from("members").select("*").order("created_at", { ascending: false }),
    // Üye e-postaları için (birim kontrolü yukarıda yapıldı)
    createAdminClient().auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const members = rows ?? [];
  const emails = new Map((usersData?.users ?? []).map((user) => [user.id, user.email ?? ""]));
  const filter = FILTERS.find((item) => item.key === searchParams.durum) ?? FILTERS[0];
  const visible = members.filter((member) => filter.states.includes(memberState(member)));
  const notice = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: "İşlem yapılamadı; sayfayı yenileyip tekrar dene." } : null;
  // Aynı kişi başka bir Gmail hesabıyla yeniden başvurmuş olabilir
  const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");

  function MemberItem({ member }: { member: MemberRow }) {
    const state = memberState(member);
    const email = emails.get(member.profile_id);
    const sameName = members.filter((other) => other.profile_id !== member.profile_id && nameKey(other.full_name) === nameKey(member.full_name));
    const fields = (status: string) => ({ profile_id: member.profile_id, status, durum: filter.key });
    const duty = dutyLines(member.position_title, member.unit);
    return (
      <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <UserAvatar name={member.full_name} src={member.photo_url} size="lg" className="!h-14 !w-14" />
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-foreground">{member.full_name}</h2>
            <p className="text-sm text-muted-foreground">
              {member.department} · {member.class_year}
            </p>
            <p className="mt-0.5 text-sm font-medium text-brand-accent">{[duty.title, duty.subtitle].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              {member.member_no !== null && <span className="font-mono">No. {memberNoLabel(member.member_no)}</span>}
              {member.valid_until && <span>Geçerlilik {validUntilLabel(member.valid_until)}</span>}
              <span>Başvuru {shortDate.format(new Date(member.created_at))}</span>
              {email && (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </a>
              )}
            </p>
          </div>
          <Pill tone={MEMBER_STATE[state].tone}>{MEMBER_STATE[state].label}</Pill>
        </div>
        {member.review_note && <p className="mt-3 text-xs text-muted-foreground">Karar notu: {member.review_note}</p>}
        {sameName.length > 0 && (
          <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />
            <span>Aynı adla başka kayıt var: {sameName.map((other) => `${emails.get(other.profile_id) || "e-posta yok"} (${MEMBER_STATE[memberState(other)].label})`).join(", ")}. Aynı kişi başka bir Gmail hesabıyla başvurmuş olabilir.</span>
          </p>
        )}

        {session?.role === "admin" && state !== "rejected" && (
          <MemberDutyForm action={saveMemberDutyAction} profileId={member.profile_id} filter={filter.key} unit={member.unit} position={member.position_title} />
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {state !== "active" && (
            <ConfirmButton action={reviewMemberAction} fields={fields("approved")} className={cn(button, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
              <CheckCircle2 className="h-4 w-4" />
              {state === "pending" ? "Onayla" : state === "expired" ? "Dönemi yenile" : "Yeniden onayla"}
            </ConfirmButton>
          )}
          {(state === "active" || state === "expired") && (
            <ConfirmButton
              action={reviewMemberAction}
              fields={fields("inactive")}
              confirm={`${member.full_name} pasife alınsın mı? Kartı geçersiz olur.`}
              className={cn(button, "border border-border text-foreground hover:bg-muted")}
            >
              Pasife al
            </ConfirmButton>
          )}
          {session?.role === "admin" && (
            <ConfirmButton
              action={deleteMemberAction}
              fields={{ profile_id: member.profile_id, durum: filter.key }}
              confirm={`${member.full_name} üyelik kaydı kalıcı olarak silinsin mi?`}
              className={cn(button, "ml-auto text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}
            >
              <Trash2 className="h-4 w-4" />
              Sil
            </ConfirmButton>
          )}
          {state === "pending" && (
            <details className="w-full">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Onaylama</summary>
              <form action={reviewMemberAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                {Object.entries(fields("rejected")).map(([name, value]) => (
                  <input key={name} type="hidden" name={name} value={value} />
                ))}
                <label htmlFor={`not-${member.profile_id}`} className="sr-only">
                  Başvurana not
                </label>
                <input id={`not-${member.profile_id}`} name="note" maxLength={500} placeholder="Başvurana kısa bir not (isteğe bağlı)" className={cn(fieldClass, "sm:flex-1")} />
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

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Üyeler</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Üyelik başvurularını onayla. Onaylanan üyeye numara verilir ve akademik yıl sonuna (31 Ağustos) kadar geçerli dijital kartı hesabında açılır.
      </p>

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
        {FILTERS.map((item) => {
          const count = members.filter((member) => item.states.includes(memberState(member))).length;
          return (
            <Link
              key={item.key}
              href={`/yonetim/uyeler?durum=${item.key}`}
              aria-current={item.key === filter.key ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
                item.key === filter.key ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
              <span className="font-mono text-[11px] opacity-70">{count}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6">
        {visible.length ? (
          <div className="space-y-4">
            {visible.map((member) => (
              <MemberItem key={member.profile_id} member={member} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede üye yok.</p>
        )}
      </div>
    </div>
  );
}
