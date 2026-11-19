import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { FormShell } from "@/app/(site)/mentorluk/form-shell";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill } from "@/components/mentorship/parts";
import { AlumniForm } from "@/components/network/alumni-form";
import { requireSession } from "@/lib/auth";
import { ALUMNI_STATUS } from "@/lib/network";
import { createClient } from "@/lib/supabase/server";
import { deleteAlumniProfile } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mezun ağına katıl", robots: { index: false } };

export default async function JoinNetworkPage() {
  const { user, profile } = await requireSession("/mezun-agi/katil");
  const supabase = await createClient();
  const [{ data: alumnus }, { data: mentor }] = await Promise.all([
    supabase.from("alumni").select("*").eq("profile_id", user.id).maybeSingle(),
    supabase.from("mentors").select("profile_id").eq("profile_id", user.id).maybeSingle(),
  ]);

  return (
    <FormShell
      backHref="/mezun-agi"
      backLabel="Mezun ve sektör ağı"
      eyebrow="Mezun rehberi"
      title={alumnus ? "Mezun profilim" : "Mezun ağına katıl"}
      intro={
        alumnus
          ? "Rehberde görünen bilgilerini buradan güncelleyebilir ya da kaydını tamamen silebilirsin."
          : "Profilin topluluk yönetimi onayladıktan sonra mezun rehberinde görünür. Hangi bilgilerinin görüneceğini sen seçersin; e-posta adresin hiçbir zaman yayınlanmaz."
      }
    >
      {alumnus && (
        <div className="mb-8 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 text-sm">
          <Pill tone={ALUMNI_STATUS[alumnus.status].tone}>{ALUMNI_STATUS[alumnus.status].label}</Pill>
          <span className="text-muted-foreground">
            {alumnus.status === "pending"
              ? "Profilin onay bekliyor; onaylanınca rehberde görünecek."
              : alumnus.status === "approved"
                ? alumnus.listed
                  ? "Profilin rehberde görünüyor."
                  : "Profilin onaylı ama rehberde gizli."
                : alumnus.review_note ?? ""}
          </span>
        </div>
      )}
      <AlumniForm alumnus={alumnus ?? undefined} defaultName={profile?.full_name ?? ""} isMentor={Boolean(mentor)} />
      {alumnus && (
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
          <p className="max-w-md text-xs text-muted-foreground">Kaydını silersen rehberden hemen kalkar. Mentör kaydın varsa o ayrıca durur.</p>
          <ConfirmButton
            action={deleteAlumniProfile}
            fields={{}}
            confirm="Mezun kaydın kalıcı olarak silinsin mi?"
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
