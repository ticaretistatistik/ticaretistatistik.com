/**
 * YALNIZCA SUNUCUDA: kapıdaki yoklama linkinin işlemleri.
 *
 * Link hesapsız açıldığı için her işlem önce linkin kodunu (event_door_tokens) doğrular ve
 * yalnızca o etkinliğin kayıtlarında çalışır. Gönüllüye yalnızca ad, durum ve giriş zamanı
 * gösterilir; e-posta, telefon ve cevaplar dönmez. Yazma gizli anahtarla yapılır.
 */
import { CODE_PATTERN, parseScannedCode } from "@/lib/event-registration";
import { createAdminClient } from "@/lib/supabase/admin";

export interface DoorEvent {
  uid: string;
  title: string;
  startsAt: string;
  location: string | null;
  capacity: number | null;
}

export interface DoorEntry {
  id: string;
  name: string;
  status: "registered" | "waitlisted";
  checkedInAt: string | null;
  walkIn: boolean;
}

export type DoorResult =
  | { kind: "ok"; name: string; id: string }
  | { kind: "already"; name: string; at: string }
  | { kind: "waitlisted"; name: string; id: string }
  | { kind: "cancelled"; name: string }
  | { kind: "member-unregistered"; name: string; memberCode: string }
  | { kind: "other-event" }
  | { kind: "not-found" }
  | { kind: "added"; name: string }
  | { kind: "error"; message: string }
  /** Yalnızca listeyi yenileme (sonuç gösterilmez) */
  | { kind: "idle" };

type Admin = ReturnType<typeof createAdminClient>;

export async function doorEvent(token: string): Promise<DoorEvent | null> {
  if (!CODE_PATTERN.test(token)) return null;
  const { data } = await createAdminClient()
    .from("event_door_tokens")
    .select("event_uid, event_forms!inner(title, starts_at, location, capacity)")
    .eq("token", token)
    .maybeSingle();
  if (!data) return null;
  const form = data.event_forms;
  return { uid: data.event_uid, title: form.title, startsAt: form.starts_at, location: form.location, capacity: form.capacity };
}

/** Kapıdaki liste: iptal edilmemiş kayıtlar, yalnızca adlar. */
export async function doorEntries(uid: string): Promise<DoorEntry[]> {
  const { data } = await createAdminClient()
    .from("event_registrations")
    .select("id, full_name, status, checked_in_at, source")
    .eq("event_uid", uid)
    .neq("status", "cancelled")
    .order("full_name");
  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.full_name,
    status: row.status === "waitlisted" ? "waitlisted" : "registered",
    checkedInAt: row.checked_in_at,
    walkIn: row.source === "walk_in",
  }));
}

const VIA = { pass: "pass", member: "member_card" } as const;

/** Kayıtlıysa girişini işaretler (aynı anda iki okutmada yalnızca biri işaretler). */
async function checkIn(admin: Admin, uid: string, row: { id: string; full_name: string; status: string; checked_in_at: string | null }, via: string): Promise<DoorResult> {
  if (row.status === "cancelled") return { kind: "cancelled", name: row.full_name };
  if (row.status === "waitlisted") return { kind: "waitlisted", name: row.full_name, id: row.id };
  if (row.checked_in_at) return { kind: "already", name: row.full_name, at: row.checked_in_at };
  const { data } = await admin
    .from("event_registrations")
    .update({ checked_in_at: new Date().toISOString(), checked_in_via: via })
    .eq("id", row.id)
    .eq("event_uid", uid)
    .eq("status", "registered")
    .is("checked_in_at", null)
    .select("id")
    .maybeSingle();
  if (data) return { kind: "ok", name: row.full_name, id: row.id };
  const { data: fresh } = await admin.from("event_registrations").select("checked_in_at").eq("id", row.id).maybeSingle();
  return fresh?.checked_in_at ? { kind: "already", name: row.full_name, at: fresh.checked_in_at } : { kind: "error", message: "Giriş işaretlenemedi; tekrar dene." };
}

/** Üyelik kartının sahibi ve hesabının e-postası (kartı onaylı olmalı). */
async function memberByCard(admin: Admin, code: string) {
  const { data: member } = await admin.from("members").select("profile_id, full_name, department, class_year").eq("card_code", code).eq("status", "approved").maybeSingle();
  if (!member) return null;
  const { data } = await admin.auth.admin.getUserById(member.profile_id);
  return { ...member, email: data.user?.email?.toLowerCase() ?? null };
}

