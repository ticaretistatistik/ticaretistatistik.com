"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, BookOpen, BookOpenText, CornerDownLeft, FileText, FolderKanban, Search, X } from "lucide-react";
import MiniSearch from "minisearch";
import { docs } from "#site/content";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

type ItemType = "Doc" | "Blog" | "Project" | "Term";

interface SearchItem {
  id: string;
  title: string;
  description?: string;
  permalink: string;
  type: ItemType;
}

const TYPE_LABEL: Record<ItemType, string> = { Doc: "Doküman", Blog: "Blog", Project: "Proje", Term: "Sözlük" };

const SECTION_LABEL: Record<string, string> = { python: "Python", r: "R", jasp: "JASP", spss: "SPSS", tableau: "Tableau" };

/** "jasp/kurulum" gibi alt sayfalarda başlığın önüne bölüm adını koyar (aynı adlı sayfalar ayırt edilsin). */
function sectionOf(item: SearchItem) {
  if (item.type !== "Doc" || !item.id.includes("/")) return null;
  const parent = item.id.split("/")[0];
  return SECTION_LABEL[parent] ?? parent;
}

// Arama dizini (modül yüklenirken bir kez kurulur)
const searchIndex = new MiniSearch<SearchItem & { content: string }>({
  fields: ["title", "description", "content"],
  storeFields: ["title", "description", "permalink", "type"],
  searchOptions: { prefix: true, fuzzy: 0.2, boost: { title: 3 } },
});

if (searchIndex.documentCount === 0) {
  searchIndex.addAll([
    ...docs.map((doc) => ({
      id: doc.slug,
      title: doc.title,
      description: doc.description || "",
      content: doc.content || "",
      permalink: doc.permalink,
      type: "Doc" as const,
    })),
  ]);
}

// Arama kutusu boşken gösterilen hızlı erişim listesi (blog yazıları açılışta eklenir)
const docQuickLinks: SearchItem[] = docs
  .filter((doc) => doc.slug !== "index" && !doc.slug.includes("/"))
  .map((doc) => ({ id: doc.slug, title: doc.title, description: doc.description, permalink: doc.permalink, type: "Doc" as const }));

interface RemoteItem {
  slug: string;
  title: string;
  description: string;
  content: string;
  permalink: string;
}

/**
 * Blog yazıları ve projeler veritabanında; arama ilk açıldığında /api/arama'dan bir kez yüklenir.
 * Hızlı erişim listesi için en yeni blog yazılarını döndürür.
 */
let blogLoad: Promise<SearchItem[]> | null = null;
function loadBlogPosts() {
  blogLoad ??= fetch("/api/arama")
    .then((response) => (response.ok ? response.json() : { posts: [], projects: [], terms: [] }))
    .then(({ posts = [], projects = [], terms = [] }: { posts?: RemoteItem[]; projects?: RemoteItem[]; terms?: RemoteItem[] }) => {
      const toItem = (type: "Blog" | "Project" | "Term", prefix: string) => (item: RemoteItem) => ({
        id: `${prefix}-${item.slug}`,
        title: item.title,
        description: item.description,
        content: item.content,
        permalink: item.permalink,
        type,
      });
      const postItems = posts.map(toItem("Blog", "blog"));
      const projectItems = projects.map(toItem("Project", "proje"));
      const termItems = terms.map(toItem("Term", "terim"));
      searchIndex.addAll([...postItems, ...projectItems, ...termItems].filter((item) => !searchIndex.has(item.id)));
      return postItems.map(({ content: _content, ...item }) => item);
    })
    .catch(() => {
      blogLoad = null;
      return [];
    });
  return blogLoad;
}

