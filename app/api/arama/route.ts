import { NextResponse } from "next/server";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

export const revalidate = 3600;

/** Site araması için yayınlanmış blog yazıları (içerik ilk 4000 karakterle sınırlı). */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ posts: [] });

  const { data, error } = await createPublicClient()
    .from("posts")
    .select("slug, title, description, content, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  if (error) return NextResponse.json({ posts: [] }, { status: 200 });

  return NextResponse.json({
    posts: data.map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description ?? "",
      content: post.content.slice(0, 4000),
      permalink: `/blog/${post.slug}`,
    })),
  });
}
