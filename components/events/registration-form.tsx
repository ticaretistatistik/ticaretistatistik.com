"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { registerForEvent, type RegistrationFormState } from "@/app/(site)/etkinlikler/[id]/kayit/actions";
import { fieldClass, labelClass } from "@/components/admin/form-parts";
import { Turnstile } from "@/components/forms/turnstile";
import { EVENT_CLASS_YEARS, EVENT_CONSENT_TEXT, MAX_ANSWER_LENGTH, YES_NO, answerField, type EventQuestion } from "@/lib/event-registration";
import { keepValues } from "@/lib/keep-form-values";
import { cn } from "@/lib/utils";

function Field({ id, label, hint, error, children, className }: { id: string; label: ReactNode; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
      {error && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
    </div>
  );
}

function Submit({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-accent px-7 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

function Choices({ question, options, error }: { question: EventQuestion; options: readonly string[]; error?: string }) {
  const name = answerField(question);
  return (
    <fieldset>
      <legend className={labelClass}>
        {question.label}
        {!question.required && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(isteğe bağlı)</span>}
      </legend>
      <div className={cn("mt-2 gap-2", question.type === "yesno" ? "flex flex-wrap" : "grid grid-cols-1 sm:grid-cols-2")}>
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors hover:border-foreground/20 has-[:checked]:border-brand-accent has-[:checked]:bg-brand-accent/5"
          >
            <input type="radio" name={name} value={option} className="h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
            {option}
          </label>
        ))}
      </div>
      {error && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{error}</p>}
    </fieldset>
  );
}

export interface RegistrationDefaults {
  fullName?: string;
  department?: string;
  classYear?: string;
}

/** Etkinlik kayıt formu: sabit alanlar, etkinliğe özel sorular ve KVKK onayı. */
export function RegistrationForm({
  eventUid,
  questions,
  accountEmail,
  siteKey,
  defaults,
  waitlist,
}: {
  eventUid: string;
  questions: EventQuestion[];
  /** Giriş yapan kullanıcının e-postası; boşsa girişsiz kayıt (Turnstile ile) */
  accountEmail: string | null;
  siteKey: string | null;
  defaults?: RegistrationDefaults;
  waitlist: boolean;
}) {
  const [state, action] = useActionState<RegistrationFormState, FormData>(registerForEvent, { status: "idle", version: 0 });
  const errors = state.fieldErrors ?? {};
  const guest = !accountEmail;

  return (
    <form
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="space-y-6"
      noValidate
    >
      <input type="hidden" name="event_uid" value={eventUid} />
      {guest && (
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">Web siteniz</label>
          <input id="website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-6">
        <Field id="full_name" label="Ad soyad" error={errors.full_name} className="sm:col-span-3">
          <input id="full_name" name="full_name" defaultValue={defaults?.fullName} maxLength={80} autoComplete="name" className={fieldClass} />
        </Field>
        <Field id="email" label="E-posta" hint={guest ? "Giriş kartın ve bilgilendirmeler buraya gelir." : "Google hesabından alınır."} error={errors.email} className="sm:col-span-3">
          {guest ? (
            <input id="email" name="email" type="email" maxLength={254} autoComplete="email" inputMode="email" className={fieldClass} />
          ) : (
            <input id="email" value={accountEmail} readOnly disabled className={cn(fieldClass, "cursor-not-allowed opacity-70")} />
          )}
        </Field>
        <Field id="department" label="Bölüm / kurum" hint="Okul dışından katılıyorsan kurumunu yaz." error={errors.department} className="sm:col-span-4">
          <input id="department" name="department" defaultValue={defaults?.department} maxLength={80} placeholder="ör. İstatistik" className={fieldClass} />
        </Field>
        <Field id="class_year" label="Sınıf" error={errors.class_year} className="sm:col-span-2">
          <select id="class_year" name="class_year" defaultValue={defaults?.classYear && (EVENT_CLASS_YEARS as readonly string[]).includes(defaults.classYear) ? defaults.classYear : ""} className={fieldClass}>
            <option value="" disabled>
              Seç
            </option>
            {EVENT_CLASS_YEARS.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
        </Field>
        <Field id="phone" label="Telefon" hint="İsteğe bağlı; etkinlikte acil bir değişiklik olursa." error={errors.phone} className="sm:col-span-3">
          <input id="phone" name="phone" type="tel" maxLength={20} autoComplete="tel" inputMode="tel" placeholder="05xx xxx xx xx" className={fieldClass} />
        </Field>
      </div>

      {questions.length > 0 && (
        <div className="space-y-5 border-t border-border pt-6">
          {questions.map((question) =>
            question.type === "text" ? (
              <Field
                key={question.id}
                id={answerField(question)}
                label={
                  <>
                    {question.label}
                    {!question.required && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(isteğe bağlı)</span>}
                  </>
                }
                error={errors[answerField(question)]}
              >
                <input id={answerField(question)} name={answerField(question)} maxLength={MAX_ANSWER_LENGTH} className={fieldClass} />
              </Field>
            ) : (
              <Choices key={question.id} question={question} options={question.type === "yesno" ? YES_NO : question.options} error={errors[answerField(question)]} />
            ),
          )}
        </div>
      )}

      <div>
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
          <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
          <span>
            {EVENT_CONSENT_TEXT}
            <a href="/kvkk" target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs font-medium text-brand-accent underline-offset-4 hover:underline">
              KVKK Aydınlatma Metni
              <span className="sr-only"> (yeni sekmede açılır)</span>
            </a>
          </span>
        </label>
        {errors.consent && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{errors.consent}</p>}
      </div>

      {guest && siteKey && (
        <div>
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />
            Robot doğrulaması (Cloudflare Turnstile)
          </p>
          <Turnstile siteKey={siteKey} resetKey={state.version ?? 0} />
        </div>
      )}

      {state.status === "error" && state.message && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.message}
        </p>
      )}
      <Submit>{waitlist ? "Yedek listeye yazıl" : "Kaydol"}</Submit>
    </form>
  );
}
