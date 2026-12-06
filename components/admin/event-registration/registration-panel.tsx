import Link from "next/link";
import { AlertCircle, Award, CheckCircle2, ExternalLink, LogIn, Search, Trash2, Undo2, UserCheck, XCircle } from "lucide-react";
import { updateRegistration } from "@/app/yonetim/etkinlikler/kayit-actions";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill } from "@/components/mentorship/parts";
import {
  REGISTRATION_STATE,
  answerOf,
  dateTimeLabel,
  parseQuestions,
  registerHref,
  registrationState,
  type RegistrationRow,
  type RegistrationState,
} from "@/lib/event-registration";
import { createClient } from "@/lib/supabase/server";
import { toLocalInput } from "@/lib/ticket";
import { cn } from "@/lib/utils";
import { Card } from "../form-parts";
import { DoorLink } from "./door-link";
import { ExportButton } from "./export-button";
import { EventFormSettings } from "./form-settings";

const FILTERS: { key: string; label: string; match: (row: RegistrationRow) => boolean }[] = [
  { key: "aktif", label: "Tümü", match: (row) => row.status !== "cancelled" },
  { key: "kayitli", label: "Kayıtlı", match: (row) => row.status === "registered" && !row.checked_in_at },
  { key: "yedek", label: "Yedek", match: (row) => row.status === "waitlisted" },
  { key: "katildi", label: "Katıldı", match: (row) => Boolean(row.checked_in_at) },
  { key: "iptal", label: "İptal", match: (row) => row.status === "cancelled" },
];

const OK: Record<string, string> = {
  cancel: "Kayıt iptal edildi; yer açıldıysa sıradaki yedek kayıtlı oldu.",
  "check-in": "Giriş işaretlendi.",
  "undo-check-in": "Giriş geri alındı.",
  delete: "Kayıt silindi.",
  "link-hazir": "Yoklama linki hazır.",
  "link-kapandi": "Yoklama linki kapatıldı.",
};

const ERR: Record<string, string> = {
  yetki: "Bu işlem için yetkin yok.",
  islem: "İşlem yapılamadı; kayıt değişmiş olabilir.",
  yoklama: "Yoklama linki güncellenemedi.",
};

const smallButton =
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-3 text-xs font-semibold text-foreground transition-colors hover:bg-muted";

const SOURCE_LABEL = { form: "Form", walk_in: "Kapıda eklendi" } as const;

