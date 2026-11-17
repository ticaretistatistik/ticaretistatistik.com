"use client";

import { useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, PenLine, Send, Upload, X } from "lucide-react";
import { slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { PostStatusPill } from "./post-status";

type PublishStatus = Database["public"]["Enums"]["post_status"];

export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30";

export const labelClass = "text-sm font-medium text-foreground";

/**
 * Görseli Supabase Storage'daki `media` kovasına yükler.
 * @param folder ör. `blog/<slug>`, `projeler/<slug>`, `kisiler`
 */
export async function uploadMedia(file: File, folder: string): Promise<{ url: string } | { error: string }> {
  if (!IMAGE_TYPES.includes(file.type)) return { error: "Yalnızca PNG, JPG, WebP veya GIF yükleyebilirsin." };
  if (file.size > MAX_IMAGE_BYTES) return { error: "Görsel en fazla 10 MB olabilir." };
  const supabase = createClient();
  const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "gorsel";
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "png";
  const path = `${folder}/${Date.now()}-${base}.${extension}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: `Görsel yüklenemedi: ${error.message}` };
  return { url: supabase.storage.from("media").getPublicUrl(path).data.publicUrl };
}

export function Card({ title, children, hint, action, className }: { title: string; children: ReactNode; hint?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          {hint && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function ActionButton({
  intent,
  onIntent,
  activeIntent,
  variant = "secondary",
  icon,
  children,
}: {
  intent: string;
  onIntent: (intent: string) => void;
  activeIntent: string | null;
  variant?: "primary" | "secondary" | "ghost";
  icon: ReactNode;
  children: ReactNode;
}) {
  const { pending } = useFormStatus();
  const busy = pending && activeIntent === intent;
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={() => onIntent(intent)}
      className={cn(
        "inline-flex h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        variant === "primary" && "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light",
        variant === "secondary" && "border border-border bg-background text-foreground hover:bg-muted",
        variant === "ghost" && "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export interface FormSaveState {
  status: "idle" | "saved" | "error";
  message?: string;
}

/** Yayın kutusu: durum, yayınla / incelemeye gönder / taslak / yayından kaldır, sonuç mesajı. */
export function PublishCard({
  status,
  isPublisher,
  onIntent,
  activeIntent,
  state,
  dirty,
  publicHref,
  publicLabel,
}: {
  status?: PublishStatus;
  isPublisher: boolean;
  onIntent: (intent: string) => void;
  activeIntent: string | null;
  state: FormSaveState;
  dirty: boolean;
  publicHref?: string;
  publicLabel: string;
}) {
  return (
    <Card title="Yayın">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Durum</span>
        {status ? <PostStatusPill status={status} /> : <span className="text-muted-foreground">Yeni</span>}
      </div>
      <div className="mt-4 space-y-2">
        {isPublisher ? (
          <ActionButton intent="publish" onIntent={onIntent} activeIntent={activeIntent} variant="primary" icon={<Send className="h-4 w-4" />}>
            {status === "published" ? "Güncellemeyi yayınla" : "Yayınla"}
          </ActionButton>
        ) : (
          <ActionButton intent="review" onIntent={onIntent} activeIntent={activeIntent} variant="primary" icon={<Send className="h-4 w-4" />}>
            İncelemeye gönder
          </ActionButton>
        )}
        {status !== "published" && (
          <ActionButton intent="draft" onIntent={onIntent} activeIntent={activeIntent} icon={<PenLine className="h-4 w-4" />}>
            Taslak olarak kaydet
          </ActionButton>
        )}
        {isPublisher && status === "published" && (
          <ActionButton intent="unpublish" onIntent={onIntent} activeIntent={activeIntent} variant="ghost" icon={<X className="h-4 w-4" />}>
            Yayından kaldır
          </ActionButton>
        )}
      </div>
      <div aria-live="polite" className="mt-3 min-h-[1.25rem]">
        {state.status === "saved" && state.message && !dirty && (
          <p className="flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            {state.message}
          </p>
        )}
        {state.status === "error" && state.message && (
          <p role="alert" className="flex items-start gap-1.5 text-sm text-rose-600 dark:text-rose-400">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {state.message}
          </p>
        )}
        {dirty && state.status !== "error" && <p className="text-xs text-muted-foreground">Kaydedilmemiş değişiklikler var.</p>}
      </div>
      {status === "published" && publicHref && (
        <a href={publicHref} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex text-sm font-medium text-brand-accent underline-offset-4 hover:underline">
          {publicLabel}
          <span className="sr-only"> (yeni sekmede açılır)</span>
        </a>
      )}
    </Card>
  );
}

export function SlugField({
  prefix,
  value,
  onChange,
  error,
  label,
}: {
  prefix: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  label: string;
}) {
  return (
    <Card title="Adres" hint="Başlıktan otomatik oluşur; yayınlandıktan sonra değiştirmek eski bağlantıları bozar.">
      <div className="flex items-center rounded-xl border border-border bg-background focus-within:border-brand-accent focus-within:ring-2 focus-within:ring-brand-accent/30">
        <span className="pl-3 font-mono text-xs text-muted-foreground">{prefix}</span>
        <input
          name="slug"
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-1 py-2.5 font-mono text-xs text-foreground focus:outline-none"
        />
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
    </Card>
  );
}

/** Kapak görseli seçici; yüklenen adresi `cover_url` gizli alanında taşır. */
export function CoverField({
  value,
  onChange,
  folder,
  hint = "Kapak yoksa kartlarda marka görseli kullanılır.",
}: {
  value: string;
  onChange: (url: string) => void;
  folder: string;
  hint?: string;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploading(true);
    const result = await uploadMedia(file, folder);
    setUploading(false);
    if ("error" in result) setError(result.error);
    else onChange(result.url);
  }

  return (
    <Card title="Kapak görseli">
      <input type="hidden" name="cover_url" value={value} />
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-border">
          <img src={value} alt="" className="aspect-[16/9] w-full object-cover" />
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-2 top-2 inline-flex h-8 items-center gap-1 rounded-full bg-background/90 px-2.5 text-xs font-medium text-foreground shadow"
          >
            <X className="h-3.5 w-3.5" />
            Kaldır
          </button>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          pick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
        className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-border text-sm text-foreground hover:bg-muted disabled:opacity-60"
      >
        {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {value ? "Kapağı değiştir" : "Kapak yükle"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </Card>
  );
}
