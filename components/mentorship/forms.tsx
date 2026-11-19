"use client";

import { useActionState, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, Check, CheckCircle2, Loader2 } from "lucide-react";
import { submitMentorApplication, submitMentorshipRequest, updateMentorProfile, type MentorshipFormState } from "@/app/(site)/mentorluk/actions";
import { fieldClass, labelClass } from "@/components/admin/form-parts";
import { CLASS_YEARS, CONSENT_TEXT, MEETING_LABEL, TOPICS, mentorHeadline, type MeetingPref, type MentorRow, type PublicMentor } from "@/lib/mentorship";
import { SECTORS } from "@/lib/network";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{message}</p>;
}

function Field({ id, label, hint, error, children, className }: { id: string; label: ReactNode; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-1.5">{children}</div>
      <FieldError message={error} />
    </div>
  );
}

/** Çoklu seçim: işaret kutuları rozet görünümünde (klavye ile de seçilir). */
function TopicPicker({ defaultValue, error, legend }: { defaultValue: string[]; error?: string; legend: string }) {
  const [selected, setSelected] = useState(new Set(defaultValue));
  return (
    <fieldset>
      <legend className={labelClass}>{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {TOPICS.map((topic) => {
          const checked = selected.has(topic);
          return (
            <label
              key={topic}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent",
                checked ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-background text-foreground hover:bg-muted",
              )}
            >
              <input
                type="checkbox"
                name="topics"
                value={topic}
                checked={checked}
                onChange={(event) => {
                  const next = new Set(selected);
                  if (event.target.checked) next.add(topic);
                  else next.delete(topic);
                  setSelected(next);
                }}
                className="sr-only"
              />
              {checked && <Check className="h-3.5 w-3.5" />}
              {topic}
            </label>
          );
        })}
      </div>
      <FieldError message={error} />
    </fieldset>
  );
}

function MeetingSelect({ id, defaultValue }: { id: string; defaultValue: MeetingPref }) {
  return (
    <select id={id} name="meeting" defaultValue={defaultValue} className={fieldClass}>
      {(Object.keys(MEETING_LABEL) as MeetingPref[]).map((value) => (
        <option key={value} value={value}>
          {MEETING_LABEL[value]}
        </option>
      ))}
    </select>
  );
}

