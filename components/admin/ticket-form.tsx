"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CalendarPlus, Check, CheckCircle2, Loader2 } from "lucide-react";
import { saveTicket, type TicketFormState } from "@/app/yonetim/bilet/actions";
import { TicketArt } from "@/components/ticket/ticket-art";
import { TICKET_THEMES, fromLocalInput, toLocalInput, type TicketRow, type TicketTheme } from "@/lib/ticket";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { fieldClass, labelClass } from "./form-parts";

export interface UpcomingEvent {
  id: string;
  title: string;
  startsAt: string;
  location: string;
}

function Field({ id, label, hint, children, className }: { id: string; label: ReactNode; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function Submit({ isNew }: { isNew: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {isNew ? "Bileti oluştur" : "Kaydet"}
    </button>
  );
}

const empty = { kicker: "Davetlisin", title: "", event_at: "", location: "", cta_label: "Yerini ayırt", url: "", theme: "krem" as TicketTheme, show_from: "", show_until: "" };

/** Duyuru bileti formu: canlı önizleme ve yaklaşan etkinlikten doldurma. */
export function TicketForm({ ticket, events = [] }: { ticket?: TicketRow; events?: UpcomingEvent[] }) {
  const [state, action] = useActionState<TicketFormState, FormData>(saveTicket, { status: "idle", version: 0 });
  const initial = ticket
    ? {
        kicker: ticket.kicker,
        title: ticket.title,
        event_at: toLocalInput(ticket.event_at),
        location: ticket.location ?? "",
        cta_label: ticket.cta_label,
        url: ticket.url,
        theme: ticket.theme,
        show_from: toLocalInput(ticket.show_from),
        show_until: toLocalInput(ticket.show_until),
      }
    : empty;
  const [values, setValues] = useState(initial);
  const [active, setActive] = useState(ticket?.active ?? true);
  const prefix = ticket ? `bilet-${ticket.id}` : "yeni";
  const set = (key: keyof typeof empty) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues({ ...values, [key]: event.target.value });

  // Yeni bilet oluşturulunca form boşalsın
  useEffect(() => {
    if (state.status === "saved" && !ticket) {
      setValues(empty);
      setActive(true);
    }
  }, [state, ticket]);

  function fillFromEvent(id: string) {
    const event = events.find((item) => item.id === id);
    if (!event) return;
    const at = toLocalInput(event.startsAt);
    setValues({
      ...values,
      title: event.title.slice(0, 80),
      event_at: at,
      location: event.location.slice(0, 60),
      url: `/etkinlikler/${encodeURIComponent(event.id)}`,
      // Etkinlik başladığında bilet kendiliğinden kalksın
      show_until: values.show_until || at,
    });
  }

  return (
    <form
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      {ticket && <input type="hidden" name="id" value={ticket.id} />}
      <input type="hidden" name="theme" value={values.theme} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
        {events.length > 0 && (
          <div className="sm:col-span-6">
            <label htmlFor={`${prefix}-event`} className={cn(labelClass, "inline-flex items-center gap-1.5")}>
              <CalendarPlus className="h-4 w-4 text-brand-accent" />
              Yaklaşan bir etkinlikten doldur
            </label>
            <select id={`${prefix}-event`} defaultValue="" onChange={(event) => fillFromEvent(event.target.value)} className={cn(fieldClass, "mt-1.5")}>
              <option value="">Etkinlik seç (isteğe bağlı)</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title} — {new Date(event.startsAt).toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "Europe/Istanbul" })}
                </option>
              ))}
            </select>
          </div>
        )}
        <Field id={`${prefix}-kicker`} label="Üst etiket" className="sm:col-span-2">
          <input id={`${prefix}-kicker`} name="kicker" value={values.kicker} onChange={set("kicker")} maxLength={24} className={fieldClass} />
        </Field>
        <Field id={`${prefix}-title`} label="Başlık" className="sm:col-span-4">
          <input id={`${prefix}-title`} name="title" value={values.title} onChange={set("title")} maxLength={80} placeholder="ör. Veri Bilimine Giriş Atölyesi" className={fieldClass} />
        </Field>
        <Field id={`${prefix}-event_at`} label="Etkinlik tarihi ve saati" hint="İsteğe bağlı; bilette gün ve saat olarak görünür." className="sm:col-span-3">
          <input id={`${prefix}-event_at`} name="event_at" type="datetime-local" value={values.event_at} onChange={set("event_at")} className={fieldClass} />
        </Field>
        <Field id={`${prefix}-location`} label="Yer" hint="İsteğe bağlı" className="sm:col-span-3">
          <input id={`${prefix}-location`} name="location" value={values.location} onChange={set("location")} maxLength={60} placeholder="ör. Sütlüce Yerleşkesi" className={fieldClass} />
        </Field>
        <Field id={`${prefix}-cta_label`} label="Düğme yazısı" className="sm:col-span-2">
          <input id={`${prefix}-cta_label`} name="cta_label" value={values.cta_label} onChange={set("cta_label")} maxLength={24} className={fieldClass} />
        </Field>
        <Field id={`${prefix}-url`} label="Bağlantı" hint="Kayıt formu (https://…) ya da site içi sayfa (/etkinlikler/…)" className="sm:col-span-4">
          <input id={`${prefix}-url`} name="url" value={values.url} onChange={set("url")} inputMode="url" className={cn(fieldClass, "font-mono text-xs")} />
        </Field>

        <fieldset className="sm:col-span-6">
          <legend className={labelClass}>Renk</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(TICKET_THEMES) as TicketTheme[]).map((key) => {
              const theme = TICKET_THEMES[key];
              const selected = values.theme === key;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setValues({ ...values, theme: key })}
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border px-3 text-sm transition-colors",
                    selected ? "border-brand-accent bg-brand-accent/10 font-medium text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="h-5 w-5 rounded-full border-2" style={{ background: theme.paper, borderColor: theme.ink }} />
                  {theme.label}
                  {selected && <Check className="h-3.5 w-3.5" />}
                </button>
              );
            })}
          </div>
        </fieldset>

        <Field id={`${prefix}-show_from`} label="Görünmeye başlasın" hint="Boşsa hemen" className="sm:col-span-3">
          <input id={`${prefix}-show_from`} name="show_from" type="datetime-local" value={values.show_from} onChange={set("show_from")} className={fieldClass} />
        </Field>
        <Field id={`${prefix}-show_until`} label="Görünmeyi bıraksın" hint="Boşsa kapatılana kadar" className="sm:col-span-3">
          <input id={`${prefix}-show_until`} name="show_until" type="datetime-local" value={values.show_until} min={values.show_from || undefined} onChange={set("show_until")} className={fieldClass} />
        </Field>

        <div className="flex flex-wrap items-center gap-4 sm:col-span-6">
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input type="checkbox" name="active" checked={active} onChange={(event) => setActive(event.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
            Etkin
          </label>
          <Submit isNew={!ticket} />
          <span aria-live="polite" className="text-sm">
            {state.status === "saved" && state.message && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {state.message}
              </span>
            )}
            {state.status === "error" && state.message && (
              <span role="alert" className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4" />
                {state.message}
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Canlı önizleme */}
      <div className="xl:sticky xl:top-8 xl:self-start">
        <p className={labelClass}>Önizleme</p>
        <div className="mt-2 flex min-h-[13rem] items-center justify-center overflow-hidden rounded-2xl border border-dashed border-border bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] p-6 [background-size:14px_14px]">
          <div className="-rotate-3">
            <TicketArt
              ticket={{
                id: ticket?.id ?? "0000",
                kicker: values.kicker,
                title: values.title,
                eventAt: fromLocalInput(values.event_at),
                location: values.location || null,
                ctaLabel: values.cta_label,
                url: values.url,
                theme: values.theme,
              }}
            />
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Sitede sağ altta, sayfa açıldıktan kısa süre sonra kayarak gelir. Ziyaretçi kapatırsa, bilet güncellenene kadar ona tekrar gösterilmez.</p>
      </div>
    </form>
  );
}
