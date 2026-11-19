"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { saveTerm, type TermFormState } from "@/app/yonetim/sozluk/actions";
import { termSlug } from "@/lib/glossary";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { fieldClass, labelClass } from "./form-parts";

function Submit({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export interface TermValues {
  id?: string;
  slug?: string;
  term?: string;
  en?: string | null;
  definition?: string;
  example?: string;
  related?: string[];
  contributors?: string[];
  published?: boolean;
}

/**
 * Terim formu. mode="accept": öneriyi düzenleyip yayınlar (katkıda bulunan, öneren adını
 * göstermeyi seçtiyse kendiliğinden eklenir); "create": yeni terim; "edit": mevcut terim.
 */
export function TermForm({ mode, values, suggestionId }: { mode: "accept" | "create" | "edit"; values?: TermValues; suggestionId?: string }) {
  const [state, action] = useActionState<TermFormState, FormData>(saveTerm, { status: "idle", version: 0 });
  const [term, setTerm] = useState(values?.term ?? "");
  const [slug, setSlug] = useState(values?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(values?.slug));
  const formRef = useRef<HTMLFormElement>(null);
  const prefix = `${mode}-${values?.id ?? suggestionId ?? "yeni"}`;
  const effectiveSlug = slugTouched ? slug : termSlug(term);

  useEffect(() => {
    if (state.status === "saved" && mode === "create") {
      formRef.current?.reset();
      setTerm("");
      setSlug("");
      setSlugTouched(false);
    }
  }, [state, mode]);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="grid grid-cols-1 gap-4 sm:grid-cols-6"
    >
      <input type="hidden" name="mode" value={mode} />
      {values?.id && <input type="hidden" name="id" value={values.id} />}
      {suggestionId && <input type="hidden" name="suggestion_id" value={suggestionId} />}

      <div className="sm:col-span-3">
        <label htmlFor={`${prefix}-term`} className={labelClass}>
          Terim
        </label>
        <input id={`${prefix}-term`} name="term" value={term} onChange={(event) => setTerm(event.target.value)} maxLength={80} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-3">
        <label htmlFor={`${prefix}-en`} className={labelClass}>
          İngilizce
        </label>
        <input id={`${prefix}-en`} name="en" defaultValue={values?.en ?? ""} maxLength={80} lang="en" className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-6">
        <label htmlFor={`${prefix}-slug`} className={labelClass}>
          Adres
        </label>
        <div className="mt-1.5 flex items-center rounded-xl border border-border bg-background focus-within:border-brand-accent">
          <span className="pl-3 font-mono text-xs text-muted-foreground">/sozluk/</span>
          <input
            id={`${prefix}-slug`}
            name="slug"
            value={effectiveSlug}
            onChange={(event) => {
              setSlugTouched(true);
              setSlug(event.target.value);
            }}
            disabled={mode === "accept" && Boolean(values?.id)}
            className="min-w-0 flex-1 bg-transparent px-1 py-2.5 font-mono text-xs text-foreground focus:outline-none disabled:opacity-60"
          />
        </div>
      </div>
      <div className="sm:col-span-6">
        <label htmlFor={`${prefix}-definition`} className={labelClass}>
          Tanım
        </label>
        <textarea id={`${prefix}-definition`} name="definition" defaultValue={values?.definition} rows={4} maxLength={2000} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-6">
        <label htmlFor={`${prefix}-example`} className={labelClass}>
          Örnek
        </label>
        <textarea id={`${prefix}-example`} name="example" defaultValue={values?.example} rows={3} maxLength={2000} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className={mode === "accept" ? "sm:col-span-6" : "sm:col-span-3"}>
        <label htmlFor={`${prefix}-related`} className={labelClass}>
          İlgili terimler <span className="font-normal text-muted-foreground">(virgülle)</span>
        </label>
        <input id={`${prefix}-related`} name="related" defaultValue={values?.related?.join(", ")} className={cn(fieldClass, "mt-1.5")} />
      </div>
      {mode !== "accept" && (
        <div className="sm:col-span-3">
          <label htmlFor={`${prefix}-contributors`} className={labelClass}>
            Katkıda bulunanlar <span className="font-normal text-muted-foreground">(virgülle)</span>
          </label>
          <input id={`${prefix}-contributors`} name="contributors" defaultValue={values?.contributors?.join(", ")} className={cn(fieldClass, "mt-1.5")} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4 sm:col-span-6">
        {mode !== "accept" && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
            <input type="checkbox" name="published" defaultChecked={values?.published ?? true} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
            Sözlükte yayında
          </label>
        )}
        <Submit>{mode === "accept" ? "Onayla ve yayınla" : mode === "create" ? "Terimi ekle" : "Kaydet"}</Submit>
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
    </form>
  );
}
