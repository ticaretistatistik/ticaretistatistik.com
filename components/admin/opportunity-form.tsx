"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { saveOpportunity, type OpportunityFormState } from "@/app/yonetim/mezun-agi/actions";
import { OPPORTUNITY_LABEL, type OpportunityRow, type OpportunityType } from "@/lib/network";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { fieldClass, labelClass } from "./form-parts";

function Submit({ isNew }: { isNew: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {isNew ? "İlanı ekle" : "Kaydet"}
    </button>
  );
}

/** Staj / iş ilanı ekleme ve düzenleme formu. */
export function OpportunityForm({ opportunity }: { opportunity?: OpportunityRow }) {
  const [state, action] = useActionState<OpportunityFormState, FormData>(saveOpportunity, { status: "idle", version: 0 });
  const formRef = useRef<HTMLFormElement>(null);
  const id = (name: string) => `${opportunity?.id ?? "yeni"}-${name}`;

  // Yeni ilan eklenince form boşalsın
  useEffect(() => {
    if (state.status === "saved" && !opportunity) formRef.current?.reset();
  }, [state, opportunity]);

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
      <input type="hidden" name="id" value={opportunity?.id ?? ""} />
      <div className="sm:col-span-4">
        <label htmlFor={id("title")} className={labelClass}>
          Başlık
        </label>
        <input id={id("title")} name="title" defaultValue={opportunity?.title} maxLength={120} placeholder="ör. Veri Analitiği Stajyeri" className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={id("type")} className={labelClass}>
          Tür
        </label>
        <select id={id("type")} name="type" defaultValue={opportunity?.type ?? "staj"} className={cn(fieldClass, "mt-1.5")}>
          {(Object.keys(OPPORTUNITY_LABEL) as OpportunityType[]).map((type) => (
            <option key={type} value={type}>
              {OPPORTUNITY_LABEL[type]}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-3">
        <label htmlFor={id("company")} className={labelClass}>
          Kurum
        </label>
        <input id={id("company")} name="company" defaultValue={opportunity?.company} maxLength={100} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-3">
        <label htmlFor={id("location")} className={labelClass}>
          Konum
        </label>
        <input id={id("location")} name="location" defaultValue={opportunity?.location ?? ""} maxLength={80} placeholder="ör. İstanbul · Hibrit" className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-4">
        <label htmlFor={id("url")} className={labelClass}>
          Başvuru bağlantısı
        </label>
        <input id={id("url")} name="url" defaultValue={opportunity?.url} inputMode="url" placeholder="https://… ya da ik@kurum.com" className={cn(fieldClass, "mt-1.5 font-mono text-xs")} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor={id("deadline")} className={labelClass}>
          Son başvuru <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
        </label>
        <input id={id("deadline")} name="deadline" type="date" defaultValue={opportunity?.deadline ?? ""} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="sm:col-span-6">
        <label htmlFor={id("description")} className={labelClass}>
          Kısa açıklama <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
        </label>
        <textarea id={id("description")} name="description" defaultValue={opportunity?.description} rows={2} maxLength={500} className={cn(fieldClass, "mt-1.5")} />
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-6">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-foreground">
          <input type="checkbox" name="published" defaultChecked={opportunity?.published ?? true} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
          Sitede yayınla
        </label>
        <Submit isNew={!opportunity} />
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