export function SearchDialog() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const listRef = React.useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [recentPosts, setRecentPosts] = React.useState<SearchItem[]>([]);
  const [indexVersion, setIndexVersion] = React.useState(0);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadBlogPosts().then((posts) => {
      if (cancelled) return;
      setRecentPosts(posts.slice(0, 3));
      setIndexVersion((version) => version + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-search", onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-search", onOpen);
    };
  }, []);

  const searching = query.trim().length > 1;

  const items = React.useMemo<SearchItem[]>(() => {
    if (!searching) return [...docQuickLinks, ...recentPosts];
    return searchIndex
      .search(query)
      .slice(0, 20)
      .map((result) => ({
        id: String(result.id),
        title: result.title,
        description: result.description,
        permalink: result.permalink,
        type: result.type,
      }));
    // indexVersion: blog yazıları dizine eklendiğinde sonuçları yenile
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, searching, recentPosts, indexVersion]);

  React.useEffect(() => setActive(0), [query]);

  React.useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setQuery("");
  }

  function select(item: SearchItem | undefined) {
    if (!item) return;
    handleOpenChange(false);
    router.push(item.permalink);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!items.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => (index + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => (index - 1 + items.length) % items.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      select(items[active]);
    }
  }

  const listId = "site-search-results";
  const optionId = (index: number) => `site-search-option-${index}`;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={handleOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] animate-fade-in bg-brand-navy/30 backdrop-blur-sm [animation-duration:200ms] dark:bg-black/60" />
        {/* inset-0 + m-auto + h-fit: transform kullanmadan iki eksende de tam ortalar */}
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[60] m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl animate-dialog-in flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-brand-navy/20 focus:outline-none dark:shadow-black/70"
        >
          <DialogPrimitive.Title className="sr-only">Sitede ara</DialogPrimitive.Title>

          <div className="flex items-center gap-3 border-b border-border px-4">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              role="combobox"
              aria-expanded={items.length > 0}
              aria-controls={listId}
              aria-activedescendant={items.length ? optionId(active) : undefined}
              aria-autocomplete="list"
              aria-label="Dokümanlarda ve blog yazılarında ara"
              className="h-14 w-full bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
              placeholder="Doküman veya blog yazısı ara…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onInputKeyDown}
              autoFocus
            />
            <DialogPrimitive.Close
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-border px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              <span className="hidden sm:inline">esc</span>
              <X className="h-4 w-4 sm:hidden" />
              <span className="sr-only">Aramayı kapat</span>
            </DialogPrimitive.Close>
          </div>

          <div ref={listRef} className="h-[min(22rem,calc(100dvh-10rem))] overflow-y-auto overscroll-contain p-2">
            {searching && items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-muted text-muted-foreground">
                  <Search className="h-5 w-5" />
                </span>
                <p className="text-sm text-muted-foreground">
                  &ldquo;<span className="font-medium text-foreground">{query}</span>&rdquo; için sonuç bulunamadı.
                </p>
              </div>
            ) : (
              <>
                <p className="px-3 pb-1.5 pt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                  {searching ? `${items.length} sonuç` : "Hızlı erişim"}
                </p>
                <div role="listbox" id={listId} aria-label="Arama sonuçları" className="flex flex-col gap-0.5">
                  {items.map((item, index) => {
                    const Icon = item.type === "Blog" ? FileText : item.type === "Project" ? FolderKanban : item.type === "Term" ? BookOpenText : BookOpen;
                    const selected = index === active;
                    return (
                      <button
                        key={`${item.type}-${item.id}`}
                        id={optionId(index)}
                        data-index={index}
                        role="option"
                        aria-selected={selected}
                        tabIndex={-1}
                        type="button"
                        onMouseMove={() => setActive(index)}
                        onClick={() => select(item)}
                        className={cn(
                          "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors",
                          selected ? "bg-muted" : "hover:bg-muted/60",
                        )}
                      >
                        <span
                          className={cn(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors",
                            selected ? "border-brand-accent/40 bg-brand-accent text-brand-accent-foreground" : "border-border bg-background text-muted-foreground",
                          )}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {sectionOf(item) && <span className="font-normal text-muted-foreground">{sectionOf(item)} / </span>}
                            {item.title}
                          </span>
                          {item.description && (
                            <span className="block truncate text-xs text-muted-foreground">{item.description}</span>
                          )}
                        </span>
                        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                          {TYPE_LABEL[item.type]}
                        </span>
                        <ArrowRight className={cn("h-4 w-4 shrink-0 text-muted-foreground transition-opacity", selected ? "opacity-100" : "opacity-0")} />
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="hidden items-center gap-4 border-t border-border px-4 py-2.5 font-mono text-[11px] text-muted-foreground sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5">↑</kbd>
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5">↓</kbd>
              gezin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="inline-flex items-center rounded border border-border bg-background px-1.5 py-0.5">
                <CornerDownLeft className="h-3 w-3" />
              </kbd>
              aç
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="rounded border border-border bg-background px-1.5 py-0.5">esc</kbd>
              kapat
            </span>
            <span className="ml-auto">⌘K ile her yerden aç</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
