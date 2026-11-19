"use client";

import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import Script from "next/script";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { submitGlossarySuggestion, type SuggestionState } from "@/app/(site)/sozluk/actions";
import { fieldClass, labelClass } from "@/components/admin/form-parts";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";

declare global {
  interface Window {
    turnstile?: {
      render: (element: HTMLElement, options: Record<string, unknown>) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

/** Cloudflare Turnstile kutucuğu; belirteci `cf-turnstile-response` adlı gizli alana yazar. */
function Turnstile({ siteKey, resetKey }: { siteKey: string; resetKey: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetRef = useRef<string | null>(null);

  const render = () => {
    if (!containerRef.current || !window.turnstile || widgetRef.current) return;
    widgetRef.current = window.turnstile.render(containerRef.current, { sitekey: siteKey, language: "tr", theme: "auto", size: "flexible" });
  };

  useEffect(() => {
    render();
    return () => {
      if (widgetRef.current) window.turnstile?.remove(widgetRef.current);
      widgetRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Her gönderimden sonra yeni belirteç gerekir (belirteçler tek kullanımlıktır)
  useEffect(() => {
    if (resetKey && widgetRef.current) window.turnstile?.reset(widgetRef.current);
  }, [resetKey]);

  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" onReady={render} />
      <div ref={containerRef} className="min-h-[65px]" />
    </>
  );
}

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

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-brand-accent px-7 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      Önerimi gönder
    </button>
  );
}

export interface SuggestionDefaults {
  term?: string;
  en?: string | null;
  definition?: string;
  example?: string;
  related?: string[];
}

/** Girişsiz terim önerisi formu (yeni terim ya da mevcut terim için düzeltme). */
export function SuggestionForm({ siteKey, target, defaults }: { siteKey: string; target?: string; defaults?: SuggestionDefaults }) {
  const [state, action] = useActionState<SuggestionState, FormData>(submitGlossarySuggestion, { status: "idle", version: 0 });
  const [showName, setShowName] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state.fieldErrors ?? {};
  const isEdit = Boolean(target);

  useEffect(() => {
    if (state.status === "saved") {
      formRef.current?.reset();
      setShowName(false);
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="space-y-6"
      noValidate
    >
      <input type="hidden" name="kind" value={isEdit ? "edit" : "new"} />
      {target && <input type="hidden" name="target" value={target} />}
      {/* Tuzak alan: ekranda ve ekran okuyucularda görünmez */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Web siteniz</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field id="term" label="Terim" error={errors.term}>
          <input id="term" name="term" defaultValue={defaults?.term} maxLength={80} placeholder="ör. Varyans" className={fieldClass} />
        </Field>
        <Field id="en" label="İngilizce karşılığı" hint="İsteğe bağlı">
          <input id="en" name="en" defaultValue={defaults?.en ?? ""} maxLength={80} lang="en" placeholder="ör. Variance" className={fieldClass} />
        </Field>
      </div>
      <Field id="definition" label="Tanım" hint="2–4 cümlelik, sade bir tanım." error={errors.definition}>
        <textarea id="definition" name="definition" defaultValue={defaults?.definition} rows={4} maxLength={2000} className={fieldClass} />
      </Field>
      <Field id="example" label="Örnek" hint="Günlük hayattan, sayılarla bir örnek (isteğe bağlı).">
        <textarea id="example" name="example" defaultValue={defaults?.example} rows={3} maxLength={2000} className={fieldClass} />
      </Field>
      <Field id="related" label="İlgili terimler" hint="Virgülle ayır (isteğe bağlı): standart sapma, ortalama">
        <input id="related" name="related" defaultValue={defaults?.related?.join(", ")} className={fieldClass} />
      </Field>
      {isEdit && (
        <Field id="note" label="Neyi değiştirdin?" hint="Kısaca açıklarsan inceleme hızlanır (isteğe bağlı).">
          <textarea id="note" name="note" rows={2} maxLength={1000} className={fieldClass} />
        </Field>
      )}

      <fieldset className="space-y-4 rounded-xl border border-border bg-background p-4">
        <legend className="px-1 text-sm font-semibold text-foreground">Seni tanıyalım (isteğe bağlı)</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="contributor_name" label="Adın" error={errors.contributor_name}>
            <input id="contributor_name" name="contributor_name" maxLength={80} autoComplete="name" className={fieldClass} />
          </Field>
          <Field id="contributor_email" label="E-postan" hint="Yalnızca topluluk yönetimi görür; soru olursa yazmak için." error={errors.contributor_email}>
            <input id="contributor_email" name="contributor_email" type="email" autoComplete="email" className={fieldClass} />
          </Field>
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
          <input
            type="checkbox"
            name="show_name"
            checked={showName}
            onChange={(event) => setShowName(event.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--brand-accent))]"
          />
          <span>
            Önerim onaylanırsa adım terimde “katkıda bulunan” olarak görünsün
            <span className="block text-xs text-muted-foreground">İşaretlemezsen adın sitede hiçbir yerde yayınlanmaz.</span>
          </span>
        </label>
      </fieldset>

      <div>
        <p className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" />
          Robot doğrulaması (Cloudflare Turnstile)
        </p>
        <Turnstile siteKey={siteKey} resetKey={state.version ?? 0} />
      </div>

      {state.message && (
        <div
          role={state.status === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
            state.status === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
              : "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
          )}
        >
          {state.status === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {state.message}
            {state.existingSlug && (
              <Link href={`/sozluk/oner?terim=${state.existingSlug}`} className="ml-1 inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline">
                Düzeltme öner
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <Submit />
        <p className="text-xs text-muted-foreground">
          Göndererek{" "}
          <a href="/kvkk" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline underline-offset-2">
            KVKK Aydınlatma Metni
            <span className="sr-only"> (yeni sekmede açılır)</span>
          </a>
          &apos;ni okuduğunu kabul edersin.
        </p>
      </div>
    </form>
  );
}
