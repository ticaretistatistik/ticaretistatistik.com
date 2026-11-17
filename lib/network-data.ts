import { cache } from "react";
import type { Alumnus, Opportunity } from "@/lib/network";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

/** Herkese açık mezun rehberi (onaylı, listede görünmeyi seçen; gizlenen alanlar boş). */
export const getPublicAlumni = cache(async (): Promise<Alumnus[]> => {
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await createPublicClient().rpc("list_public_alumni");
  if (error || !data) return [];
  return data.map((row) => ({
    id: row.profile_id,
    name: row.full_name,
    gradYear: row.grad_year,
    degree: row.degree,
    role: row.job_title,
    company: row.company,
    sector: row.sector || "Diğer",
    city: row.city,
    image: row.photo_url,
    linkedin: row.linkedin_url,
    mentor: row.is_mentor,
    mentorHref: row.is_mentor && row.mentor_available ? `/mentorluk/basvuru?mentor=${row.profile_id}` : null,
  }));
});

/** Yayındaki ve süresi geçmemiş ilanlar; son başvurusu en yakın olan önce. */
export const getOpenOpportunities = cache(async (): Promise<Opportunity[]> => {
  if (!isSupabaseConfigured()) return [];
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
  const { data, error } = await createPublicClient()
    .from("opportunities")
    .select("id, title, company, type, location, deadline, url, description")
    .eq("published", true)
    .or(`deadline.is.null,deadline.gte.${today}`)
    .order("deadline", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (error || !data) return [];
  return data;
});
