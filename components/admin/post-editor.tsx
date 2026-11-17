"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Eye, ImagePlus, Loader2, PenLine, Send, Trash2, Upload, X } from "lucide-react";
import { deletePost, savePost, type SaveState } from "@/app/yonetim/actions";
import { MarkdownPreview } from "@/components/markdown/markdown-preview";
import { slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { PostStatusPill } from "./post-status";

type PostRow = Database["public"]["Tables"]["posts"]["Row"];
type AppRole = Database["public"]["Enums"]["app_role"];

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const SAVED_MESSAGES: Record<string, string> = {
  draft: "Taslak kaydedildi.",
  review: "İncelemeye gönderildi.",
  publish: "Yayınlandı.",
};

const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30";

function Card({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ActionButton({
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

export interface PostEditorProps {
  post?: PostRow;
  authors: { key: string; name: string }[];
  role: AppRole;
  savedIntent?: string;
}

export function PostEditor({ post, authors, role, savedIntent }: PostEditorProps) {
  const isPublisher = role === "admin" || role === "editor";
  const [state, formAction] = useFormState<SaveState, FormData>(
    savePost,
    savedIntent && SAVED_MESSAGES[savedIntent] ? { status: "saved", message: SAVED_MESSAGES[savedIntent] } : { status: "idle" },
  );

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [description, setDescription] = useState(post?.description ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverUrl, setCoverUrl] = useState(post?.cover_url ?? "");
  const [tab, setTab] = useState<"yaz" | "onizle">("yaz");
  const [uploading, setUploading] = useState<null | "content" | "cover">(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [activeIntent, setActiveIntent] = useState<string | null>(null);

  const intentRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contentFileRef = useRef<HTMLInputElement>(null);
  const coverFileRef = useRef<HTMLInputElement>(null);

  const effectiveSlug = slugTouched ? slug : slugify(title);

  useEffect(() => {
    if (state.status === "saved") setDirty(false);
  }, [state]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function chooseIntent(intent: string) {
    if (intentRef.current) intentRef.current.value = intent;
    setActiveIntent(intent);
  }

  function insertAtCursor(text: string) {
    const element = textareaRef.current;
    const start = element?.selectionStart ?? content.length;
    const end = element?.selectionEnd ?? start;
    const next = `${content.slice(0, start)}${text}${content.slice(end)}`;
    setContent(next);
    setDirty(true);
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + text.length, start + text.length);
    });
  }

  async function upload(file: File | undefined, target: "content" | "cover") {
    if (!file) return;
    setUploadError(null);
    if (!IMAGE_TYPES.includes(file.type)) return setUploadError("Yalnızca PNG, JPG, WebP veya GIF yükleyebilirsin.");
    if (file.size > MAX_IMAGE_BYTES) return setUploadError("Görsel en fazla 10 MB olabilir.");

    setUploading(target);
    const supabase = createClient();
    const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "gorsel";
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "png";
    const path = `blog/${effectiveSlug || "taslak"}/${Date.now()}-${base}.${extension}`;
    const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type, upsert: false });
    setUploading(null);
    if (error) return setUploadError(`Görsel yüklenemedi: ${error.message}`);

    const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
    if (target === "cover") {
      setCoverUrl(url);
      setDirty(true);
    } else {
      insertAtCursor(`\n![${base.replace(/-/g, " ")}](${url})\n`);
    }
  }

  return (
    <>
      <form action={formAction} onChange={() => setDirty(true)} className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <input type="hidden" name="id" value={post?.id ?? ""} />
        <input ref={intentRef} type="hidden" name="intent" defaultValue="draft" />
        <input type="hidden" name="cover_url" value={coverUrl} />

        {/* Ana sütun */}
        <div className="min-w-0 space-y-4">
          <div>
            <label htmlFor="title" className="sr-only">
              Başlık
            </label>
            <input
              id="title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Yazının başlığı"
              maxLength={200}
              aria-invalid={Boolean(state.fieldErrors?.title) || undefined}
              className="w-full border-0 bg-transparent font-serif text-3xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none md:text-4xl"
            />
            {state.fieldErrors?.title && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{state.fieldErrors.title}</p>}
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2">
              <div role="tablist" aria-label="Düzenleyici görünümü" className="flex gap-1">
                {(
                  [
                    { id: "yaz", label: "Yaz", icon: PenLine },
                    { id: "onizle", label: "Önizle", icon: Eye },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors",
                      tab === id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={contentFileRef}
                  type="file"
                  accept={IMAGE_TYPES.join(",")}
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(event) => {
                    upload(event.target.files?.[0], "content");
                    event.target.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => contentFileRef.current?.click()}
                  disabled={uploading !== null}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-sm text-foreground hover:bg-muted disabled:opacity-60"
                >
                  {uploading === "content" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
                  Görsel ekle
                </button>
              </div>
            </div>

            <label htmlFor="content" className="sr-only">
              İçerik (Markdown)
            </label>
            <textarea
              id="content"
              ref={textareaRef}
              name="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder={"## Ara başlık\n\nMetnini Markdown ile yaz: **kalın**, _italik_, [bağlantı](https://…), - liste, ```kod```"}
              className={cn(
                "block min-h-[32rem] w-full resize-y border-0 bg-transparent p-5 font-mono text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/70 focus:outline-none",
                tab !== "yaz" && "hidden",
              )}
            />
            {tab === "onizle" && (
              <div className="min-h-[32rem] p-5 md:p-8">
                <MarkdownPreview content={content} />
              </div>
            )}
          </div>
          {uploadError && (
            <p role="alert" className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
              {uploadError}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Markdown desteklenir: <code>## başlık</code>, <code>**kalın**</code>, <code>- liste</code>, <code>[bağlantı](url)</code>, tablo ve kod blokları. Ham
            HTML gösterilmez.
          </p>
        </div>

        {/* Yan sütun */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card title="Yayın">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Durum</span>
              {post ? <PostStatusPill status={post.status} /> : <span className="text-muted-foreground">Yeni</span>}
            </div>
            <div className="mt-4 space-y-2">
              {isPublisher && (
                <ActionButton intent="publish" onIntent={chooseIntent} activeIntent={activeIntent} variant="primary" icon={<Send className="h-4 w-4" />}>
                  {post?.status === "published" ? "Güncellemeyi yayınla" : "Yayınla"}
                </ActionButton>
              )}
              {!isPublisher && (
                <ActionButton intent="review" onIntent={chooseIntent} activeIntent={activeIntent} variant="primary" icon={<Send className="h-4 w-4" />}>
                  İncelemeye gönder
                </ActionButton>
              )}
              {post?.status !== "published" && (
                <ActionButton intent="draft" onIntent={chooseIntent} activeIntent={activeIntent} icon={<PenLine className="h-4 w-4" />}>
                  Taslak olarak kaydet
                </ActionButton>
              )}
              {isPublisher && post?.status === "published" && (
                <ActionButton intent="unpublish" onIntent={chooseIntent} activeIntent={activeIntent} variant="ghost" icon={<X className="h-4 w-4" />}>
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
                <p role="alert" className="flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4" />
                  {state.message}
                </p>
              )}
              {dirty && state.status !== "error" && <p className="text-xs text-muted-foreground">Kaydedilmemiş değişiklikler var.</p>}
            </div>
            {post?.status === "published" && (
              <a
                href={`/blog/${post.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex text-sm font-medium text-brand-accent underline-offset-4 hover:underline"
              >
                Yazıyı sitede gör
                <span className="sr-only"> (yeni sekmede açılır)</span>
              </a>
            )}
          </Card>

          <Card title="Adres" hint="Başlıktan otomatik oluşur; yayınlandıktan sonra değiştirmek eski bağlantıları bozar.">
            <div className="flex items-center rounded-xl border border-border bg-background focus-within:border-brand-accent focus-within:ring-2 focus-within:ring-brand-accent/30">
              <span className="pl-3 font-mono text-xs text-muted-foreground">/blog/</span>
              <input
                name="slug"
                aria-label="Yazı adresi"
                value={effectiveSlug}
                onChange={(event) => {
                  setSlugTouched(true);
                  setSlug(event.target.value);
                }}
                className="min-w-0 flex-1 bg-transparent px-1 py-2.5 font-mono text-xs text-foreground focus:outline-none"
              />
            </div>
            {state.fieldErrors?.slug && <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{state.fieldErrors.slug}</p>}
          </Card>

          <Card title="Özet" hint="Kartlarda ve arama motorlarında görünür.">
            <textarea
              name="description"
              aria-label="Özet"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={300}
              rows={4}
              className={fieldClass}
            />
            <p className="mt-1 text-right font-mono text-[11px] text-muted-foreground">{description.length}/300</p>
          </Card>

          <Card title="Kapak görseli">
            {coverUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-border">
                <img src={coverUrl} alt="" className="aspect-[16/9] w-full object-cover" />
                <button
                  type="button"
                  onClick={() => {
                    setCoverUrl("");
                    setDirty(true);
                  }}
                  className="absolute right-2 top-2 inline-flex h-8 items-center gap-1 rounded-full bg-background/90 px-2.5 text-xs font-medium text-foreground shadow"
                >
                  <X className="h-3.5 w-3.5" />
                  Kaldır
                </button>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">Kapak yoksa kartlarda marka görseli kullanılır.</p>
            )}
            <input
              ref={coverFileRef}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                upload(event.target.files?.[0], "cover");
                event.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => coverFileRef.current?.click()}
              disabled={uploading !== null}
              className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 rounded-full border border-border text-sm text-foreground hover:bg-muted disabled:opacity-60"
            >
              {uploading === "cover" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {coverUrl ? "Kapağı değiştir" : "Kapak yükle"}
            </button>
          </Card>

          <Card title="Etiketler" hint="Virgülle ayır: istatistik, python">
            <input name="tags" aria-label="Etiketler" defaultValue={post?.tags.join(", ") ?? ""} className={fieldClass} />
          </Card>

          <Card title="Yazarlar">
            <div className="max-h-48 space-y-1.5 overflow-y-auto">
              {authors.map((author) => (
                <label key={author.key} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1 text-sm text-foreground hover:bg-muted/60">
                  <input
                    type="checkbox"
                    name="author_keys"
                    value={author.key}
                    defaultChecked={post?.author_keys.includes(author.key)}
                    className="h-4 w-4 rounded border-border accent-[hsl(var(--brand-accent))]"
                  />
                  {author.name}
                </label>
              ))}
            </div>
          </Card>
        </aside>
      </form>

      {post && role === "admin" && (
        <form
          action={deletePost}
          onSubmit={(event) => {
            if (!window.confirm(`"${post.title}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) event.preventDefault();
          }}
          className="mt-10 flex justify-end border-t border-border pt-6"
        >
          <input type="hidden" name="id" value={post.id} />
          <button type="submit" className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400">
            <Trash2 className="h-4 w-4" />
            Yazıyı sil
          </button>
        </form>
      )}
    </>
  );
}
