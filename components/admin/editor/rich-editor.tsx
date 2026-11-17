"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import {
  Bold,
  Code,
  Code2,
  Columns3,
  ExternalLink,
  FileCode2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Rows3,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { PROSE_CLASS } from "@/components/markdown/markdown-components";
import { cn } from "@/lib/utils";
import { LinkedImage, MarkdownLink } from "./extensions";
import { SlashCommand, slashItems } from "./slash-command";

export interface RichEditorProps {
  /** Veritabanındaki Markdown içerik. */
  initialMarkdown: string;
  /** Her değişiklikte güncel Markdown. */
  onChange: (markdown: string) => void;
  /** Görseli yükleyip herkese açık adresini döndürür; hata olursa null. */
  onUploadImage: (file: File) => Promise<string | null>;
}

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

const IDLE_STATE = {
  bold: false,
  italic: false,
  strike: false,
  code: false,
  link: false,
  h2: false,
  h3: false,
  bulletList: false,
  orderedList: false,
  blockquote: false,
  codeBlock: false,
  table: false,
  selectionEmpty: true,
  canUndo: false,
  canRedo: false,
  words: 0,
};
const MOD = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl+";

function ToolButton({
  label,
  shortcut,
  icon: Icon,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  shortcut?: string;
  icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active ?? undefined}
      disabled={disabled}
      // Odak düzenleyicide kalsın, seçim kaybolmasın
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-1.5 text-sm transition-colors disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent",
        active ? "bg-brand-accent/15 text-brand-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
    </button>
  );
}

const Divider = () => <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-border" />;

/** Protokolsüz adreslere https:// ekler; site içi yolları ve e-postayı olduğu gibi bırakır. */
function normalizeHref(value: string) {
  const href = value.trim();
  if (!href) return "";
  if (/^(https?:|mailto:|\/|#)/i.test(href)) return href;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(href)) return `mailto:${href}`;
  return `https://${href}`;
}

function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const [value, setValue] = useState<string>(editor.getAttributes("link").href ?? "");
  const apply = () => {
    const href = normalizeHref(value);
    const chain = editor.chain().focus().extendMarkRange("link");
    (href ? chain.setLink({ href }) : chain.unsetLink()).run();
    onDone();
  };
  return (
    <div className="flex items-center gap-1.5 p-1">
      <label htmlFor="baglanti-adresi" className="sr-only">
        Bağlantı adresi
      </label>
      <input
        id="baglanti-adresi"
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          // Form gönderilmesin
          if (event.key === "Enter") {
            event.preventDefault();
            apply();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onDone();
            editor.commands.focus();
          }
        }}
        placeholder="https://… ya da /blog/…"
        className="h-8 w-64 rounded-lg border border-border bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none"
      />
      <button type="button" onClick={apply} className="h-8 rounded-lg bg-brand-accent px-3 text-xs font-semibold text-brand-accent-foreground">
        Uygula
      </button>
    </div>
  );
}

function ImageForm({ editor }: { editor: Editor }) {
  const read = () => editor.getAttributes("image") as { alt?: string | null; href?: string | null };
  const [alt, setAlt] = useState(read().alt ?? "");
  const [href, setHref] = useState(read().href ?? "");
  useEffect(() => {
    setAlt(read().alt ?? "");
    setHref(read().href ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, editor.state.selection]);

  const leave = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      editor.commands.focus();
    }
  };
  const inputClass =
    "h-8 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none";

  return (
    <div className="flex w-72 flex-col gap-1.5 p-1.5">
      <label htmlFor="gorsel-aciklama" className="sr-only">
        Görsel açıklaması
      </label>
      <input
        id="gorsel-aciklama"
        value={alt}
        onChange={(event) => {
          setAlt(event.target.value);
          editor.chain().updateAttributes("image", { alt: event.target.value }).run();
        }}
        onKeyDown={leave}
        placeholder="Görsel açıklaması (erişilebilirlik için)"
        className={inputClass}
      />
      <div className="flex items-center gap-1.5">
        <label htmlFor="gorsel-baglanti" className="sr-only">
          Görsel bağlantısı
        </label>
        <input
          id="gorsel-baglanti"
          value={href}
          onChange={(event) => setHref(event.target.value)}
          onBlur={() => editor.chain().updateAttributes("image", { href: normalizeHref(href) || null }).run()}
          onKeyDown={(event) => {
            if (event.key === "Enter") editor.chain().updateAttributes("image", { href: normalizeHref(href) || null }).run();
            leave(event);
          }}
          placeholder="Tıklanınca gideceği adres (isteğe bağlı)"
          className={inputClass}
        />
        <ToolButton label="Görseli kaldır" icon={Trash2} onClick={() => editor.chain().focus().deleteSelection().run()} />
      </div>
    </div>
  );
}

