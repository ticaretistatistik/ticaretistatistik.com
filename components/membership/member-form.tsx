"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { applyMembership, type MemberFormState } from "@/app/(site)/uyelik/actions";
import { fieldClass, labelClass } from "@/components/admin/form-parts";
import { CLASS_YEARS, MEMBER_CONSENT_TEXT, type MemberRow } from "@/lib/membership";
import { keepValues } from "@/lib/keep-form-values";

function Field({ id, label, error, children, className }: { id: string; label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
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

/** Üyelik başvurusu; reddedilen ya da süresi dolan üye aynı formla yeniden başvurur. */
export function MemberForm({ member, defaultName, submitLabel }: { member?: MemberRow; defaultName?: string; submitLabel: string }) {
  const [state, action] = useActionState<MemberFormState, FormData>(applyMembership, { status: "idle" });
  const errors = state.fieldErrors ?? {};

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
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-6">
        <Field id="full_name" label="Ad soyad" error={errors.full_name} className="sm:col-span-6">
          <input id="full_name" name="full_name" defaultValue={member?.full_name ?? defaultName} maxLength={80} autoComplete="name" className={fieldClass} />
        </Field>
        <Field id="department" label="Bölüm / program" error={errors.department} className="sm:col-span-4">
          <input id="department" name="department" defaultValue={member?.department ?? ""} maxLength={80} placeholder="ör. İstatistik" className={fieldClass} />
        </Field>
        <Field id="class_year" label="Sınıf" error={errors.class_year} className="sm:col-span-2">
          <select id="class_year" name="class_year" defaultValue={member?.class_year ?? ""} className={fieldClass}>
            <option value="" disabled>
              Seç
            </option>
            {CLASS_YEARS.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
        </Field>
      </div>

      {!member && (
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
            <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
            <span>
              {MEMBER_CONSENT_TEXT}
              <a href="/kvkk" target="_blank" rel="noopener noreferrer" className="mt-1 block text-xs font-medium text-brand-accent underline-offset-4 hover:underline">
                KVKK Aydınlatma Metni
                <span className="sr-only"> (yeni sekmede açılır)</span>
              </a>
            </span>
          </label>
          {errors.consent && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{errors.consent}</p>}
        </div>
      )}

      {state.status === "error" && state.message && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {state.message}
        </p>
      )}
      <Submit>{submitLabel}</Submit>
    </form>
  );
}
