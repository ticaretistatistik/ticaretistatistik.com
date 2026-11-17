import { cache } from "react";
import type { PublicMentor } from "@/lib/mentorship";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

/** Herkese açık mentör listesi (onaylı ve listede görünmeyi seçenler; iletişim bilgisi yok). */
export const getPublicMentors = cache(async (): Promise<PublicMentor[]> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient().rpc("list_public_mentors");
  if (error || !data) return [];
  // Önce kontenjanı açık olanlar
  return [...data].sort((a, b) => Number(b.accepting && b.open_slots > 0) - Number(a.accepting && a.open_slots > 0));
});
