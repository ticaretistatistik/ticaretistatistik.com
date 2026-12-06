/**
 * YALNIZCA SUNUCUDA: etkinlik e-postalarının gönderim kuyruğu ("outbox").
 *
 * Gönderilecek e-posta ayrı bir tabloda tutulmaz; kaydın `*_sent_at` sütunu boşsa e-posta
 * bekliyordur. Her satır önce koşullu güncellemeyle sahiplenilir (aynı anda çalışan iki tarama
 * aynı e-postayı iki kez göndermesin), gönderim başarısızsa sahiplik geri alınır.
 * Yedekten çıkma hangi yoldan olursa olsun (iptal, kontenjan artışı, hesap silme) e-postası
 * buradan gider: her kayıt/panel işleminden sonra after() ile ve günlük cron'da çalışır.
 */
import { createAdminClient } from "@/lib/supabase/admin";
import { isEmailConfigured, sendEmail, type EmailMessage } from "./send";
import { confirmationEmail, promotionEmail, reminderEmail, type EmailEvent, type EmailRegistration } from "./templates";

const BATCH = 50;
const SELECT = "id, email, full_name, status, pass_code, cancel_token, event_forms!inner(title, starts_at, location)";

type Admin = ReturnType<typeof createAdminClient>;
type SentColumn = "confirmation_sent_at" | "promotion_sent_at" | "reminder_sent_at";

interface Row {
  id: string;
  email: string | null;
  full_name: string;
  status: EmailRegistration["status"];
  pass_code: string;
  cancel_token: string;
  event_forms: EmailEvent;
}

async function claim(admin: Admin, id: string, column: SentColumn, extra: Partial<Record<SentColumn, string>> = {}) {
  const { data } = await admin
    .from("event_registrations")
    .update({ [column]: new Date().toISOString(), ...extra })
    .eq("id", id)
    .is(column, null)
    .select("id")
    .maybeSingle();
  return Boolean(data);
}

async function release(admin: Admin, id: string, columns: SentColumn[]) {
  const reset: Partial<Record<SentColumn, null>> = {};
  for (const column of columns) reset[column] = null;
  await admin.from("event_registrations").update(reset).eq("id", id);
}

async function deliver(admin: Admin, row: Row, column: SentColumn, build: (registration: EmailRegistration, event: EmailEvent) => EmailMessage, extra: SentColumn[] = []) {
  if (!row.email) return;
  const now = new Date().toISOString();
  if (!(await claim(admin, row.id, column, Object.fromEntries(extra.map((name) => [name, now]))))) return;
  // Etkinlik geçtiyse göndermeden kuyruktan düşür
  if (new Date(row.event_forms.starts_at).getTime() < Date.now()) return;
  const ok = await sendEmail(build({ ...row, email: row.email }, row.event_forms));
  if (!ok) await release(admin, row.id, [column, ...extra]);
}

/** Bekleyen onay ve "yer açıldı" e-postalarını gönderir. */
export async function sendPendingEmails(eventUid?: string) {
  if (!isEmailConfigured()) return;
  const admin = createAdminClient();

  let confirmations = admin
    .from("event_registrations")
    .select(SELECT)
    .eq("source", "form")
    .in("status", ["registered", "waitlisted"])
    .not("email", "is", null)
    .is("confirmation_sent_at", null)
    .order("created_at")
    .limit(BATCH);
  if (eventUid) confirmations = confirmations.eq("event_uid", eventUid);
  const { data: toConfirm } = await confirmations;
  for (const row of (toConfirm ?? []) as Row[]) {
    // Kayıtlı olarak onay alan kişiye ayrıca "yer açıldı" e-postası gitmez
    await deliver(admin, row, "confirmation_sent_at", confirmationEmail, row.status === "registered" ? ["promotion_sent_at"] : []);
  }

  let promotions = admin
    .from("event_registrations")
    .select(SELECT)
    .eq("status", "registered")
    .not("email", "is", null)
    .not("promoted_at", "is", null)
    .not("confirmation_sent_at", "is", null)
    .is("promotion_sent_at", null)
    .order("promoted_at")
    .limit(BATCH);
  if (eventUid) promotions = promotions.eq("event_uid", eventUid);
  const { data: toPromote } = await promotions;
  for (const row of (toPromote ?? []) as Row[]) {
    await deliver(admin, row, "promotion_sent_at", promotionEmail);
  }
}

/** Önümüzdeki `hours` saat içinde başlayan etkinliklerin kayıtlı katılımcılarına hatırlatma (günlük cron). */
export async function sendReminders(hours = 30) {
  if (!isEmailConfigured()) return 0;
  const admin = createAdminClient();
  const now = new Date();
  const until = new Date(now.getTime() + hours * 3600_000);
  const { data } = await admin
    .from("event_registrations")
    .select(SELECT)
    .eq("status", "registered")
    .not("email", "is", null)
    .is("reminder_sent_at", null)
    .is("checked_in_at", null)
    .gte("event_forms.starts_at", now.toISOString())
    .lte("event_forms.starts_at", until.toISOString())
    .limit(500);
  const rows = (data ?? []) as Row[];
  for (const row of rows) await deliver(admin, row, "reminder_sent_at", reminderEmail);
  return rows.length;
}
