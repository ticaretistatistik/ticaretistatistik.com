"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, UserPlus, X } from "lucide-react";
import { inviteUser, type InviteState } from "@/app/yonetim/actions";
import { keepValues } from "@/lib/keep-form-values";
import { ROLE_HINT, ROLE_LABEL, ROLES } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { fieldClass, labelClass } from "./form-parts";

const primaryButton =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={primaryButton}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
      Davet et
    </button>
  );
}

/** "Kişi davet et" düğmesi ve açtığı pencere. */
export function InviteDialog() {
  const [state, action] = useActionState<InviteState, FormData>(inviteUser, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={primaryButton}>
        <UserPlus className="h-4 w-4" />
        Kişi davet et
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="davet-baslik"
        // Pencerenin dışına tıklanınca kapanır
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/50"
      >
        <div className="p-5 md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="davet-baslik" className="text-lg font-semibold">
                Panel ekibine davet et
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">Kişi bu adresle Google&apos;dan giriş yaptığında seçtiğin rolle panele girer. Davet e-postası gönderilmez; haber vermeyi unutma.</p>
            </div>
            <button
              type="button"
              aria-label="Kapat"
              onClick={() => dialogRef.current?.close()}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form ref={formRef} action={action} onSubmit={keepValues(action)} className="mt-5 space-y-5" noValidate>
            <div>
              <label htmlFor="davet-eposta" className={labelClass}>
                Google hesabının e-postası
              </label>
              <input
                id="davet-eposta"
                name="email"
                type="email"
                autoComplete="off"
                required
                placeholder="ad.soyad@gmail.com"
                aria-invalid={state.status === "error" || undefined}
                className={cn(fieldClass, "mt-1.5")}
              />
            </div>
            <fieldset>
              <legend className={labelClass}>Rol</legend>
              <div className="mt-1.5 space-y-2">
                {[...ROLES].reverse().map((role) => (
                  <label key={role} className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background p-3 has-[:checked]:border-brand-accent has-[:checked]:bg-brand-accent/5">
                    <input type="radio" name="role" value={role} defaultChecked={role === "author"} className="mt-0.5 h-4 w-4 accent-[hsl(var(--brand-accent))]" />
                    <span>
                      <span className="block text-sm font-medium">{ROLE_LABEL[role]}</span>
                      <span className="block text-xs text-muted-foreground">{ROLE_HINT[role]}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-xs text-muted-foreground">Mentör, öğrenci ve mezunları buradan davet etme; onlar sitedeki başvuru sayfalarından rolsüz kaydolur.</p>
            <div aria-live="polite">
              {state.message && (
                <p
                  role={state.status === "error" ? "alert" : "status"}
                  className={cn("flex items-start gap-2 text-sm", state.status === "ok" ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600 dark:text-rose-400")}
                >
                  {state.status === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                  <span className="min-w-0 break-words">{state.message}</span>
                </p>
              )}
            </div>
            <div className="flex justify-end">
              <SubmitButton />
            </div>
          </form>
        </div>
      </dialog>
    </>
  );
}
