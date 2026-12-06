"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowDown, ArrowUp, CheckCircle2, Loader2, Plus, Trash2, X } from "lucide-react";
import { saveEventForm, type EventFormSaveState } from "@/app/yonetim/etkinlikler/kayit-actions";
import {
  ACCESS_LABEL,
  MAX_OPTIONS,
  MAX_QUESTIONS,
  QUESTION_TYPES,
  newQuestionId,
  type EventFormAccess,
  type EventQuestion,
  type QuestionType,
} from "@/lib/event-registration";
import { keepValues } from "@/lib/keep-form-values";
import { cn } from "@/lib/utils";
import { fieldClass, labelClass } from "../form-parts";

const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent";

function Save() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      Ayarları kaydet
    </button>
  );
}

function QuestionEditor({ questions, onChange, hasRegistrations }: { questions: EventQuestion[]; onChange: (next: EventQuestion[]) => void; hasRegistrations: boolean }) {
  const update = (index: number, patch: Partial<EventQuestion>) => onChange(questions.map((question, i) => (i === index ? { ...question, ...patch } : question)));
  const move = (index: number, delta: number) => {
    const next = [...questions];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };
  const remove = (index: number) => {
    if (hasRegistrations && !window.confirm("Bu soruya verilmiş cevaplar listede ve Excel'de artık görünmeyecek. Soruyu silmek istiyor musun?")) return;
    onChange(questions.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {questions.map((question, index) => (
        <div key={question.id} className="rounded-xl border border-border bg-background p-4">
          <div className="flex flex-wrap items-start gap-3">
            <input
              value={question.label}
              onChange={(event) => update(index, { label: event.target.value })}
              maxLength={200}
              placeholder="Soru metni (ör. Dizüstü bilgisayar getirecek misin?)"
              aria-label={`${index + 1}. soru metni`}
              className={cn(fieldClass, "min-w-0 flex-1")}
            />
            <select
              value={question.type}
              onChange={(event) => {
                const type = event.target.value as QuestionType;
                update(index, { type, options: type === "choice" ? (question.options.length ? question.options : ["", ""]) : [] });
              }}
              aria-label={`${index + 1}. soru türü`}
              className={cn(fieldClass, "w-auto")}
            >
              {Object.entries(QUESTION_TYPES).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <div className="flex items-center">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} className={iconButton} aria-label="Yukarı taşı">
                <ArrowUp className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === questions.length - 1} className={iconButton} aria-label="Aşağı taşı">
                <ArrowDown className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => remove(index)} className={cn(iconButton, "hover:text-rose-600")} aria-label="Soruyu sil">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {question.type === "choice" && (
            <div className="mt-3 space-y-2 pl-1">
              {question.options.map((option, optionIndex) => (
                <div key={optionIndex} className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-border" aria-hidden="true" />
                  <input
                    value={option}
                    onChange={(event) => update(index, { options: question.options.map((item, i) => (i === optionIndex ? event.target.value : item)) })}
                    maxLength={80}
                    placeholder={`Seçenek ${optionIndex + 1}`}
                    aria-label={`Seçenek ${optionIndex + 1}`}
                    className={cn(fieldClass, "py-2")}
                  />
                  <button
                    type="button"
                    onClick={() => update(index, { options: question.options.filter((_, i) => i !== optionIndex) })}
                    disabled={question.options.length <= 2}
                    className={iconButton}
                    aria-label="Seçeneği sil"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {question.options.length < MAX_OPTIONS && (
                <button type="button" onClick={() => update(index, { options: [...question.options, ""] })} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:underline">
                  <Plus className="h-4 w-4" />
                  Seçenek ekle
                </button>
              )}
            </div>
          )}

          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={question.required} onChange={(event) => update(index, { required: event.target.checked })} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
            Zorunlu
          </label>
        </div>
      ))}

      {questions.length < MAX_QUESTIONS && (
        <button
          type="button"
          onClick={() => onChange([...questions, { id: newQuestionId(), type: "text", label: "", required: false, options: [] }])}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-dashed border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Plus className="h-4 w-4" />
          Soru ekle
        </button>
      )}
    </div>
  );
}

export interface EventFormSettingsValues {
  isOpen: boolean;
  access: EventFormAccess;
  capacity: number | null;
  /** datetime-local değeri (İstanbul saati) */
  closesAt: string;
  questions: EventQuestion[];
}

/** Kayıt formu ayarları: açık/kapalı, erişim, kontenjan, son tarih ve özel sorular. */
export function EventFormSettings({
  eventUid,
  initial,
  startsAtLocal,
  hasRegistrations,
}: {
  eventUid: string;
  initial: EventFormSettingsValues | null;
  startsAtLocal: string;
  hasRegistrations: boolean;
}) {
  const [state, action] = useActionState<EventFormSaveState, FormData>(saveEventForm, { status: "idle" });
  const [questions, setQuestions] = useState<EventQuestion[]>(initial?.questions ?? []);
  const errors = state.fieldErrors ?? {};

  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-6" noValidate>
      <input type="hidden" name="event_uid" value={eventUid} />
      <input type="hidden" name="questions" value={JSON.stringify(questions)} />

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4">
        <input type="checkbox" name="is_open" defaultChecked={initial?.isOpen ?? false} className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
        <span>
          <span className="block text-sm font-semibold text-foreground">Kayıt formu açık</span>
          <span className="block text-xs text-muted-foreground">Açıkken etkinlik sayfasında &ldquo;Kaydol&rdquo; düğmesi görünür; son tarih gelince form kendiliğinden kapanır.</span>
        </span>
      </label>

      <fieldset>
        <legend className={labelClass}>Kimler kaydolabilir?</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(Object.keys(ACCESS_LABEL) as EventFormAccess[]).map((value) => (
            <label
              key={value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-4 transition-colors has-[:checked]:border-brand-accent has-[:checked]:bg-brand-accent/5"
            >
              <input type="radio" name="access" value={value} defaultChecked={(initial?.access ?? "login") === value} className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]" />
              <span>
                <span className="block text-sm font-semibold text-foreground">{ACCESS_LABEL[value].label}</span>
                <span className="block text-xs text-muted-foreground">{ACCESS_LABEL[value].hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="capacity" className={labelClass}>
            Kontenjan
          </label>
          <p className="mt-0.5 text-xs text-muted-foreground">Boşsa sınırsız. Dolunca yeni gelenler yedek listeye düşer.</p>
          <input id="capacity" name="capacity" type="number" min={1} max={10000} inputMode="numeric" defaultValue={initial?.capacity ?? ""} placeholder="Sınırsız" className={cn(fieldClass, "mt-1.5")} />
          {errors.capacity && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{errors.capacity}</p>}
        </div>
        <div>
          <label htmlFor="closes_at" className={labelClass}>
            Son kayıt
          </label>
          <p className="mt-0.5 text-xs text-muted-foreground">Boşsa etkinlik başlayınca kapanır.</p>
          <input id="closes_at" name="closes_at" type="datetime-local" max={startsAtLocal || undefined} defaultValue={initial?.closesAt ?? ""} className={cn(fieldClass, "mt-1.5")} />
          {errors.closes_at && <p className="mt-1.5 text-sm text-rose-600 dark:text-rose-400">{errors.closes_at}</p>}
        </div>
      </div>

      <div>
        <p className={labelClass}>Özel sorular</p>
        <p className="mb-3 mt-0.5 text-xs text-muted-foreground">Ad soyad, e-posta, bölüm, sınıf ve telefon her formda zaten var. En fazla {MAX_QUESTIONS} soru eklenebilir.</p>
        <QuestionEditor questions={questions} onChange={setQuestions} hasRegistrations={hasRegistrations} />
        {errors.questions && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.questions}</p>}
      </div>

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            state.status === "error" ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
          )}
        >
          {state.status === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          {state.message}
        </p>
      )}
      <Save />
    </form>
  );
}