/** Üyenin bu etkinlikteki kaydı: önce hesabına bağlı olan, yoksa aynı e-postayla girişsiz yapılmış olan. */
async function findMemberRegistration(admin: Admin, uid: string, member: { profile_id: string; email: string | null }) {
  const columns = "id, full_name, status, checked_in_at";
  const { data: own } = await admin.from("event_registrations").select(columns).eq("event_uid", uid).eq("profile_id", member.profile_id).maybeSingle();
  if (own || !member.email) return own;
  const { data: byEmail } = await admin.from("event_registrations").select(columns).eq("event_uid", uid).eq("email", member.email).maybeSingle();
  return byEmail;
}

/** Okutulan QR: giriş kartı ya da üyelik kartı. */
export async function scan(uid: string, text: string): Promise<DoorResult> {
  const parsed = parseScannedCode(text);
  if (!parsed) return { kind: "not-found" };
  const admin = createAdminClient();

  if (parsed.kind === "pass") {
    const { data: row } = await admin.from("event_registrations").select("id, event_uid, full_name, status, checked_in_at").eq("pass_code", parsed.code).maybeSingle();
    if (!row) return { kind: "not-found" };
    if (row.event_uid !== uid) return { kind: "other-event" };
    return checkIn(admin, uid, row, VIA.pass);
  }

  const member = await memberByCard(admin, parsed.code);
  if (!member) return { kind: "not-found" };
  const row = await findMemberRegistration(admin, uid, member);
  if (!row) return { kind: "member-unregistered", name: member.full_name, memberCode: parsed.code };
  return checkIn(admin, uid, row, VIA.member);
}

/** Listeden elle giriş (kamera çalışmazsa). */
export async function manualCheckIn(uid: string, id: string): Promise<DoorResult> {
  const admin = createAdminClient();
  const { data: row } = await admin.from("event_registrations").select("id, full_name, status, checked_in_at").eq("id", id).eq("event_uid", uid).maybeSingle();
  if (!row) return { kind: "not-found" };
  return checkIn(admin, uid, row, "manual");
}

/** Kapıya gelen yedeği içeri alır (kontenjanı aşabilir). */
export async function admitWaitlisted(uid: string, id: string): Promise<DoorResult> {
  const { data } = await createAdminClient()
    .from("event_registrations")
    .update({ status: "registered", checked_in_at: new Date().toISOString(), checked_in_via: "manual" })
    .eq("id", id)
    .eq("event_uid", uid)
    .eq("status", "waitlisted")
    .select("full_name")
    .maybeSingle();
  return data ? { kind: "ok", name: data.full_name, id } : { kind: "error", message: "Bu kişi artık yedek listede değil." };
}

/** Kayıtsız gelen kişiyi ekler ve girişini işaretler. Üyelik kartından gelirse bilgiler üyelikten dolar. */
export async function addWalkIn(uid: string, input: { name?: string; memberCode?: string }): Promise<DoorResult> {
  const admin = createAdminClient();
  const now = new Date().toISOString();

  if (input.memberCode) {
    if (!CODE_PATTERN.test(input.memberCode)) return { kind: "not-found" };
    const member = await memberByCard(admin, input.memberCode);
    if (!member) return { kind: "not-found" };
    const existing = await findMemberRegistration(admin, uid, member);
    if (existing) {
      // İptal etmiş ya da yedekte bekleyen üye kapıya geldi: kaydını açıp girişini işaretle
      const { error } = await admin
        .from("event_registrations")
        .update({ status: "registered", cancelled_at: null, checked_in_at: existing.checked_in_at ?? now, checked_in_via: "walk_in" })
        .eq("id", existing.id);
      return error ? { kind: "error", message: "Kişi eklenemedi." } : { kind: "added", name: existing.full_name };
    }
    const { error } = await admin.from("event_registrations").insert({
      event_uid: uid,
      profile_id: member.profile_id,
      source: "walk_in",
      status: "registered",
      full_name: member.full_name,
      email: member.email,
      department: member.department,
      class_year: member.class_year,
      checked_in_at: now,
      checked_in_via: "walk_in",
    });
    return error ? { kind: "error", message: "Kişi eklenemedi." } : { kind: "added", name: member.full_name };
  }

  const name = (input.name ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  if (name.length < 2) return { kind: "error", message: "Ad soyad yaz." };
  const { error } = await admin.from("event_registrations").insert({ event_uid: uid, source: "walk_in", status: "registered", full_name: name, checked_in_at: now, checked_in_via: "walk_in" });
  return error ? { kind: "error", message: "Kişi eklenemedi." } : { kind: "added", name };
}
