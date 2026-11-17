import type { Metadata } from "next";
import Link from "next/link";
import { MentorForm } from "@/components/mentorship/forms";
import { requireSession } from "@/lib/auth";
import { MENTOR_STATUS } from "@/lib/mentorship";
import { createClient } from "@/lib/supabase/server";
import { FormShell, Notice, primaryButton } from "../form-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mentör ol", robots: { index: false } };

export default async function BecomeMentorPage() {
  const { user, profile } = await requireSession("/mentorluk/mentor-ol");
  const { data: mentor } = await createClient().from("mentors").select("status").eq("profile_id", user.id).maybeSingle();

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
        <MentorForm mode="apply" defaultName={profile?.full_name ?? ""} />
      )}
    </FormShell>
  );
}
