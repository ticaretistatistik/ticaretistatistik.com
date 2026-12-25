"use client";

import { useRef, useState } from "react";
import { FileText, Paperclip, X } from "lucide-react";
import { EMAIL_ATTACHMENTS_MAX, EMAIL_ATTACHMENTS_MAX_BYTES } from "@/lib/email/compose";
import type { EmailServiceInfo } from "@/lib/email/send";

const PROVIDER_LABEL: Record<EmailServiceInfo["provider"], string> = { resend: "Resend", smtp: "SMTP", meyacove: "Meyacove" };

/** Tanımlı e-posta servisi ya da kurulum uyarısı. */
export function ServiceStatus({ service }: { service: EmailServiceInfo | null }) {
  if (service) {
    return (
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Servis</dt>
          <dd className="text-foreground">{PROVIDER_LABEL[service.provider]}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Gönderen</dt>
          <dd className="break-words text-foreground">{service.from}</dd>
        </div>
      </dl>
    );
  }
  return (
    <div role="alert" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
      <p className="font-semibold">E-posta servisi tanımlı değil.</p>
      <p className="mt-1">Şunlardan birini Vercel&apos;de tanımlayıp siteyi yeniden yayınla:</p>
      <ul className="mt-2 space-y-1.5">
        <li>
          Resend: <code className="break-all">RESEND_API_KEY</code>
        </li>
        <li>
          Gmail: <code className="break-all">SMTP_USER</code>, <code className="break-all">SMTP_PASSWORD</code> (uygulama şifresi)
        </li>
        <li>
          Meyacove: <code className="break-all">MEYACOVE_URL</code>, <code className="break-all">MEYACOVE_SEND_KEY</code>
        </li>
      </ul>
    </div>
  );
}

const megabytes = (bytes: number) => `${(bytes / 1_000_000).toFixed(1).replace(".", ",")} MB`;

/** PDF ekleri; sınırları aşan ya da PDF olmayan dosyaları kabul etmez. */
export function PdfPicker({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  function add(picked: File[]) {
    const next = [...files, ...picked];
    const total = next.reduce((sum, file) => sum + file.size, 0);
    if (picked.some((file) => file.type !== "application/pdf")) return setError("Yalnızca PDF ekleyebilirsin.");
    if (next.length > EMAIL_ATTACHMENTS_MAX) return setError(`En fazla ${EMAIL_ATTACHMENTS_MAX} dosya ekleyebilirsin.`);
    if (total > EMAIL_ATTACHMENTS_MAX_BYTES) return setError(`Ekler toplam ${megabytes(total)}; en fazla ${megabytes(EMAIL_ATTACHMENTS_MAX_BYTES)} olabilir.`);
    setError(null);
    onChange(next);
  }

  return (
    <div>
      {files.length > 0 && (
        <ul className="mb-2 space-y-1.5">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-sm">
              <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate text-foreground">{file.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{megabytes(file.size)}</span>
              <button
                type="button"
                aria-label={`${file.name} ekini kaldır`}
                onClick={() => {
                  setError(null);
                  onChange(files.filter((_, i) => i !== index));
                }}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          add(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 text-sm font-medium text-foreground hover:border-brand-accent hover:text-brand-accent"
      >
        <Paperclip className="h-4 w-4" />
        PDF ekle
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}
