// Etkinlik kayıt formlarını herkese açık sayfalar için okur (etiketli önbellek; kayıt ve panel işlemleri yeniler).
import { EVENT_FORMS_TAG, formAvailability, parseQuestions, type EventFormRow, type EventQuestion, type FormAvailability } from "@/lib/event-registration";
import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

export type PublicEventForm = Pick<EventFormRow, "event_uid" | "title" | "starts_at" | "location" | "is_open" | "access" | "capacity" | "closes_at"> & {
  questions: EventQuestion[];
  registered: number;
  waitlisted: number;
  availability: FormAvailability;
};

const COLUMNS = "event_uid, title, starts_at, location, is_open, access, capacity, closes_at, questions";

async function load(fresh: boolean, uid?: string): Promise<PublicEventForm[]> {
  if (!isSupabaseConfigured()) return [];
  const client = createPublicClient(fresh ? { fresh: true } : { tags: [EVENT_FORMS_TAG] });
  const formsQuery = client.from("event_forms").select(COLUMNS);
  const [forms, counts] = await Promise.all([uid ? formsQuery.eq("event_uid", uid) : formsQuery, client.rpc("event_registration_counts")]);
  if (forms.error || counts.error) {
    console.error("Etkinlik kayıt formları okunamadı:", forms.error?.message ?? counts.error?.message);
    return [];
  }
  const byUid = new Map((counts.data ?? []).map((row) => [row.event_uid, row]));
  return (forms.data ?? []).map((form) => {
    const count = byUid.get(form.event_uid);
    const registered = count?.registered ?? 0;
    return {
      ...form,
      questions: parseQuestions(form.questions),
      registered,
      waitlisted: count?.waitlisted ?? 0,
      availability: formAvailability(form, registered),
    };
  });
}

/** Etkinlik kartları için tüm formların özeti (takvim kimliğine göre). */
export async function getEventFormIndex(): Promise<Map<string, PublicEventForm>> {
  return new Map((await load(false)).map((form) => [form.event_uid, form]));
}

/** Tek etkinliğin formu. `fresh`: kayıt sayfası gibi anlık doğruluk gereken yerlerde önbelleği atlar. */
export async function getEventForm(uid: string, options: { fresh?: boolean } = {}): Promise<PublicEventForm | null> {
  return (await load(Boolean(options.fresh), uid))[0] ?? null;
}
