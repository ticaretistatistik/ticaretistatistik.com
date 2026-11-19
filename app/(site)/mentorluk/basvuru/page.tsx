import type { Metadata } from "next";
import Link from "next/link";
import { MentorshipRequestForm } from "@/components/mentorship/forms";
import { requireSession } from "@/lib/auth";
import { getPublicMentors } from "@/lib/mentorship-data";
import { createClient } from "@/lib/supabase/server";
import { FormShell, Notice, primaryButton } from "../form-shell";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mentör talep et", robots: { index: false } };

export default async function MentorshipRequestPage(props: { searchParams: Promise<{ mentor?: string }> }) {
  const searchParams = await props.searchParams;
  const next = `/mentorluk/basvuru${searchParams.mentor ? `?mentor=${encodeURIComponent(searchParams.mentor)}` : ""}`;
  const { user, profile } = await requireSession(next);

  const [{ data: open }, mentors] = await Promise.all([
    (await createClient()).from("mentorship_requests").select("id").eq("student_id", user.id).in("status", ["pending", "matched", "active"]).maybeSingle(),
    getPublicMentors(),
  ]);

  return (
    <FormShell
      eyebrow="Mentörlük başvurusu"
      title="Mentör talep et"
      intro="Hedefini ve ilgi alanlarını yaz; birim başvurunu inceleyip seni uygun bir mentörle eşleştirsin. Başvurunun durumunu Hesabım sayfasından takip edebilirsin."
    >
      {open ? (
        <Notice
          title="Zaten açık bir başvurun var"
          action={
            <Link href="/hesabim" className={primaryButton}>
              Başvurumu görüntüle
            </Link>
          }
        >
          Aynı anda tek başvuru yapılabilir. Mevcut başvurun tamamlandığında ya da geri çektiğinde yeniden başvurabilirsin.
        </Notice>
      ) : (
        <MentorshipRequestForm defaultName={profile?.full_name ?? ""} mentors={mentors} preferredId={searchParams.mentor} />
      )}
    </FormShell>
  );
}
