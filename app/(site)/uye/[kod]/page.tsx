import type { Metadata } from "next";
import { AlertTriangle, BadgeCheck, ShieldX } from "lucide-react";
import { UserAvatar } from "@/components/admin/user-avatar";
import { CARD_CODE_PATTERN, cardPhotoUrl, dutyLines, memberNoLabel, validUntilLabel } from "@/lib/membership";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
// Kart kodu adreste olduğu için arama motorlarına ve dış sitelere aktarılmaz
export const metadata: Metadata = { title: "Üyelik doğrulama", robots: { index: false, follow: false }, referrer: "no-referrer" };

const checkedAt = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Istanbul" });

async function verify(code: string) {
  if (!CARD_CODE_PATTERN.test(code) || !isSupabaseConfigured()) return null;
  const { data } = await createPublicClient({ fresh: true }).rpc("verify_member_card", { code }).maybeSingle();
  return data;
}

const RESULT = {
  valid: { icon: BadgeCheck, title: "Geçerli üye", text: "Bu kart İstatistik Topluluğu üyesine aittir.", box: "border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" },
  expired: { icon: AlertTriangle, title: "Süresi dolmuş", text: "Bu kartın geçerlilik süresi sona ermiş.", box: "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200" },
  invalid: { icon: ShieldX, title: "Kart doğrulanamadı", text: "Bu kod geçerli bir üyelik kartına ait değil.", box: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300" },
};

export default async function VerifyMemberPage(props: { params: Promise<{ kod: string }> }) {
  const params = await props.params;
  const member = await verify(params.kod);
  const result = RESULT[member ? (member.is_valid ? "valid" : "expired") : "invalid"];
  const Icon = result.icon;
  const duty = member ? dutyLines(member.position_title, member.unit) : null;

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-14 sm:px-6">
      <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-brand-accent">Üyelik doğrulama</p>
      <div className="mt-5 overflow-hidden rounded-3xl border border-border bg-card">
        <div className={cn("flex items-center gap-3 border-b px-6 py-5", result.box)}>
          <Icon className="h-7 w-7 shrink-0" />
          <div>
            <h1 className="text-lg font-semibold text-current">{result.title}</h1>
            <p className="text-sm">{result.text}</p>
          </div>
        </div>
        {member && (
          <div className="flex items-center gap-4 px-6 py-6">
            <UserAvatar name={member.full_name} src={member.photo_url ? cardPhotoUrl(member.photo_url) : null} size="lg" className="!h-20 !w-20 text-xl" />
            <div className="min-w-0">
              <p className="font-serif text-2xl leading-tight text-foreground">{member.full_name}</p>
              {duty && <p className="mt-1 text-sm font-semibold text-brand-accent">{[duty.title, duty.subtitle].filter(Boolean).join(" · ")}</p>}
              <p className="mt-1 font-mono text-xs text-muted-foreground">ÜYE NO {memberNoLabel(member.member_no)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Geçerlilik: {validUntilLabel(member.valid_until)}</p>
            </div>
          </div>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">Sorgulama zamanı: {checkedAt.format(new Date())}</p>
    </section>
  );
}
