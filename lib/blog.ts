import { cache } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

type PostRow = Database["public"]["Tables"]["posts"]["Row"];
type AuthorRow = Database["public"]["Tables"]["authors"]["Row"];

export interface BlogPost {
  slug: string;
  title: string;
  description: string | null;
  content: string;
  coverUrl: string | null;
  tags: string[];
  authorKeys: string[];
  publishedAt: string;
  permalink: string;
}

export interface BlogAuthor {
  key: string;
  name: string;
  title: string | null;
  url: string | null;
  imageUrl: string | null;
}

export const blogPermalink = (slug: string) => `/blog/${slug}`;

function toPost(row: Pick<PostRow, "slug" | "title" | "description" | "cover_url" | "tags" | "author_keys" | "published_at"> & { content?: string }): BlogPost {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    content: row.content ?? "",
    coverUrl: row.cover_url,
    tags: row.tags,
    authorKeys: row.author_keys,
    publishedAt: row.published_at ?? new Date(0).toISOString(),
    permalink: blogPermalink(row.slug),
  };
}

const LIST_COLUMNS = "slug, title, description, cover_url, tags, author_keys, published_at" as const;

/** Yayınlanmış yazılar, yeniden eskiye. Veritabanına ulaşılamazsa boş liste döner. */
export const getPublishedPosts = cache(async (limit?: number): Promise<BlogPost[]> => {
  if (!isSupabaseConfigured()) return [];
  let query = createPublicClient()
    .from("posts")
    .select(LIST_COLUMNS)
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) {
    console.error("[blog] yazılar okunamadı:", error.message);
    return [];
  }
  return data.map(toPost);
});

export const getPublishedPost = cache(async (slug: string): Promise<BlogPost | null> => {
  if (!isSupabaseConfigured()) return null;
  const { data, error } = await createPublicClient()
    .from("posts")
    .select(`${LIST_COLUMNS}, content`)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  if (error) {
    console.error("[blog] yazı okunamadı:", error.message);
    return null;
  }
  return data ? toPost(data) : null;
});

export const getBlogAuthors = cache(async (): Promise<Record<string, BlogAuthor>> => {
  if (!isSupabaseConfigured()) return {};
  const { data, error } = await createPublicClient().from("authors").select("key, name, title, url, image_url");
  if (error) {
    console.error("[blog] yazarlar okunamadı:", error.message);
    return {};
  }
  return Object.fromEntries(
    data.map((row: Pick<AuthorRow, "key" | "name" | "title" | "url" | "image_url">) => [
      row.key,
      { key: row.key, name: row.name, title: row.title, url: row.url, imageUrl: row.image_url },
    ]),
  );
});

/** Yaklaşık okuma süresi (dakika), dakikada ~200 kelime. */
export function readingMinutes(content: string) {
  const words = content.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
