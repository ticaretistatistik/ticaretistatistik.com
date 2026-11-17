"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Extension, type Editor, type Range } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import {
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface SlashItem {
  title: string;
  hint: string;
  keywords: string[];
  icon: LucideIcon;
  run: (editor: Editor, range: Range) => void;
}

/** Görsel ekleme dosya seçiciyi açtığı için dışarıdan verilir. */
export function slashItems(onImage: () => void): SlashItem[] {
  return [
    { title: "Metin", hint: "Düz paragraf", keywords: ["paragraf", "metin", "text"], icon: Pilcrow, run: (e, r) => e.chain().focus().deleteRange(r).setParagraph().run() },
    { title: "Başlık 2", hint: "Bölüm başlığı", keywords: ["baslik", "başlık", "h2", "heading"], icon: Heading2, run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 2 }).run() },
    { title: "Başlık 3", hint: "Alt başlık", keywords: ["baslik", "başlık", "h3", "alt"], icon: Heading3, run: (e, r) => e.chain().focus().deleteRange(r).setHeading({ level: 3 }).run() },
    { title: "Madde listesi", hint: "Noktalı liste", keywords: ["liste", "madde", "bullet", "ul"], icon: List, run: (e, r) => e.chain().focus().deleteRange(r).toggleBulletList().run() },
    { title: "Numaralı liste", hint: "1, 2, 3…", keywords: ["liste", "numara", "sirali", "sıralı", "ol"], icon: ListOrdered, run: (e, r) => e.chain().focus().deleteRange(r).toggleOrderedList().run() },
    { title: "Alıntı", hint: "Vurgulu not ya da alıntı", keywords: ["alinti", "alıntı", "quote", "not"], icon: Quote, run: (e, r) => e.chain().focus().deleteRange(r).toggleBlockquote().run() },
    { title: "Kod bloğu", hint: "Python, R, SQL…", keywords: ["kod", "code", "python"], icon: Code2, run: (e, r) => e.chain().focus().deleteRange(r).toggleCodeBlock().run() },
    {
      title: "Tablo",
      hint: "3×3, başlık satırlı",
      keywords: ["tablo", "table"],
      icon: Table2,
      run: (e, r) => e.chain().focus().deleteRange(r).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
    },
    {
      title: "Görsel",
      hint: "Bilgisayardan yükle",
      keywords: ["gorsel", "görsel", "resim", "image", "foto"],
      icon: ImagePlus,
      run: (e, r) => {
        e.chain().focus().deleteRange(r).run();
        onImage();
      },
    },
    { title: "Ayırıcı çizgi", hint: "Bölümleri ayır", keywords: ["cizgi", "çizgi", "ayirici", "ayırıcı", "hr"], icon: Minus, run: (e, r) => e.chain().focus().deleteRange(r).setHorizontalRule().run() },
  ];
}

const normalize = (text: string) => text.toLocaleLowerCase("tr").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

export function filterSlashItems(items: SlashItem[], query: string) {
  const q = normalize(query.trim());
  if (!q) return items;
  return items.filter((item) => [item.title, ...item.keywords].some((word) => normalize(word).includes(q)));
}

interface MenuHandle {
  onKeyDown: (event: KeyboardEvent) => boolean;
}

const SlashMenu = forwardRef<MenuHandle, SuggestionProps<SlashItem, SlashItem>>(function SlashMenu({ items, command }, ref) {
  const [selected, setSelected] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => setSelected(0), [items]);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  useImperativeHandle(ref, () => ({
    onKeyDown: (event) => {
      if (!items.length) return false;
      if (event.key === "ArrowDown") {
        setSelected((index) => (index + 1) % items.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        setSelected((index) => (index - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        command(items[selected]);
        return true;
      }
      return false;
    },
  }));

  return (
    <div
      ref={listRef}
      role="listbox"
      aria-label="Blok ekle"
      className="max-h-80 w-72 overflow-y-auto rounded-2xl border border-border bg-card p-1.5 shadow-2xl shadow-black/10 dark:shadow-black/50"
    >
      {items.length ? (
        items.map((item, index) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              role="option"
              aria-selected={index === selected}
              data-index={index}
              onMouseEnter={() => setSelected(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => command(item)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors",
                index === selected ? "bg-muted" : "hover:bg-muted/60",
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-foreground">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">{item.title}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
              </span>
            </button>
          );
        })
      ) : (
        <p className="px-3 py-2.5 text-sm text-muted-foreground">Eşleşen blok yok</p>
      )}
    </div>
  );
});

/** "/" yazınca açılan blok menüsü. Öğeler `getItems` ile dışarıdan verilir. */
export const SlashCommand = Extension.create<{ getItems: () => SlashItem[] }>({
  name: "slashCommand",

  addOptions() {
    return { getItems: () => [] };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion<SlashItem, SlashItem>({
        editor: this.editor,
        char: "/",
        placement: "bottom-start",
        // Kod bloğu içinde "/" normal karakterdir
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => filterSlashItems(this.options.getItems(), query),
        command: ({ editor, range, props }) => props.run(editor, range),
        render: () => {
          let renderer: ReactRenderer<MenuHandle, SuggestionProps<SlashItem, SlashItem>> | null = null;
          let unmount: (() => void) | null = null;
          const close = () => {
            unmount?.();
            unmount = null;
            renderer?.destroy();
            renderer = null;
          };
          return {
            onStart: (props) => {
              renderer = new ReactRenderer(SlashMenu, { editor: props.editor, props, className: "z-50" });
              unmount = props.mount(renderer.element as HTMLElement);
            },
            onUpdate: (props) => renderer?.updateProps(props),
            onKeyDown: ({ event }: SuggestionKeyDownProps) => {
              if (event.key === "Escape") {
                close();
                return true;
              }
              return renderer?.ref?.onKeyDown(event) ?? false;
            },
            onExit: close,
          };
        },
      }),
    ];
  },
});
