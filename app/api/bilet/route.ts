import { NextResponse } from "next/server";
import type { TicketView } from "@/lib/ticket";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

// Sağ alttaki duyuru bileti. Zamanlama (görünme aralığı) veritabanında uygulanır;
// yanıt en fazla 60 sn önbellekte kalır, panelden kaydedilince hemen yenilenir.
export const revalidate = 60;

export async function GET() {
  if (!isSupabaseConfigured()) return NextResponse.json({ ticket: null });

  const { data } = await createPublicClient()
    .from("site_tickets")
    .select("id, kicker, title, event_at, location, cta_label, url, theme, updated_at")
    .order("show_from", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const ticket: TicketView | null = data
    ? {
        id: data.id,
        kicker: data.kicker,
        title: data.title,
        eventAt: data.event_at,
        location: data.location,
        ctaLabel: data.cta_label,
        url: data.url,
        theme: data.theme,
        updatedAt: data.updated_at,
      }
    : null;
  return NextResponse.json({ ticket });
}
