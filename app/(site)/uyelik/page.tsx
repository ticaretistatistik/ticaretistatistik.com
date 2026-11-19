import type { Metadata } from "next";
import { ArrowLeftRight, CheckCircle2, Trash2 } from "lucide-react";
import { FormShell, Notice } from "@/app/(site)/mentorluk/form-shell";
import { MemberCard } from "@/components/membership/member-card";
import { MemberForm } from "@/components/membership/member-form";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill } from "@/components/mentorship/parts";
import { requireSession } from "@/lib/auth";
import { MEMBER_STATE, memberState, validUntilLabel, type MemberCardData, type MemberRow } from "@/lib/membership";
import { LEGAL } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";
import { deleteMembership, switchMembershipAccount } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Üyelik kartım", robots: { index: false } };

const FLASH: Record<string, string> = {
  "basvuru=alindi": "Başvurun alındı. Topluluk yönetimi onayladığında kartın burada görünecek.",
  "kayit=silindi": "Üyelik kaydın silindi.",
};

function toCard(member: MemberRow, expired: boolean): MemberCardData {
  return {
    fullName: member.full_name,
    department: member.department,
    classYear: member.class_year,
    unit: member.unit,
    positionTitle: member.position_title,
    photoUrl: member.photo_url,
    memberNo: member.member_no ?? 0,
    validUntil: member.valid_until ?? "",
    cardCode: member.card_code,
    expired,
  };
}

const INTRO = {
  none: "Başvurunu gönder; topluluk yönetimi onayladığında QR kodlu dijital kartın burada açılır.",
  pending: "Başvurun topluluk yönetiminde. Onaylandığında kartın burada görünecek.",
  active: "Kartını etkinliklerde gösterebilir, QR kodunu okutabilir ya da telefonuna indirebilirsin.",
  expired: "Kartının süresi doldu. Yeni dönem için bilgilerini kontrol edip üyeliğini yenile.",
  rejected: "Başvurun onaylanmadı. Bilgilerini düzenleyip yeniden başvurabilirsin.",
  inactive: "Üyeliğin şu an pasif.",
};

export default async function MembershipPage(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const { user, profile } = await requireSession("/uyelik");
  const { data: member } = await (await createClient()).from("members").select("*").eq("profile_id", user.id).maybeSingle();

  const state = member ? memberState(member) : null;
  const flash = Object.entries(searchParams)
    .map(([key, value]) => FLASH[`${key}=${value}`])
    .find(Boolean);

  return (
    <FormShell backHref="/hesabim" backLabel="Hesabım" eyebrow="Topluluk üyeliği" title={state === "active" || state === "expired" ? "Üyelik kartım" : "Topluluğa üye ol"} intro={INTRO[state ?? "none"]}>
      {/* Üyelik Google hesabına bağlıdır: yanlış hesapla giren kişi kartını neden göremediğini anlasın */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
        <p className="min-w-0 text-muted-foreground">
          Giriş yapılan hesap: <span className="break-all font-medium text-foreground">{user.email}</span>
          {!member && <span className="mt-0.5 block text-xs">Daha önce başvurduysan kartın, başvurduğun Gmail hesabında görünür.</span>}
        </p>
        <ConfirmButton
          action={switchMembershipAccount}
          fields={{}}
          className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          <ArrowLeftRight className="h-4 w-4" />
          Hesap değiştir
        </ConfirmButton>
      </div>

      {flash && (
        <p role="status" className="mb-8 flex items-start gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          {flash}
        </p>
      )}

      {!member && <MemberForm defaultName={profile?.full_name ?? ""} submitLabel="Başvurumu gönder" />}

      {member && state === "pending" && (
        <Notice title="Başvurun inceleniyor">
          <Pill tone={MEMBER_STATE.pending.tone}>{MEMBER_STATE.pending.label}</Pill>
          <p className="mt-4">
            {member.full_name} · {member.department} · {member.class_year}
          </p>
        </Notice>
      )}

      {member && state === "active" && (
        <>
          <MemberCard card={toCard(member, false)} />
          <p className="mt-6 text-center text-xs text-muted-foreground">Kartın {validUntilLabel(member.valid_until ?? "")} tarihine kadar geçerli.</p>
        </>
      )}

      {member && state === "expired" && (
        <>
          <MemberCard card={toCard(member, true)} />
          <div className="mt-10 border-t border-border pt-8">
            <h2 className="mb-5 font-semibold text-foreground">Üyeliğimi yenile</h2>
            <MemberForm member={member} submitLabel="Yenileme başvurusu gönder" />
          </div>
        </>
      )}

      {member && state === "rejected" && (
        <>
          {member.review_note && <p className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">Yönetimin notu: {member.review_note}</p>}
          <MemberForm member={member} submitLabel="Yeniden başvur" />
        </>
      )}

      {member && state === "inactive" && (
        <Notice title="Üyeliğin pasif">
          <p>
            Yeniden aktif olmak için <a href={`mailto:${LEGAL.email}`} className="font-medium text-brand-accent underline-offset-4 hover:underline">{LEGAL.email}</a> adresine yazabilirsin.
          </p>
          {member.review_note && <p className="mt-3">Yönetimin notu: {member.review_note}</p>}
        </Notice>
      )}

      {member && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <p className="max-w-md text-xs text-muted-foreground">Kaydını silersen kartın hemen geçersiz olur ve üye numaran kullanılmaz.</p>
          <ConfirmButton
            action={deleteMembership}
            fields={{}}
            confirm="Üyelik kaydın kalıcı olarak silinsin mi? Kartın geçersiz olur."
            className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
            Kaydımı sil
          </ConfirmButton>
        </div>
      )}
    </FormShell>
  );
}