export function RichEditor({ initialMarkdown, onChange, onUploadImage }: RichEditorProps) {
  const [mode, setMode] = useState<"gorsel" | "markdown">("gorsel");
  const [source, setSource] = useState(initialMarkdown);
  const [linkOpen, setLinkOpen] = useState(false);
  const [uploading, setUploading] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  // Eklenti ve editör seçenekleri bir kez oluşur; değişen fonksiyonlara ref ile erişilir
  const uploadRef = useRef(onUploadImage);
  uploadRef.current = onUploadImage;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
        // Markdown'da karşılığı yok
        underline: false,
        // Görsele verilen bağlantıyı da okuyabilen sürüm aşağıda ayrıca ekleniyor
        link: false,
        dropcursor: { color: "hsl(var(--brand-accent))", width: 2 },
      }),
      MarkdownLink.configure({ openOnClick: false, autolink: true, defaultProtocol: "https", HTMLAttributes: { rel: "noopener noreferrer", target: null } }),
      // Markdown'daki gibi satır içi; bağlantısı varsa `href` özelliğinde taşınır
      LinkedImage.configure({ inline: true, allowBase64: false }),
      TableKit.configure({ table: { resizable: false } }),
      Placeholder.configure({
        placeholder: ({ node }) => (node.type.name === "heading" ? "Başlık" : "Yazmaya başla… Blok eklemek için “/” yaz"),
      }),
      CharacterCount,
      Markdown,
      SlashCommand.configure({ getItems: () => slashItems(() => fileRef.current?.click()) }),
    ],
    content: initialMarkdown,
    contentType: "markdown",
    editorProps: {
      attributes: {
        class: cn(PROSE_CLASS, "tiptap-content min-h-[32rem] px-5 py-6 focus:outline-none md:px-8 md:py-8"),
        "aria-label": "Yazı içeriği",
        "aria-multiline": "true",
        role: "textbox",
      },
      handleKeyDown: (view, event) => {
        // ⌘K / Ctrl+K: seçili metne bağlantı
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          if (!view.state.selection.empty || editorRef.current?.isActive("link")) setLinkOpen(true);
          return true;
        }
        return false;
      },
      handlePaste: (view, event) => {
        const files = Array.from(event.clipboardData?.files ?? []).filter((file) => IMAGE_TYPES.includes(file.type));
        if (!files.length) return false;
        event.preventDefault();
        files.forEach((file) => insertUploaded(file, view.state.selection.from));
        return true;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = Array.from(event.dataTransfer?.files ?? []).filter((file) => IMAGE_TYPES.includes(file.type));
        if (!files.length) return false;
        event.preventDefault();
        const pos = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.from;
        files.forEach((file) => insertUploaded(file, pos));
        return true;
      },
    },
    onUpdate: ({ editor }) => changeRef.current(editor.getMarkdown()),
  });

  const editorRef = useRef(editor);
  editorRef.current = editor;

  async function insertUploaded(file: File, pos?: number) {
    setUploading((count) => count + 1);
    const url = await uploadRef.current(file);
    setUploading((count) => count - 1);
    const current = editorRef.current;
    if (!url || !current) return;
    const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    const at = pos !== undefined ? Math.min(pos, current.state.doc.content.size) : undefined;
    const image = { type: "image", attrs: { src: url, alt } };
    if (at !== undefined) current.chain().focus().insertContentAt(at, image).run();
    else current.chain().focus().insertContent(image).run();
  }

  const state = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            strike: editor.isActive("strike"),
            code: editor.isActive("code"),
            link: editor.isActive("link"),
            h2: editor.isActive("heading", { level: 2 }),
            h3: editor.isActive("heading", { level: 3 }),
            bulletList: editor.isActive("bulletList"),
            orderedList: editor.isActive("orderedList"),
            blockquote: editor.isActive("blockquote"),
            codeBlock: editor.isActive("codeBlock"),
            table: editor.isActive("table"),
            selectionEmpty: editor.state.selection.empty,
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
            words: editor.storage.characterCount.words() as number,
          }
        : null,
  });

  // Not: useEditorState, düzenleyici oluştuğu anda değil ilk işlemde dolar; o zamana kadar varsayılanlar kullanılır.
  // Seçim kalkınca bağlantı formunu kapat
  useEffect(() => {
    if (state?.selectionEmpty && !state.link) setLinkOpen(false);
  }, [state?.selectionEmpty, state?.link]);

  function switchMode(next: "gorsel" | "markdown") {
    if (!editor || next === mode) return;
    if (next === "markdown") setSource(editor.getMarkdown());
    else editor.commands.setContent(source, { contentType: "markdown", emitUpdate: false });
    setMode(next);
  }

  if (!editor) return <EditorSkeleton />;

  const ui = state ?? { ...IDLE_STATE, words: editor.storage.characterCount.words() as number };

  const chain = () => editor.chain().focus();
  const minutes = Math.max(1, Math.round(ui.words / 200));

  return (
    <div className="rounded-2xl border border-border bg-card">
      {/* Araç çubuğu */}
      <div className="sticky top-16 z-20 rounded-t-2xl border-b border-border bg-card/95 backdrop-blur">
        <div role="toolbar" aria-label="Biçimlendirme" className="flex items-center gap-0.5 overflow-x-auto px-2 py-1.5">
          {mode === "gorsel" ? (
            <>
              <ToolButton label="Geri al" shortcut={`${MOD}Z`} icon={Undo2} disabled={!ui.canUndo} onClick={() => chain().undo().run()} />
              <ToolButton label="Yinele" shortcut={`${MOD}⇧Z`} icon={Redo2} disabled={!ui.canRedo} onClick={() => chain().redo().run()} />
              <Divider />
              <ToolButton label="Başlık 2" icon={Heading2} active={ui.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
              <ToolButton label="Başlık 3" icon={Heading3} active={ui.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()} />
              <Divider />
              <ToolButton label="Kalın" shortcut={`${MOD}B`} icon={Bold} active={ui.bold} onClick={() => chain().toggleBold().run()} />
              <ToolButton label="İtalik" shortcut={`${MOD}I`} icon={Italic} active={ui.italic} onClick={() => chain().toggleItalic().run()} />
              <ToolButton label="Üstü çizili" icon={Strikethrough} active={ui.strike} onClick={() => chain().toggleStrike().run()} />
              <ToolButton label="Satır içi kod" shortcut={`${MOD}E`} icon={Code} active={ui.code} onClick={() => chain().toggleCode().run()} />
              <ToolButton
                label={ui.selectionEmpty && !ui.link ? "Bağlantı (önce metni seç)" : "Bağlantı"}
                shortcut={`${MOD}K`}
                icon={Link2}
                active={ui.link}
                disabled={ui.selectionEmpty && !ui.link}
                onClick={() => setLinkOpen(true)}
              />
              <Divider />
              <ToolButton label="Madde listesi" icon={List} active={ui.bulletList} onClick={() => chain().toggleBulletList().run()} />
              <ToolButton label="Numaralı liste" icon={ListOrdered} active={ui.orderedList} onClick={() => chain().toggleOrderedList().run()} />
              <ToolButton label="Alıntı" icon={Quote} active={ui.blockquote} onClick={() => chain().toggleBlockquote().run()} />
              <ToolButton label="Kod bloğu" icon={Code2} active={ui.codeBlock} onClick={() => chain().toggleCodeBlock().run()} />
              <ToolButton label="Ayırıcı çizgi" icon={Minus} onClick={() => chain().setHorizontalRule().run()} />
              <Divider />
              <ToolButton
                label="Tablo ekle"
                icon={Table2}
                disabled={ui.table}
                onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
              />
              <ToolButton label="Görsel ekle" icon={ImagePlus} onClick={() => fileRef.current?.click()}>
                <span className="hidden sm:inline">Görsel</span>
              </ToolButton>
            </>
          ) : (
            <p className="px-2 text-xs text-muted-foreground">Markdown kaynağını düzenliyorsun. Görsel düzenleyiciye dönünce değişiklikler aktarılır.</p>
          )}
          <span className="ml-auto pl-2" />
          <ToolButton
            label={mode === "markdown" ? "Görsel düzenleyiciye dön" : "Markdown kaynağını göster"}
            icon={FileCode2}
            active={mode === "markdown"}
            onClick={() => switchMode(mode === "markdown" ? "gorsel" : "markdown")}
          >
            <span className="hidden text-xs font-medium sm:inline">Markdown</span>
          </ToolButton>
        </div>

        {/* İmleç tablodayken tablo araçları */}
        {mode === "gorsel" && ui.table && (
          <div role="toolbar" aria-label="Tablo" className="flex items-center gap-0.5 overflow-x-auto border-t border-border px-2 py-1 text-xs">
            <span className="px-1.5 font-medium text-muted-foreground">Tablo</span>
            <ToolButton label="Alta satır ekle" icon={Rows3} onClick={() => chain().addRowAfter().run()}>
              <span>+ Satır</span>
            </ToolButton>
            <ToolButton label="Sağa sütun ekle" icon={Columns3} onClick={() => chain().addColumnAfter().run()}>
              <span>+ Sütun</span>
            </ToolButton>
            <ToolButton label="Satırı sil" icon={Rows3} onClick={() => chain().deleteRow().run()}>
              <span>− Satır</span>
            </ToolButton>
            <ToolButton label="Sütunu sil" icon={Columns3} onClick={() => chain().deleteColumn().run()}>
              <span>− Sütun</span>
            </ToolButton>
            <Divider />
            <ToolButton label="Tabloyu sil" icon={Trash2} onClick={() => chain().deleteTable().run()}>
              <span>Tabloyu sil</span>
            </ToolButton>
          </div>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          Array.from(event.target.files ?? []).forEach((file) => insertUploaded(file));
          event.target.value = "";
        }}
      />

      {/* Seçim menüsü: metin biçimi, bağlantı ya da görsel açıklaması */}
      <BubbleMenu
        editor={editor}
        options={{ placement: "top", offset: 8 }}
        shouldShow={({ editor, state: editorState }) => {
          if (mode !== "gorsel" || editor.isActive("codeBlock")) return false;
          return !editorState.selection.empty || editor.isActive("link");
        }}
        className="z-30 rounded-xl border border-border bg-card shadow-xl shadow-black/10 dark:shadow-black/40"
      >
        {editor.isActive("image") ? (
          <ImageForm editor={editor} />
        ) : linkOpen ? (
          <LinkForm editor={editor} onDone={() => setLinkOpen(false)} />
        ) : ui.selectionEmpty && ui.link ? (
          <div className="flex items-center gap-1 p-1 text-sm">
            <a
              href={editor.getAttributes("link").href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-[16rem] items-center gap-1.5 truncate rounded-lg px-2 py-1 text-brand-accent hover:bg-muted"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{editor.getAttributes("link").href}</span>
            </a>
            <ToolButton label="Bağlantıyı düzenle" icon={Link2} onClick={() => setLinkOpen(true)} />
            <ToolButton label="Bağlantıyı kaldır" icon={Link2Off} onClick={() => chain().extendMarkRange("link").unsetLink().run()} />
          </div>
        ) : (
          <div className="flex items-center gap-0.5 p-1">
            <ToolButton label="Kalın" icon={Bold} active={ui.bold} onClick={() => chain().toggleBold().run()} />
            <ToolButton label="İtalik" icon={Italic} active={ui.italic} onClick={() => chain().toggleItalic().run()} />
            <ToolButton label="Üstü çizili" icon={Strikethrough} active={ui.strike} onClick={() => chain().toggleStrike().run()} />
            <ToolButton label="Satır içi kod" icon={Code} active={ui.code} onClick={() => chain().toggleCode().run()} />
            <Divider />
            <ToolButton label="Bağlantı" icon={Link2} active={ui.link} onClick={() => setLinkOpen(true)} />
          </div>
        )}
      </BubbleMenu>

      {/* Markdown görünümünde düzenleyici gizlenir ama yerinde kalır (geçmiş ve seçim korunur) */}
      <EditorContent editor={editor} className={mode === "gorsel" ? undefined : "hidden"} />
      {mode === "markdown" && (
        <>
          <label htmlFor="markdown-kaynak" className="sr-only">
            Markdown kaynağı
          </label>
          <textarea
            id="markdown-kaynak"
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              changeRef.current(event.target.value);
            }}
            className="block min-h-[32rem] w-full resize-y border-0 bg-transparent p-5 font-mono text-sm leading-relaxed text-foreground focus:outline-none md:p-8"
          />
        </>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-border px-4 py-2 text-xs text-muted-foreground">
        <span>
          {ui.words} kelime · yaklaşık {minutes} dk okuma
        </span>
        <span aria-live="polite">
          {uploading > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Görsel yükleniyor…
            </span>
          ) : (
            <span className="hidden sm:inline">Blok eklemek için “/” · görselleri sürükleyip bırakabilir ya da yapıştırabilirsin</span>
          )}
        </span>
      </div>
    </div>
  );
}

export function EditorSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card" aria-busy="true" aria-label="Düzenleyici yükleniyor">
      <div className="h-11 rounded-t-2xl border-b border-border" />
      <div className="min-h-[32rem] space-y-4 p-8">
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
