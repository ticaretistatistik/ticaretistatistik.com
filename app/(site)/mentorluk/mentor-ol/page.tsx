import type { Metadata } from "next";
import Link from "next/link";
import { MentorForm } from "@/components/mentorship/forms";
import { requireSession } from "@/lib/auth";
import { MENTOR_STATUS } from "@/lib/mentorship";
import { createClient } from "@/lib/supabase/server";
import { FormShell, Notice, primaryButton } from "../form-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mentör ol", robots: { index: false } };

export default async function BecomeMentorPage(props: { searchParams: Promise<{ mezun?: string }> }) {
  const searchParams = await props.searchParams;
  const { user, profile } = await requireSession("/mentorluk/mentor-ol");
  const supabase = await createClient();
  const [{ data: mentor }, { data: alumnus }] = await Promise.all([
    supabase.from("mentors").select("status").eq("profile_id", user.id).maybeSingle(),
    supabase.from("alumni").select("full_name, job_title, company, sector, grad_year, linkedin_url").eq("profile_id", user.id).maybeSingle(),
  ]);

  return (
    <FormShell
      eyebrow="Mentör başvurusu"
      title="Mentör ol"
      intro="Deneyimini öğrencilerle paylaş. Topluluk yönetimi başvurunu onayladıktan sonra profilin mentör listesinde görünür ve mentör panelin açılır. Profil fotoğrafı olarak Google fotoğrafın kullanılır."
    >
      {mentor ? (
        <Notice
          title={MENTOR_STATUS[mentor.status].label}
          action={
            <Link href={mentor.status === "approved" ? "/mentor" : "/hesabim"} className={primaryButton}>
              {mentor.status === "approved" ? "Mentör paneline git" : "Hesabıma git"}
            </Link>
          }
        >
          Zaten bir mentör kaydın var.
        </Notice>
      ) : (
        <>
          {searchParams.mezun && (
            <p role="status" className="mb-6 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200">
              Mezun profilin alındı. Mentör başvurun için bilgilerini aşağıya aktardık; destek verebileceğin konuları ve kısa tanıtımını ekle.
            </p>
          )}
          <MentorForm mode="apply" defaultName={profile?.full_name ?? ""} prefill={alumnus ? { ...alumnus, is_alumni: true } : undefined} />
        </>
      )}
    </FormShell>
  );
}
