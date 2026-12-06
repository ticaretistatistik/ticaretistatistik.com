import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { getEvents } from "@/lib/calendar";
import { sendPendingEmails, sendReminders } from "@/lib/email/outbox";
import { EVENT_FORMS_TAG } from "@/lib/event-registration";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

/** Vercel Cron isteği `Authorization: Bearer $CRON_SECRET` başlığıyla gelir. */
function authorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Günlük iş (vercel.json → crons): kayıt formlarındaki etkinlik adı, tarihi ve yerini takvimden
 * tazeler, önümüzdeki 30 saatte başlayan etkinlikler için hatırlatma ve bekleyen e-postaları gönderir.
 */
export async function GET(request: NextRequest) {
  if (!authorized(request)) return new Response("Yetkisiz", { status: 401 });

  const admin = createAdminClient();
  const [events, { data: forms }] = await Promise.all([getEvents(), admin.from("event_forms").select("event_uid, title, starts_at, location")]);
  const byUid = new Map(events.map((event) => [event.id, event]));

  let synced = 0;
  for (const form of forms ?? []) {
    const event = byUid.get(form.event_uid);
    if (!event) continue;
    const next = {
      title: event.title.slice(0, 200) || form.title,
      starts_at: event.rawDate.toISOString(),
      location: event.location && event.location !== "Konum belirtilmedi" ? event.location.slice(0, 300) : null,
    };
    if (next.title === form.title && new Date(next.starts_at).getTime() === new Date(form.starts_at).getTime() && next.location === form.location) continue;
    const { error } = await admin.from("event_forms").update(next).eq("event_uid", form.event_uid);
    if (!error) synced += 1;
  }
  if (synced) revalidateTag(EVENT_FORMS_TAG, "max");

  await sendPendingEmails();
  const reminders = await sendReminders();
  return Response.json({ synced, reminders });
}
