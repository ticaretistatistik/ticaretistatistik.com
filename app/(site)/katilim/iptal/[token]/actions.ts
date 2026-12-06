"use server";

import { revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendPendingEmails } from "@/lib/email/outbox";
import { CODE_PATTERN, EVENT_FORMS_TAG, cancelHref } from "@/lib/event-registration";
import { createAdminClient } from "@/lib/supabase/admin";

/** E-postadaki iptal bağlantısı: kodu bilen (e-postanın sahibi) kaydı iptal eder. */
export async function cancelByToken(formData: FormData) {
  const token = String(formData.get("token") ?? "").toLowerCase();
  if (!CODE_PATTERN.test(token)) redirect("/etkinlikler");

  const admin = createAdminClient();
  const { data: row } = await admin
    .from("event_registrations")
    .select("id, event_uid, event_forms!inner(starts_at)")
    .eq("cancel_token", token)
    .maybeSingle();
  if (!row) redirect(cancelHref(token));
  if (new Date(row.event_forms.starts_at).getTime() <= Date.now()) redirect(`${cancelHref(token)}?hata=basladi`);

  const { data } = await admin
    .from("event_registrations")
    .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
    .eq("id", row.id)
    .neq("status", "cancelled")
    .is("checked_in_at", null)
    .select("id");
  if (!data?.length) redirect(cancelHref(token));

  revalidateTag(EVENT_FORMS_TAG, "max");
  after(() => sendPendingEmails(row.event_uid));
  redirect(`${cancelHref(token)}?durum=iptal`);
}
