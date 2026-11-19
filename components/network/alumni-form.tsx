"use client";

import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { saveAlumniProfile, type AlumniFormState } from "@/app/(site)/mezun-agi/actions";
import { fieldClass, labelClass } from "@/components/admin/form-parts";
import { ALUMNI_CONSENT_TEXT, DEGREES, SECTORS, type AlumniRow } from "@/lib/network";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";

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

function Toggle({ name, defaultChecked, title, hint }: { name: string; defaultChecked: boolean; title: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
      <span>
        {title}
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
    </label>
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

/** Mezun rehberi profili: ilk katılım ve düzenleme. */
export function AlumniForm({ alumnus, defaultName, isMentor }: { alumnus?: AlumniRow; defaultName?: string; isMentor: boolean }) {
  const [state, action] = useActionState<AlumniFormState, FormData>(saveAlumniProfile, { status: "idle" });
  const errors = state.fieldErrors ?? {};
  const isNew = !alumnus;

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
        <Field id="full_name" label="Ad soyad" error={errors.full_name} className="sm:col-span-3">
          <input id="full_name" name="full_name" defaultValue={alumnus?.full_name ?? defaultName} maxLength={80} autoComplete="name" className={fieldClass} />
        </Field>
        <Field id="grad_year" label="Mezuniyet yılı" error={errors.grad_year} className="sm:col-span-1">
          <input id="grad_year" name="grad_year" defaultValue={alumnus?.grad_year ?? ""} inputMode="numeric" maxLength={4} placeholder="2021" className={fieldClass} />
        </Field>
        <Field id="degree" label="Derece" error={errors.degree} className="sm:col-span-2">
          <select id="degree" name="degree" defaultValue={alumnus?.degree ?? "Lisans"} className={fieldClass}>
            {DEGREES.map((degree) => (
              <option key={degree}>{degree}</option>
            ))}
          </select>
        </Field>
        <Field id="job_title" label="Görev / unvan" className="sm:col-span-3">
          <input id="job_title" name="job_title" defaultValue={alumnus?.job_title ?? ""} maxLength={100} placeholder="ör. Risk Analisti" className={fieldClass} />
        </Field>
        <Field id="company" label="Kurum" className="sm:col-span-3">
          <input id="company" name="company" defaultValue={alumnus?.company ?? ""} maxLength={100} className={fieldClass} />
        </Field>
        <Field id="sector" label="Sektör" error={errors.sector} className="sm:col-span-3">
          <select id="sector" name="sector" defaultValue={alumnus?.sector ?? ""} className={fieldClass}>
            <option value="">Seç</option>
            {SECTORS.map((sector) => (
              <option key={sector}>{sector}</option>
            ))}
          </select>
        </Field>
        <Field id="city" label="Şehir" className="sm:col-span-3">
          <input id="city" name="city" defaultValue={alumnus?.city ?? ""} maxLength={60} placeholder="ör. İstanbul" className={fieldClass} />
        </Field>
        <Field id="linkedin_url" label="LinkedIn" error={errors.linkedin_url} className="sm:col-span-6">
          <input id="linkedin_url" name="linkedin_url" defaultValue={alumnus?.linkedin_url ?? ""} inputMode="url" placeholder="https://linkedin.com/in/…" className={cn(fieldClass, "font-mono text-xs")} />
        </Field>
      </div>

      <fieldset className="space-y-3 rounded-xl border border-border bg-background p-4">
        <legend className="px-1 text-sm font-semibold text-foreground">Rehberde neler görünsün?</legend>
        <Toggle name="listed" defaultChecked={alumnus?.listed ?? true} title="Mezun rehberinde görüneyim" hint="Kapalıysa kaydın yalnızca topluluk yönetimine görünür." />
        <Toggle name="show_company" defaultChecked={alumnus?.show_company ?? true} title="Kurumumu göster" />
        <Toggle name="show_linkedin" defaultChecked={alumnus?.show_linkedin ?? true} title="LinkedIn bağlantımı göster" />
        <Toggle name="show_photo" defaultChecked={alumnus?.show_photo ?? true} title="Google profil fotoğrafımı göster" />
        <p className="text-xs text-muted-foreground">E-posta adresin hiçbir zaman yayınlanmaz.</p>
      </fieldset>

      {isNew && !isMentor && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-brand-accent/30 bg-brand-accent/5 p-4 text-sm text-foreground">
          <input type="checkbox" name="also_mentor" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
          <span>
            Mentör de olmak istiyorum
            <span className="block text-xs text-muted-foreground">Kaydettikten sonra bu bilgilerle doldurulmuş mentör formuna geçersin.</span>
          </span>
        </label>
      )}

      {isNew && (
        <div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
            <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
            <span>
              {ALUMNI_CONSENT_TEXT}
              <span className="mt-1 block text-xs">
          <a href="/kvkk" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-accent underline-offset-4 hover:underline">
            KVKK Aydınlatma Metni
            <span className="sr-only"> (yeni sekmede açılır)</span>
          </a>
          {" · "}
          <a href="/kullanim-kosullari" target="_blank" rel="noopener noreferrer" className="font-medium text-brand-accent underline-offset-4 hover:underline">
            Kullanım Koşulları
            <span className="sr-only"> (yeni sekmede açılır)</span>
          </a>
        </span>
            </span>
          </label>
          {errors.consent && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{errors.consent}</p>}
        </div>
      )}

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            state.status === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
          )}
        >
          {state.status === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          {state.message}
        </p>
      )}
      <Submit>{isNew ? "Ağa katıl" : "Profilimi kaydet"}</Submit>
    </form>
  );
}
