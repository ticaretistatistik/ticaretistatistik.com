import { cache } from "react";
import { compareTerms, type GlossaryTerm } from "@/lib/glossary";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

/** Yayındaki terimler, Türk alfabesine göre sıralı. */
export const getPublishedTerms = cache(async (): Promise<GlossaryTerm[]> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient()
    .from("glossary_terms")
    .select("id, slug, term, en, definition, example, related, contributors")
    .eq("status", "published");
  if (error || !data) return [];
  return [...data].sort(compareTerms);
});

export const getPublishedTerm = cache(async (slug: string) => (await getPublishedTerms()).find((term) => term.slug === slug) ?? null);

/** Önbelleği atlayarak tek terim (öneri formu: düzeltilecek terim her zaman güncel olmalı). */
export async function getPublishedTermFresh(slug: string): Promise<GlossaryTerm | null> {
  if (!isSupabaseConfigured()) return null;
  const { data } = await createPublicClient({ fresh: true })
    .from("glossary_terms")
    .select("id, slug, term, en, definition, example, related, contributors")
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}
