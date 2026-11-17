"use client";

import { useFormState, useFormStatus } from "react-dom";
import { ArrowRight, Loader2, Mail, MailCheck } from "lucide-react";
import { sendMagicLink, type LoginState } from "@/app/(site)/giris/actions";
import { cn } from "@/lib/utils";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
      {pending ? "Gönderiliyor…" : "Giriş bağlantısı gönder"}
    </button>
  );
}

export function LoginForm({ next, initialError }: { next: string; initialError?: string }) {
  const [state, action] = useFormState<LoginState, FormData>(sendMagicLink, {
    status: initialError ? "error" : "idle",
    message: initialError,
  });

  if (state.status === "sent") {
    return (
      <div role="status" className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
          <MailCheck className="h-7 w-7" />
        </span>
        <h2 className="mt-5 text-xl font-semibold text-foreground">E-postanı kontrol et</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          <strong className="text-foreground">{state.email}</strong> adresine bir giriş bağlantısı gönderdik. Bağlantıyı bu
          tarayıcıda açman gerekiyor.
        </p>
        <form action={action} className="mt-6">
          <input type="hidden" name="email" value={state.email} />
          <input type="hidden" name="next" value={next} />
          <button type="submit" className="text-sm font-medium text-brand-accent underline-offset-4 hover:underline">
            Bağlantı gelmedi mi? Tekrar gönder
          </button>
        </form>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          E-posta adresi
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          aria-invalid={state.status === "error" || undefined}
          aria-describedby={state.status === "error" ? "giris-hata" : undefined}
          placeholder="ad.soyad@ornek.com"
          className={cn(
            "mt-2 h-12 w-full rounded-xl border bg-background px-4 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-brand-accent",
            state.status === "error" ? "border-rose-500" : "border-border",
          )}
        />
      </div>
      {state.status === "error" && state.message && (
        <p id="giris-hata" role="alert" className="text-sm text-rose-600 dark:text-rose-400">
          {state.message}
        </p>
      )}
      <SubmitButton />
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        Şifre yok; her girişte e-postana tek kullanımlık bir bağlantı gelir
        <ArrowRight className="h-3 w-3" />
      </p>
    </form>
  );
}
