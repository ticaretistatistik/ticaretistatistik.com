import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { ProjectEditor } from "@/components/admin/project/project-editor";
import { requireRole } from "@/lib/auth";
import { getPeopleOptions, readMembers } from "@/lib/admin-data";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Projeyi düzenle" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditProjectPage(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string; ekip?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const session = await requireRole();
  if (!session) return null;
  if (!UUID.test(params.id)) notFound();

  const [{ data: project }, people] = await Promise.all([
    (await createClient()).from("projects").select("*, project_members(person_key, role, position, authors(profile_id))").eq("id", params.id).maybeSingle(),
    getPeopleOptions(),
  ]);
  if (!project) notFound();

  const { project_members, ...row } = project;
  const { members, isMember } = readMembers(project_members, session.user.id);
  const isAuthor = session.role === "author";
  // Yayındaki projeler herkese açık; yazar yalnızca kendi açtığı ya da ekibinde olduğu projeyi açabilir
  if (isAuthor && row.created_by !== session.user.id && !isMember) notFound();

  return (
    <div>
      <Link href="/yonetim/projeler" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Projeler
      </Link>
      {isAuthor && !["draft", "review"].includes(row.publish_status) ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <h1 className="mt-4 font-serif text-2xl text-foreground">{row.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Bu proje yayında. Değişiklik için bir editöre ya da yöneticiye başvur.</p>
        </div>
      ) : (
        <ProjectEditor
          project={row}
          members={members}
          people={people}
          role={session.role}
          savedIntent={searchParams.kaydedildi}
          teamError={searchParams.ekip === "hata"}
        />
      )}
    </div>
  );
}
