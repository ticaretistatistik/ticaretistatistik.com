import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PostEditor } from "@/components/admin/post-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Yeni yazı" };

export default async function NewPostPage() {
  const session = await requireRole();
  if (!session) return null;

  const { data: authors } = await (await createClient()).from("authors").select("key, name").order("name");

  return (
    <div>
      <Link href="/yonetim/yazilar" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Yazılar
      </Link>
      <PostEditor authors={authors ?? []} role={session.role} />
    </div>
  );
}
