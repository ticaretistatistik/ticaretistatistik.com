"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";
import { inviteUser, type InviteState } from "@/app/yonetim/actions";
import { keepValues } from "@/lib/keep-form-values";

const ROLE_OPTIONS = [
  { value: "author", label: "Yazar" },
  { value: "editor", label: "Editör" },
  { value: "admin", label: "Yönetici" },
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
      Davet et
    </button>
  );
}

export function InviteForm() {
  const [state, action] = useActionState<InviteState, FormData>(inviteUser, { status: "idle" });
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "ok") formRef.current?.reset();
  }, [state]);

  return (
    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <h2 className="font-semibold text-foreground">Üye davet et</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Kişinin Google hesabının e-posta adresini yaz. Bu adresle Google'dan giriş yaptığında panele seçtiğin rolle girer.
      </p>
      <form ref={formRef} action={action} onSubmit={keepValues(action)} className="mt-4 flex flex-col gap-2 sm:flex-row" noValidate>
        <label htmlFor="davet-eposta" className="sr-only">
          E-posta adresi
        </label>
        <input
          id="davet-eposta"
          name="email"
          type="email"
          autoComplete="off"
          required
          placeholder="ad.soyad@gmail.com"
          aria-invalid={state.status === "error" || undefined}
          className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
        />
        <label htmlFor="davet-rol" className="sr-only">
          Rol
        </label>
        <select
          id="davet-rol"
          name="role"
          defaultValue="author"
          className="h-11 rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-brand-accent focus:outline-none"
        >
          {ROLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <SubmitButton />
      </form>
      <div aria-live="polite">
        {state.message && (
          <p
            role={state.status === "error" ? "alert" : "status"}
            className={
              state.status === "ok"
                ? "mt-3 flex items-start gap-2 text-sm text-emerald-700 dark:text-emerald-300"
                : "mt-3 flex items-start gap-2 text-sm text-rose-600 dark:text-rose-400"
            }
          >
            {state.status === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            {state.message}
          </p>
        )}
      </div>
    </section>
  );
}
