import { NextResponse } from "next/server";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

export const revalidate = 3600;

const LIMIT = 4000;

/** Site araması için yayınlanmış blog yazıları ve projeler (içerik ilk 4000 karakterle sınırlı). */
export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ posts: [], projects: [], terms: [] });

  const supabase = createPublicClient();
  const [posts, projects, terms] = await Promise.all([
    supabase.from("posts").select("slug, title, description, content, published_at").eq("status", "published").order("published_at", { ascending: false }),
    supabase.from("projects").select("slug, title, summary, content, start_date").eq("publish_status", "published").order("start_date", { ascending: false }),
    supabase.from("glossary_terms").select("slug, term, en, definition, example").eq("status", "published"),
  ]);

  return NextResponse.json({
    posts: (posts.data ?? []).map((post) => ({
      slug: post.slug,
      title: post.title,
      description: post.description ?? "",
      content: post.content.slice(0, LIMIT),
      permalink: `/blog/${post.slug}`,
    })),
    projects: (projects.data ?? []).map((project) => ({
      slug: project.slug,
      title: project.title,
      description: project.summary,
      content: project.content.slice(0, LIMIT),
      permalink: `/projeler/${project.slug}`,
    })),
    terms: (terms.data ?? []).map((term) => ({
      slug: term.slug,
      title: term.en ? `${term.term} (${term.en})` : term.term,
      description: term.definition.slice(0, 200),
      content: `${term.definition} ${term.example}`.slice(0, LIMIT),
      permalink: `/sozluk/${term.slug}`,
    })),
  });
}
