import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProjectEditor } from "@/components/admin/project/project-editor";
import { requireRole } from "@/lib/auth";
import { getPeopleOptions } from "@/lib/admin-data";

export const metadata: Metadata = { title: "Yeni proje" };

export default async function NewProjectPage() {
  const session = await requireRole();
  if (!session) return null;

  return (
    <div>
      <Link href="/yonetim/projeler" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Projeler
      </Link>
      <ProjectEditor people={await getPeopleOptions()} role={session.role} />
    </div>
  );
}
