import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";
import { PostEditor } from "@/components/admin/post-editor";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Yazıyı düzenle" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditPostPage(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const session = await requireRole();
  if (!session) return null;
  if (!UUID.test(params.id)) notFound();

  const supabase = await createClient();
  const [{ data: post }, { data: authors }] = await Promise.all([
    supabase.from("posts").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("authors").select("key, name").order("name"),
  ]);
  // Yazar yalnızca kendi yazısını düzenleyebilir (başkalarının yayınlanmış yazıları herkese açık olsa da)
  if (!post || (session.role === "author" && post.created_by !== session.user.id)) notFound();

  return (
    <div>
      <Link href="/yonetim/yazilar" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Yazılar
      </Link>
      {session.role === "author" && !["draft", "review"].includes(post.status) ? (
        <div className="mx-auto max-w-lg rounded-3xl border border-border bg-card p-8 text-center">
          <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
          <h1 className="mt-4 font-serif text-2xl text-foreground">{post.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">Bu yazı yayında. Değişiklik için bir editöre ya da yöneticiye başvur.</p>
        </div>
      ) : (
        <PostEditor post={post} authors={authors ?? []} role={session.role} savedIntent={searchParams.kaydedildi} />
      )}
    </div>
  );
}