export async function RegistrationPanel({
  uid,
  title,
  startsAt,
  searchParams,
}: {
  uid: string;
  title: string;
  startsAt: string | null;
  searchParams: Record<string, string | undefined>;
}) {
  const supabase = await createClient();
  const [{ data: form }, { data: door }, { data: registrations }] = await Promise.all([
    supabase.from("event_forms").select("*").eq("event_uid", uid).maybeSingle(),
    supabase.from("event_door_tokens").select("token").eq("event_uid", uid).maybeSingle(),
    supabase.from("event_registrations").select("*").eq("event_uid", uid).order("queued_at").order("id"),
  ]);
  const rows = registrations ?? [];
  const questions = parseQuestions(form?.questions);

  const filter = FILTERS.find((item) => item.key === searchParams.durum) ?? FILTERS[0];
  const query = (searchParams.q ?? "").trim().toLocaleLowerCase("tr");
  const shown = rows.filter(filter.match).filter((row) => !query || `${row.full_name} ${row.email ?? ""}`.toLocaleLowerCase("tr").includes(query));
  const count = (key: string) => rows.filter(FILTERS.find((item) => item.key === key)!.match).length;
  const registered = rows.filter((row) => row.status === "registered").length;
  const attended = count("katildi");
  const waitlistOrder = rows.filter((row) => row.status === "waitlisted").map((row) => row.id);

  const flash = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: ERR[searchParams.hata] ?? ERR.islem } : null;
  const stateOf = (row: RegistrationRow): RegistrationState => registrationState(row);

  const exportHeader = ["Ad Soyad", "E-posta", "Bölüm / kurum", "Sınıf", "Telefon", "Durum", "Kayıt zamanı", "Giriş zamanı", "Kaynak", ...questions.map((question) => question.label)];
  const exportRows = rows.map((row) => [
    row.full_name,
    row.email ?? "",
    row.department ?? "",
    row.class_year ?? "",
    row.phone ?? "",
    REGISTRATION_STATE[stateOf(row)].label,
    dateTimeLabel(row.created_at),
    row.checked_in_at ? dateTimeLabel(row.checked_in_at) : "",
    SOURCE_LABEL[row.source],
    ...questions.map((question) => answerOf(row.answers, question)),
  ]);

  const base = `/yonetim/etkinlikler/${encodeURIComponent(uid)}?sekme=kayit`;

  return (
    <div className="space-y-6">
      {flash?.text && (
        <p
          role="status"
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            flash.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {flash.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          {flash.text}
        </p>
      )}

      {form && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Kayıtlı", value: form.capacity ? `${registered}/${form.capacity}` : String(registered) },
            { label: "Yedek", value: String(count("yedek")) },
            { label: "Katıldı", value: String(attended) },
            { label: "İptal", value: String(count("iptal")) },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-border bg-card px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
              <p className="mt-1 font-serif text-2xl text-foreground">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      <Card
        title="Kayıt formu"
        hint={form ? undefined : "Bu etkinlik için henüz form yok. Ayarları kaydettiğinde form oluşur; açık işaretlenene kadar sitede görünmez."}
        action={
          form?.is_open ? (
            <Link href={registerHref(uid)} target="_blank" className="inline-flex items-center gap-1 text-sm font-medium text-brand-accent hover:underline">
              Formu gör
              <ExternalLink className="h-4 w-4" />
            </Link>
          ) : undefined
        }
      >
        <EventFormSettings
          eventUid={uid}
          startsAtLocal={startsAt ? toLocalInput(startsAt) : ""}
          hasRegistrations={rows.length > 0}
          initial={
            form
              ? { isOpen: form.is_open, access: form.access, capacity: form.capacity, closesAt: toLocalInput(form.closes_at), questions }
              : null
          }
        />
      </Card>

      {form && (
        <Card title="Yoklama linki" hint="Kapıdaki gönüllüler bu linkle hesap açmadan giriş kartlarını ve üyelik kartlarını okutur.">
          <DoorLink eventUid={uid} token={door?.token ?? null} />
        </Card>
      )}

      {form && (
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-foreground">Katılımcılar</h2>
            <div className="flex flex-wrap gap-2">
              <ExportButton title={title} header={exportHeader} rows={exportRows} />
              {attended > 0 ? (
                <Link
                  href={`/yonetim/belgeler?etkinlik=${encodeURIComponent(uid)}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-4 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid dark:hover:bg-brand-light"
                >
                  <Award className="h-4 w-4" />
                  Katılım belgesi oluştur ({attended})
                </Link>
              ) : (
                <span className="inline-flex h-10 items-center gap-2 rounded-full border border-dashed border-border px-4 text-sm text-muted-foreground" title="Yoklamada giriş yapanlar için belge oluşturulur">
                  <Award className="h-4 w-4" />
                  Belge için yoklama gerekli
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <nav aria-label="Durum" className="flex flex-wrap gap-1.5">
              {FILTERS.map((item) => (
                <Link
                  key={item.key}
                  href={`${base}&durum=${item.key}${query ? `&q=${encodeURIComponent(searchParams.q ?? "")}` : ""}`}
                  aria-current={item.key === filter.key ? "page" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    item.key === filter.key ? "border-brand-accent bg-brand-accent/10 text-brand-accent" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label} <span className="opacity-70">{count(item.key)}</span>
                </Link>
              ))}
            </nav>
            <form action="" className="relative">
              <input type="hidden" name="sekme" value="kayit" />
              <input type="hidden" name="durum" value={filter.key} />
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                name="q"
                defaultValue={searchParams.q ?? ""}
                placeholder="Ad ya da e-posta ara"
                className="h-9 w-56 rounded-full border border-border bg-background pl-9 pr-3 text-sm focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
              />
            </form>
          </div>

          {shown.length ? (
            <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
              {shown.map((row) => {
                const state = stateOf(row);
                const fields = { event_uid: uid, id: row.id, durum: filter.key };
                const position = row.status === "waitlisted" ? waitlistOrder.indexOf(row.id) + 1 : 0;
                const answered = questions.filter((question) => answerOf(row.answers, question));
                return (
                  <li key={row.id} className="px-4 py-3.5">
                    <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">{row.full_name}</span>
                          <Pill tone={REGISTRATION_STATE[state].tone}>{position ? `Yedek · ${position}. sıra` : REGISTRATION_STATE[state].label}</Pill>
                          {row.source === "walk_in" && <Pill tone="muted">Kapıda eklendi</Pill>}
                          {!row.profile_id && row.source === "form" && <Pill tone="muted">Girişsiz</Pill>}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {[row.email, row.department, row.class_year, row.phone].filter(Boolean).join(" · ")}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Kayıt: {dateTimeLabel(row.created_at)}
                          {row.checked_in_at && ` · Giriş: ${dateTimeLabel(row.checked_in_at)}`}
                        </p>
                        {answered.length > 0 && (
                          <details className="mt-2 text-sm">
                            <summary className="cursor-pointer text-xs font-medium text-brand-accent">Cevaplar ({answered.length})</summary>
                            <dl className="mt-2 space-y-1.5 rounded-lg bg-muted/50 p-3">
                              {answered.map((question) => (
                                <div key={question.id}>
                                  <dt className="text-xs text-muted-foreground">{question.label}</dt>
                                  <dd className="text-foreground">{answerOf(row.answers, question)}</dd>
                                </div>
                              ))}
                            </dl>
                          </details>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {row.status !== "cancelled" &&
                          (row.checked_in_at ? (
                            <ConfirmButton action={updateRegistration} fields={{ ...fields, intent: "undo-check-in" }} className={smallButton}>
                              <Undo2 className="h-3.5 w-3.5" />
                              Girişi geri al
                            </ConfirmButton>
                          ) : (
                            <ConfirmButton action={updateRegistration} fields={{ ...fields, intent: "check-in" }} className={smallButton}>
                              <UserCheck className="h-3.5 w-3.5" />
                              Giriş yaptı
                            </ConfirmButton>
                          ))}
                        {row.status !== "cancelled" && !row.checked_in_at && (
                          <ConfirmButton
                            action={updateRegistration}
                            fields={{ ...fields, intent: "cancel" }}
                            confirm={`${row.full_name} kaydı iptal edilsin mi? Yer açılırsa sıradaki yedek kayıtlı olur.`}
                            className={smallButton}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            İptal et
                          </ConfirmButton>
                        )}
                        <ConfirmButton
                          action={updateRegistration}
                          fields={{ ...fields, intent: "delete" }}
                          confirm={`${row.full_name} kaydı kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`}
                          className={cn(smallButton, "hover:border-rose-500/40 hover:text-rose-600")}
                          label="Kaydı sil"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
              {rows.length ? "Bu filtrede kayıt yok." : (
                <span className="inline-flex items-center gap-1.5">
                  <LogIn className="h-4 w-4" />
                  Henüz kimse kaydolmadı.
                </span>
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
