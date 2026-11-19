"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertCircle, Loader2, Trash2 } from "lucide-react";
import { deletePost, savePost, type SaveState } from "@/app/yonetim/actions";
import { slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/database.types";
import { keepValues } from "@/lib/keep-form-values";
import { Card, CoverField, PublishCard, SlugField, fieldClass, uploadMedia } from "./form-parts";

type PostRow = Database["public"]["Tables"]["posts"]["Row"];
type AppRole = Database["public"]["Enums"]["app_role"];

const SAVED_MESSAGES: Record<string, string> = {
  draft: "Taslak kaydedildi.",
  review: "İncelemeye gönderildi.",
  publish: "Yayınlandı.",
};

// Tiptap yalnızca tarayıcıda çalışır; ayrı parça olarak yüklenir
export const RichEditor = dynamic(() => import("./editor/rich-editor").then((module) => module.RichEditor), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[36rem] items-center justify-center rounded-2xl border border-border bg-card text-sm text-muted-foreground" aria-busy="true">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Düzenleyici yükleniyor…
    </div>
  ),
});

/** Değişiklik varken sayfadan ayrılmadan önce uyarır. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

export interface PostEditorProps {
  post?: PostRow;
  authors: { key: string; name: string }[];
  role: AppRole;
  savedIntent?: string;
}

export function PostEditor({ post, authors, role, savedIntent }: PostEditorProps) {
  const isPublisher = role === "admin" || role === "editor";
  const [state, formAction] = useActionState<SaveState, FormData>(
    savePost,
    savedIntent && SAVED_MESSAGES[savedIntent] ? { status: "saved", message: SAVED_MESSAGES[savedIntent] } : { status: "idle" },
  );

  const [title, setTitle] = useState(post?.title ?? "");
  const [slug, setSlug] = useState(post?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [description, setDescription] = useState(post?.description ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [coverUrl, setCoverUrl] = useState(post?.cover_url ?? "");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [activeIntent, setActiveIntent] = useState<string | null>(null);
  const intentRef = useRef<HTMLInputElement>(null);

  const effectiveSlug = slugTouched ? slug : slugify(title);

  useEffect(() => {
    if (state.status === "saved") setDirty(false);
  }, [state]);
  useUnsavedWarning(dirty);

  function chooseIntent(intent: string) {
    if (intentRef.current) intentRef.current.value = intent;
    setActiveIntent(intent);
  }

  async function uploadImage(file: File) {
    setUploadError(null);
    const result = await uploadMedia(file, `blog/${effectiveSlug || "taslak"}`);
    if ("error" in result) {
      setUploadError(result.error);
      return null;
    }
    return result.url;
  }

  return (
    <>
      <form action={formAction} onSubmit={keepValues(formAction)} onChange={() => setDirty(true)} className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <input type="hidden" name="id" value={post?.id ?? ""} />
        <input ref={intentRef} type="hidden" name="intent" defaultValue="draft" />
        <input type="hidden" name="content" value={content} />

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
              onKeyDown={(event) => {
                // Enter formu göndermesin, metne geçsin
                if (event.key === "Enter") {
                  event.preventDefault();
                  document.querySelector<HTMLElement>(".tiptap-content")?.focus();
                }
              }}
              placeholder="Yazının başlığı"
              maxLength={200}
              aria-invalid={Boolean(state.fieldErrors?.title) || undefined}
              className="w-full border-0 bg-transparent font-serif text-3xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none md:text-4xl"
            />
            {state.fieldErrors?.title && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{state.fieldErrors.title}</p>}
          </div>

          <RichEditor
            initialMarkdown={post?.content ?? ""}
            onChange={(markdown) => {
              setContent(markdown);
              setDirty(true);
            }}
            onUploadImage={uploadImage}
          />
          {uploadError && (
            <p role="alert" className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
              {uploadError}
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Kısayollar: satır başında <code>##</code> başlık, <code>-</code> liste, <code>&gt;</code> alıntı, <code>```</code> kod bloğu; metni seçince biçim
            menüsü açılır. İçerik Markdown olarak kaydedilir.
          </p>
        </div>

        {/* Yan sütun */}
        <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <PublishCard
            status={post?.status}
            isPublisher={isPublisher}
            onIntent={chooseIntent}
            activeIntent={activeIntent}
            state={state}
            dirty={dirty}
            publicHref={post ? `/blog/${post.slug}` : undefined}
            publicLabel="Yazıyı sitede gör"
          />

          <SlugField
            prefix="/blog/"
            label="Yazı adresi"
            value={effectiveSlug}
            onChange={(value) => {
              setSlugTouched(true);
              setSlug(value);
            }}
            error={state.fieldErrors?.slug}
          />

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

          <CoverField
            value={coverUrl}
            folder={`blog/${effectiveSlug || "taslak"}`}
            onChange={(url) => {
              setCoverUrl(url);
              setDirty(true);
            }}
          />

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
        <DeleteForm action={deletePost} id={post.id} title={post.title} label="Yazıyı sil" />
      )}
    </>
  );
}

/** Yalnızca yöneticilere gösterilen kalıcı silme düğmesi (onay ister). */
export function DeleteForm({ action, id, title, label }: { action: (formData: FormData) => void; id: string; title: string; label: string }) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`"${title}" kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`)) event.preventDefault();
      }}
      className="mt-10 flex justify-end border-t border-border pt-6"
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400">
        <Trash2 className="h-4 w-4" />
        {label}
      </button>
    </form>
  );
}
