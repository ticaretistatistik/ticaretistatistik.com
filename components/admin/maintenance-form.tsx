"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { saveMaintenance, type MaintenanceFormState } from "@/app/yonetim/bakim/actions";
import { Pill } from "@/components/mentorship/parts";
import { MAINTENANCE_MESSAGE_MAX, MAINTENANCE_TITLE_MAX, renderMaintenancePage } from "@/lib/maintenance";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { fieldClass, labelClass } from "./form-parts";

const buttonClass =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

function SubmitButton({ intent, confirm, className, children }: { intent: string; confirm?: string; className: string; children: ReactNode }) {
  const { pending, data } = useFormStatus();
  return (
    <button
      type="submit"
      name="intent"
      value={intent}
      disabled={pending}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
      className={cn(buttonClass, className)}
    >
      {pending && data?.get("intent") === intent && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Bakım modunu açıp kapatma, metni düzenleme ve bakım sayfasının canlı önizlemesi. */
export function MaintenanceForm({ enabled, title, message }: { enabled: boolean; title: string; message: string }) {
  const [state, action] = useActionState<MaintenanceFormState, FormData>(saveMaintenance, { status: "idle" });
  const [values, setValues] = useState({ title, message });
  const [preview, setPreview] = useState(() => renderMaintenancePage({ title, message }));
  const dirty = values.title !== title || values.message !== message;

  // Önizleme her tuşta yeniden yüklenip titremesin
  useEffect(() => {
    const timer = setTimeout(() => setPreview(renderMaintenancePage(values)), 250);
    return () => clearTimeout(timer);
  }, [values]);

  return (
    <form
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="mt-6 space-y-6"
    >
      <section
        className={cn(
          "flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 md:p-6",
          enabled ? "border-amber-500/40 bg-amber-500/10" : "border-border bg-card",
        )}
      >
        <div className="min-w-0">
          <Pill tone={enabled ? "wait" : "live"}>{enabled ? "Site bakımda" : "Site açık"}</Pill>
          <p className="mt-2 text-sm text-muted-foreground">
            {enabled ? "Ziyaretçiler şu an bakım sayfasını görüyor." : "Bakım modu kapalı; ziyaretçiler siteyi normal şekilde kullanıyor."}
          </p>
        </div>
        {enabled ? (
          <SubmitButton intent="disable" className="bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light">
            Bakımı kapat
          </SubmitButton>
        ) : (
          <SubmitButton
            intent="enable"
            confirm="Site ziyaretçilere kapatılacak ve bakım sayfası gösterilecek. Devam edilsin mi?"
            className="bg-amber-500 text-amber-950 hover:bg-amber-400"
          >
            Kaydet ve bakımı aç
          </SubmitButton>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
          <h2 className="font-semibold text-foreground">Bakım sayfası metni</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor="bakim-baslik" className={labelClass}>
                Başlık
              </label>
              <input
                id="bakim-baslik"
                name="title"
                value={values.title}
                onChange={(event) => setValues({ ...values, title: event.target.value })}
                maxLength={MAINTENANCE_TITLE_MAX}
                className={cn(fieldClass, "mt-1.5")}
              />
            </div>
            <div>
              <label htmlFor="bakim-mesaj" className={labelClass}>
                Mesaj
              </label>
              <textarea
                id="bakim-mesaj"
                name="message"
                value={values.message}
                onChange={(event) => setValues({ ...values, message: event.target.value })}
                maxLength={MAINTENANCE_MESSAGE_MAX}
                rows={6}
                className={cn(fieldClass, "mt-1.5 resize-y")}
              />
              <p className="mt-1 text-right font-mono text-xs text-muted-foreground">
                {values.message.length}/{MAINTENANCE_MESSAGE_MAX}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <SubmitButton intent="save" className="border border-border bg-background text-foreground hover:bg-muted">
                Metni kaydet
              </SubmitButton>
              <span aria-live="polite" className="text-sm">
                {state.status === "error" && state.message && (
                  <span role="alert" className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {state.message}
                  </span>
                )}
                {state.status === "saved" && state.message && !dirty && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {state.message}
                  </span>
                )}
                {dirty && state.status !== "error" && <span className="text-xs text-muted-foreground">Kaydedilmemiş değişiklikler var.</span>}
              </span>
            </div>
          </div>
        </section>

        <section>
          <p className={labelClass}>Önizleme</p>
          <iframe title="Bakım sayfası önizlemesi" srcDoc={preview} sandbox="" className="mt-2 h-[26rem] w-full rounded-2xl border border-border bg-background" />
        </section>
      </div>
    </form>
  );
}
