"use client";

import { useFormStatus } from "react-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { signInWithGoogle } from "@/app/(site)/giris/actions";

function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className}>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function GoogleButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-70 dark:hover:bg-brand-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card"
    >
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
        {pending ? <Loader2 className="h-4 w-4 animate-spin text-brand-navy" /> : <GoogleLogo className="h-[18px] w-[18px]" />}
      </span>
      {pending ? "Google'a yönlendiriliyor…" : "Google ile devam et"}
    </button>
  );
}

export function LoginForm({ next, error }: { next: string; error?: string }) {
  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <GoogleButton />
      </form>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Şifre yok; Google hesabınla giriş yaparsın. Devam ederek{" "}
        <a href="/kullanim-kosullari" className="font-medium text-foreground underline underline-offset-2">
          Kullanım Koşulları
        </a>
        &apos;nı kabul etmiş olursun; kişisel verilerinin nasıl işlendiği{" "}
        <a href="/kvkk" className="font-medium text-foreground underline underline-offset-2">
          KVKK Aydınlatma Metni
        </a>
        &apos;nde anlatılır.
      </p>
    </div>
  );
}