function Consent({ text, error }: { text: string; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm leading-relaxed text-muted-foreground">
        <input type="checkbox" name="consent" className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
        <span>
          {text}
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
      <FieldError message={error} />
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

function FormMessage({ state }: { state: MentorshipFormState }) {
  if (!state.message) return null;
  return (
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
  );
}

const noEnterSubmit = (event: React.KeyboardEvent<HTMLFormElement>) => {
  if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
};

// ---------------------------------------------------------------------
// Öğrenci başvurusu
// ---------------------------------------------------------------------
export function MentorshipRequestForm({ defaultName, mentors, preferredId }: { defaultName: string; mentors: PublicMentor[]; preferredId?: string }) {
  const [state, action] = useActionState<MentorshipFormState, FormData>(submitMentorshipRequest, { status: "idle" });
  const errors = state.fieldErrors ?? {};
  const selectable = mentors.filter((mentor) => mentor.accepting && mentor.open_slots > 0);

  return (
    <form action={action} onSubmit={keepValues(action)} onKeyDown={noEnterSubmit} className="space-y-6" noValidate>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field id="full_name" label="Ad soyad" error={errors.full_name}>
          <input id="full_name" name="full_name" defaultValue={defaultName} maxLength={80} autoComplete="name" className={fieldClass} />
        </Field>
        <Field id="class_year" label="Sınıf" error={errors.class_year}>
          <select id="class_year" name="class_year" defaultValue="" className={fieldClass}>
            <option value="" disabled>
              Seç
            </option>
            {CLASS_YEARS.map((year) => (
              <option key={year}>{year}</option>
            ))}
          </select>
        </Field>
        <Field id="program" label="Bölüm / program" className="sm:col-span-2">
          <input id="program" name="program" defaultValue="İstatistik" maxLength={100} className={fieldClass} />
        </Field>
      </div>

      <TopicPicker legend="Hangi konularda destek istiyorsun?" defaultValue={[]} error={errors.topics} />

      <Field id="goals" label="Hedefin ne?" hint="Ne öğrenmek, neye hazırlanmak istiyorsun? Birim eşleştirmeyi buna göre yapar." error={errors.goals}>
        <textarea
          id="goals"
          name="goals"
          rows={5}
          maxLength={2000}
          placeholder="ör. Veri bilimi alanında staj arıyorum; CV'mi ve hangi becerilere odaklanmam gerektiğini konuşmak istiyorum."
          className={fieldClass}
        />
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field id="preferred_mentor_id" label="Tercih ettiğin mentör" hint="İsteğe bağlı; birim tercihini dikkate alır.">
          <select id="preferred_mentor_id" name="preferred_mentor_id" defaultValue={selectable.some((m) => m.profile_id === preferredId) ? preferredId : ""} className={fieldClass}>
            <option value="">Fark etmez, birim seçsin</option>
            {selectable.map((mentor) => (
              <option key={mentor.profile_id} value={mentor.profile_id}>
                {mentor.full_name}
                {mentorHeadline(mentor) ? ` — ${mentorHeadline(mentor)}` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field id="meeting" label="Görüşme tercihi">
          <MeetingSelect id="meeting" defaultValue="farketmez" />
        </Field>
        <Field id="linkedin_url" label="LinkedIn" hint="İsteğe bağlı" error={errors.linkedin_url} className="sm:col-span-2">
          <input id="linkedin_url" name="linkedin_url" inputMode="url" placeholder="https://linkedin.com/in/…" className={cn(fieldClass, "font-mono text-xs")} />
        </Field>
      </div>

      <Consent text={CONSENT_TEXT.student} error={errors.consent} />
      <FormMessage state={state} />
      <Submit>Başvurumu gönder</Submit>
    </form>
  );
}

// ---------------------------------------------------------------------
// Mentör başvurusu / profil düzenleme
// ---------------------------------------------------------------------
type MentorPrefill = Partial<Pick<MentorRow, "full_name" | "job_title" | "company" | "sector" | "is_alumni" | "grad_year" | "linkedin_url">>;

export function MentorForm({ mode, defaultName, mentor, prefill }: { mode: "apply" | "edit"; defaultName?: string; mentor?: MentorRow; prefill?: MentorPrefill }) {
  const [state, action] = useActionState<MentorshipFormState, FormData>(mode === "apply" ? submitMentorApplication : updateMentorProfile, { status: "idle" });
  // Başvuruda mezun kaydı varsa bilgiler oradan gelir
  const base: MentorPrefill | undefined = mentor ?? prefill;
  const [isAlumni, setIsAlumni] = useState(base?.is_alumni ?? false);
  const errors = state.fieldErrors ?? {};
  const id = (name: string) => `${mode}-${name}`;

  return (
    <form action={action} onSubmit={keepValues(action)} onKeyDown={noEnterSubmit} className="space-y-6" noValidate>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field id={id("full_name")} label="Ad soyad" error={errors.full_name}>
          <input id={id("full_name")} name="full_name" defaultValue={base?.full_name ?? defaultName} maxLength={80} className={fieldClass} />
        </Field>
        <Field id={id("job_title")} label="Unvan" error={errors.job_title}>
          <input id={id("job_title")} name="job_title" defaultValue={base?.job_title ?? ""} maxLength={100} placeholder="ör. Kıdemli Veri Bilimci" className={fieldClass} />
        </Field>
        <Field id={id("company")} label="Kurum / şirket">
          <input id={id("company")} name="company" defaultValue={base?.company ?? ""} maxLength={100} className={fieldClass} />
        </Field>
        <Field id={id("sector")} label="Sektör">
          <select id={id("sector")} name="sector" defaultValue={base?.sector ?? ""} className={fieldClass}>
            <option value="">Seç</option>
            {SECTORS.map((sector) => (
              <option key={sector}>{sector}</option>
            ))}
          </select>
        </Field>
        <div className="flex flex-wrap items-end gap-4 sm:col-span-2">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-foreground">
            <input
              type="checkbox"
              name="is_alumni"
              checked={isAlumni}
              onChange={(event) => setIsAlumni(event.target.checked)}
              className="h-4 w-4 accent-[hsl(var(--brand-accent))]"
            />
            İstanbul Ticaret Üniversitesi İstatistik mezunuyum
          </label>
          {isAlumni && (
            <Field id={id("grad_year")} label="Mezuniyet yılı" error={errors.grad_year} className="w-40">
              <input id={id("grad_year")} name="grad_year" defaultValue={base?.grad_year ?? ""} inputMode="numeric" maxLength={4} placeholder="2019" className={fieldClass} />
            </Field>
          )}
        </div>
      </div>

      <TopicPicker legend="Hangi konularda destek verebilirsin?" defaultValue={mentor?.topics ?? []} error={errors.topics} />

      <Field id={id("bio")} label="Kısa tanıtım" hint="Mentör listesinde herkese açık görünür (en fazla 800 karakter)." error={errors.bio}>
        <textarea id={id("bio")} name="bio" rows={4} maxLength={800} defaultValue={mentor?.bio ?? ""} className={fieldClass} />
      </Field>

      {mode === "apply" && (
        <Field id={id("motivation")} label="Neden mentör olmak istiyorsun?" hint="Yalnızca topluluk yönetimi görür; isteğe bağlı.">
          <textarea id={id("motivation")} name="motivation" rows={3} maxLength={1500} className={fieldClass} />
        </Field>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Field id={id("capacity")} label="Aynı anda kaç öğrenci?">
          <select id={id("capacity")} name="capacity" defaultValue={String(mentor?.capacity ?? 2)} className={fieldClass}>
            {[1, 2, 3, 4, 5].map((count) => (
              <option key={count} value={count}>
                {count} öğrenci
              </option>
            ))}
          </select>
        </Field>
        <Field id={id("meeting")} label="Görüşme şekli">
          <MeetingSelect id={id("meeting")} defaultValue={mentor?.meeting ?? "farketmez"} />
        </Field>
        <Field id={id("linkedin_url")} label="LinkedIn" error={errors.linkedin_url}>
          <input id={id("linkedin_url")} name="linkedin_url" defaultValue={base?.linkedin_url ?? ""} inputMode="url" placeholder="https://linkedin.com/in/…" className={cn(fieldClass, "font-mono text-xs")} />
        </Field>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-background p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
          <input type="checkbox" name="listed" defaultChecked={mentor?.listed ?? true} className="mt-0.5 h-4 w-4 accent-[hsl(var(--brand-accent))]" />
          <span>
            Sitedeki mentör listesinde görüneyim
            <span className="block text-xs text-muted-foreground">Kapalıysa yalnızca birim seni öğrencilerle eşleştirir; e-postan hiçbir zaman listede yer almaz.</span>
          </span>
        </label>
        {mode === "edit" && (
          <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
            <input type="checkbox" name="accepting" defaultChecked={mentor?.accepting ?? true} className="mt-0.5 h-4 w-4 accent-[hsl(var(--brand-accent))]" />
            <span>
              Yeni öğrenci kabul ediyorum
              <span className="block text-xs text-muted-foreground">Kapatırsan mevcut öğrencilerin etkilenmez, sana yeni eşleşme gelmez.</span>
            </span>
          </label>
        )}
      </div>

      {mode === "apply" && <Consent text={CONSENT_TEXT.mentor} error={errors.consent} />}
      <FormMessage state={state} />
      <Submit>{mode === "apply" ? "Mentör başvurumu gönder" : "Profilimi kaydet"}</Submit>
    </form>
  );
}
