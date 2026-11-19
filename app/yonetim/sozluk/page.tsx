import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronDown, Mail, Trash2 } from "lucide-react";
import { TermForm } from "@/components/admin/term-form";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill, shortDate } from "@/components/mentorship/parts";
import { requireRole } from "@/lib/auth";
import { compareTerms, type GlossarySuggestionRow, type GlossaryTermRow } from "@/lib/glossary";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { deleteTermAction, rejectSuggestionAction } from "./actions";

export const metadata: Metadata = { title: "Sözlük" };

const SUGGESTION_FILTERS = [
  { key: "bekleyen", label: "Bekleyen", status: "pending" },
  { key: "onaylanan", label: "Onaylanan", status: "accepted" },
  { key: "reddedilen", label: "Reddedilen", status: "rejected" },
] as const;

const OK: Record<string, string> = {
  onaylandi: "Öneri onaylandı; terim sözlükte yayında.",
  reddedildi: "Öneri reddedildi.",
  silindi: "Terim silindi.",
};

const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none";

export default async function GlossaryAdminPage(
  props: { searchParams: Promise<{ sekme?: string; durum?: string; tamam?: string; hata?: string }> }
) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const supabase = await createClient();
  const [{ data: suggestionRows }, { data: termRows }] = await Promise.all([
    supabase.from("glossary_suggestions").select("*").order("created_at", { ascending: false }),
    supabase.from("glossary_terms").select("*"),
  ]);
  const suggestions = suggestionRows ?? [];
  const terms = [...(termRows ?? [])].sort(compareTerms);
  const termById = new Map(terms.map((term) => [term.id, term]));

  const tab = searchParams.sekme === "terimler" ? "terimler" : "oneriler";
  const filter = SUGGESTION_FILTERS.find((item) => item.key === searchParams.durum) ?? SUGGESTION_FILTERS[0];
  const pending = suggestions.filter((suggestion) => suggestion.status === "pending").length;
  const visible = suggestions.filter((suggestion) => suggestion.status === filter.status);
  const notice = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: "İşlem yapılamadı; sayfayı yenileyip tekrar dene." } : null;

  function SuggestionCard({ suggestion }: { suggestion: GlossarySuggestionRow }) {
    const target = suggestion.term_id ? termById.get(suggestion.term_id) : undefined;
    const isEdit = suggestion.kind === "edit";
    return (
      <article className="rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={isEdit ? "wait" : "new"}>{isEdit ? `Düzeltme: ${target?.term ?? "silinmiş terim"}` : "Yeni terim"}</Pill>
              <span className="text-xs text-muted-foreground">{shortDate.format(new Date(suggestion.created_at))}</span>
            </div>
            <h3 className="mt-2 text-lg font-semibold text-foreground">
              {suggestion.term}
              {suggestion.en && <span className="ml-2 text-sm font-normal italic text-muted-foreground">{suggestion.en}</span>}
            </h3>
          </div>
          <div className="text-right text-xs text-muted-foreground">
            <p>{suggestion.contributor_name || "Adsız öneri"}</p>
            {suggestion.contributor_email && (
              <a href={`mailto:${suggestion.contributor_email}`} className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                <Mail className="h-3.5 w-3.5" />
                {suggestion.contributor_email}
              </a>
            )}
            {suggestion.contributor_name && <p>{suggestion.show_name ? "Adı terimde görünecek" : "Adı yayınlanmayacak"}</p>}
          </div>
        </div>

        {suggestion.note && <p className="mt-3 rounded-xl bg-muted/50 px-3 py-2 text-sm text-foreground">Önerenin notu: {suggestion.note}</p>}

        {isEdit && target && suggestion.status === "pending" && (
          <div className="mt-4 rounded-xl border border-dashed border-border p-4 text-sm">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Şu anki tanım</p>
            <p className="mt-2 text-foreground">{target.definition}</p>
            {target.example && <p className="mt-2 whitespace-pre-line text-muted-foreground">Örnek: {target.example}</p>}
          </div>
        )}

        {suggestion.status === "pending" ? (
          <div className="mt-5 border-t border-border pt-5">
            <p className="mb-4 text-sm font-semibold text-foreground">Önerilen hâli (yayınlamadan önce düzenleyebilirsin)</p>
            <TermForm
              mode="accept"
              suggestionId={suggestion.id}
              values={{
                id: isEdit ? target?.id : undefined,
                slug: isEdit ? target?.slug : undefined,
                term: suggestion.term,
                en: suggestion.en,
                definition: suggestion.definition,
                example: suggestion.example,
                related: suggestion.related,
              }}
            />
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">Reddet</summary>
              <form action={rejectSuggestionAction} className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input type="hidden" name="suggestion_id" value={suggestion.id} />
                <label htmlFor={`ret-${suggestion.id}`} className="sr-only">
                  Ret notu
                </label>
                <input id={`ret-${suggestion.id}`} name="note" maxLength={500} placeholder="Kısa not (kayıt için, isteğe bağlı)" className={cn(fieldClass, "sm:flex-1")} />
                <button type="submit" className={cn(button, "border border-rose-500/40 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}>
                  Öneriyi reddet
                </button>
              </form>
            </details>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4 text-sm text-muted-foreground">
            <span>
              {suggestion.status === "accepted" ? "Onaylandı" : "Reddedildi"}
              {suggestion.reviewed_at && ` · ${shortDate.format(new Date(suggestion.reviewed_at))}`}
              {suggestion.review_note && ` · ${suggestion.review_note}`}
            </span>
            {suggestion.status === "accepted" && target && (
              <a href={`/sozluk/${target.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-accent hover:underline">
                Terimi gör
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span className="sr-only">(yeni sekmede açılır)</span>
              </a>
            )}
          </div>
        )}
      </article>
    );
  }

  function TermRow({ term }: { term: GlossaryTermRow }) {
    return (
      <li>
        <details className="group">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 hover:bg-muted/40 md:px-6 [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground">
                {term.term}
                {term.en && <span className="ml-2 text-sm font-normal italic text-muted-foreground">{term.en}</span>}
              </p>
              <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{term.definition}</p>
            </div>
            {term.status === "draft" && <Pill tone="muted">Taslak</Pill>}
            <span className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium text-foreground">
              Düzenle
              <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="border-t border-border bg-background/50 p-4 md:px-6 md:py-5">
            <TermForm
              mode="edit"
              values={{
                id: term.id,
                slug: term.slug,
                term: term.term,
                en: term.en,
                definition: term.definition,
                example: term.example,
                related: term.related,
                contributors: term.contributors,
                published: term.status === "published",
              }}
            />
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
              {term.status === "published" && (
                <a href={`/sozluk/${term.slug}`} target="_blank" rel="noopener noreferrer" className="mr-auto inline-flex items-center gap-1 text-xs text-brand-accent hover:underline">
                  Sözlükte gör
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span className="sr-only">(yeni sekmede açılır)</span>
                </a>
              )}
              <ConfirmButton
                action={deleteTermAction}
                fields={{ id: term.id }}
                confirm={`"${term.term}" sözlükten silinsin mi?`}
                className={cn(button, "ml-auto text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}
              >
                <Trash2 className="h-4 w-4" />
                Sil
              </ConfirmButton>
            </div>
          </div>
        </details>
      </li>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Sözlük</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Siteden gelen terim önerilerini incele, gerekirse düzenleyip yayınla. Öneri sahibi adının görünmesini seçtiyse katkıda bulunanlara kendiliğinden eklenir.
          </p>
        </div>
        <a href="/sozluk" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          Herkese açık sözlük
          <ArrowUpRight className="h-4 w-4" />
          <span className="sr-only">(yeni sekmede açılır)</span>
        </a>
      </div>

      <nav aria-label="Bölüm" className="mt-8 flex gap-1 border-b border-border">
        {[
          { key: "oneriler", label: "Öneriler", count: pending },
          { key: "terimler", label: `Terimler (${terms.length})`, count: 0 },
        ].map((item) => (
          <Link
            key={item.key}
            href={`/yonetim/sozluk?sekme=${item.key}`}
            aria-current={tab === item.key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex items-center gap-2 border-b-2 px-3 pb-3 text-sm font-medium transition-colors",
              tab === item.key ? "border-brand-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            {item.count > 0 && <span className="rounded-full bg-brand-accent px-1.5 py-px font-mono text-[11px] text-brand-accent-foreground">{item.count}</span>}
          </Link>
        ))}
      </nav>

      {notice?.text && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            notice.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {notice.text}
        </p>
      )}

      {tab === "oneriler" ? (
        <>
          <nav aria-label="Duruma göre filtrele" className="mt-6 flex flex-wrap gap-2">
            {SUGGESTION_FILTERS.map((item) => (
              <Link
                key={item.key}
                href={`/yonetim/sozluk?durum=${item.key}`}
                aria-current={filter.key === item.key ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors",
                  filter.key === item.key ? "border-brand-accent bg-brand-accent text-brand-accent-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
                <span className="font-mono text-[11px] opacity-70">{suggestions.filter((suggestion) => suggestion.status === item.status).length}</span>
              </Link>
            ))}
          </nav>
          <div className="mt-6 space-y-4">
            {visible.length ? (
              visible.map((suggestion) => <SuggestionCard key={suggestion.id} suggestion={suggestion} />)
            ) : (
              <p className="rounded-2xl border border-dashed border-border px-6 py-14 text-center text-sm text-muted-foreground">Bu filtrede öneri yok.</p>
            )}
          </div>
        </>
      ) : (
        <>
          <section className="mt-6 rounded-2xl border border-border bg-card p-5 md:p-6">
            <h2 className="mb-4 font-semibold text-foreground">Yeni terim</h2>
            <TermForm mode="create" />
          </section>
          <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {terms.map((term) => (
              <TermRow key={term.id} term={term} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
