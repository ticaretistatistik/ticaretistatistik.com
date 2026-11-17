"use client";

import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import type { ResultUnit } from "@/lib/project-meta";
import { cn } from "@/lib/utils";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/20";
const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";
const addButton =
  "inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 text-sm font-medium text-foreground transition-colors hover:border-brand-accent hover:text-brand-accent";

function move<T>(list: T[], index: number, delta: number) {
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(index + delta, 0, item);
  return next;
}

// ---------------------------------------------------------------------
// Bağlantılar
// ---------------------------------------------------------------------
export interface LinkDraft {
  id: number;
  label: string;
  url: string;
}

export function LinkListEditor({ value, onChange, nextId }: { value: LinkDraft[]; onChange: (next: LinkDraft[]) => void; nextId: () => number }) {
  const update = (index: number, patch: Partial<LinkDraft>) => onChange(value.map((link, i) => (i === index ? { ...link, ...patch } : link)));
  return (
    <div className="space-y-2">
      {value.map((link, index) => (
        <div key={link.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
          <span
            aria-hidden="true"
            className={cn(
              "hidden h-6 shrink-0 items-center rounded-full px-2 text-[10px] font-semibold uppercase tracking-wider sm:inline-flex",
              index === 0 ? "bg-brand-accent/15 text-brand-accent" : "text-muted-foreground",
            )}
          >
            {index === 0 ? "Ana" : `${index + 1}.`}
          </span>
          <label className="sr-only" htmlFor={`baglanti-ad-${link.id}`}>
            {index + 1}. bağlantının adı
          </label>
          <input
            id={`baglanti-ad-${link.id}`}
            value={link.label}
            onChange={(event) => update(index, { label: event.target.value })}
            placeholder="Düğme yazısı (ör. GitHub)"
            maxLength={60}
            className={cn(inputClass, "sm:w-44 sm:flex-none")}
          />
          <label className="sr-only" htmlFor={`baglanti-adres-${link.id}`}>
            {index + 1}. bağlantının adresi
          </label>
          <input
            id={`baglanti-adres-${link.id}`}
            value={link.url}
            onChange={(event) => update(index, { url: event.target.value })}
            placeholder="https://… ya da /blog/…"
            inputMode="url"
            className={cn(inputClass, "flex-1 font-mono text-xs")}
          />
          <div className="flex items-center">
            <button type="button" className={iconButton} aria-label="Yukarı taşı" disabled={index === 0} onClick={() => onChange(move(value, index, -1))}>
              <ArrowUp className="h-4 w-4" />
            </button>
            <button type="button" className={iconButton} aria-label="Aşağı taşı" disabled={index === value.length - 1} onClick={() => onChange(move(value, index, 1))}>
              <ArrowDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              className={cn(iconButton, "hover:bg-rose-500/10 hover:text-rose-600")}
              aria-label={`${link.label || "Bağlantıyı"} kaldır`}
              onClick={() => onChange(value.filter((_, i) => i !== index))}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}
      <button type="button" className={addButton} onClick={() => onChange([...value, { id: nextId(), label: "", url: "" }])}>
        <Plus className="h-4 w-4" />
        Bağlantı ekle
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------
// Anket sonuçları
// ---------------------------------------------------------------------
export interface ResultDraft {
  id: number;
  question: string;
  note: string;
  unit: ResultUnit;
  items: { id: number; label: string; value: string }[];
}

export function ResultsEditor({ value, onChange, nextId }: { value: ResultDraft[]; onChange: (next: ResultDraft[]) => void; nextId: () => number }) {
  const update = (index: number, patch: Partial<ResultDraft>) => onChange(value.map((result, i) => (i === index ? { ...result, ...patch } : result)));

  return (
    <div className="space-y-4">
      {value.map((result, index) => {
        const numbers = result.items.map((item) => Number(item.value)).filter((number) => Number.isFinite(number) && number >= 0);
        const max = Math.max(...numbers, 1);
        const total = numbers.reduce((sum, number) => sum + number, 0);
        const updateItem = (itemIndex: number, patch: Partial<ResultDraft["items"][number]>) =>
          update(index, { items: result.items.map((item, i) => (i === itemIndex ? { ...item, ...patch } : item)) });

        return (
          <fieldset key={result.id} className="rounded-xl border border-border bg-background p-4">
            <legend className="sr-only">{index + 1}. soru</legend>
            <div className="flex items-start gap-2">
              <span className="mt-2 font-mono text-xs text-muted-foreground">{index + 1}.</span>
              <div className="min-w-0 flex-1 space-y-2">
                <label className="sr-only" htmlFor={`soru-${result.id}`}>
                  Soru metni
                </label>
                <input
                  id={`soru-${result.id}`}
                  value={result.question}
                  onChange={(event) => update(index, { question: event.target.value })}
                  placeholder="Soru (ör. Hangi yazılımı en sık kullanıyorsun?)"
                  maxLength={200}
                  className={cn(inputClass, "font-medium")}
                />
                <label className="sr-only" htmlFor={`not-${result.id}`}>
                  Soru notu
                </label>
                <input
                  id={`not-${result.id}`}
                  value={result.note}
                  onChange={(event) => update(index, { note: event.target.value })}
                  placeholder="Not (isteğe bağlı, ör. Birden fazla seçenek işaretlenebildi.)"
                  maxLength={200}
                  className={cn(inputClass, "text-xs")}
                />
              </div>
              <div role="radiogroup" aria-label="Birim" className="flex shrink-0 rounded-lg border border-border p-0.5">
                {(["%", "kişi"] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    role="radio"
                    aria-checked={result.unit === unit}
                    onClick={() => update(index, { unit })}
                    className={cn(
                      "h-7 rounded-md px-2.5 text-xs font-medium transition-colors",
                      result.unit === unit ? "bg-brand-accent text-brand-accent-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {unit}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={cn(iconButton, "hover:bg-rose-500/10 hover:text-rose-600")}
                aria-label={`${index + 1}. soruyu kaldır`}
                onClick={() => onChange(value.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <ul className="mt-3 space-y-1.5 pl-5">
              {result.items.map((item, itemIndex) => {
                const number = Number(item.value);
                const width = Number.isFinite(number) && number > 0 ? (number / max) * 100 : 0;
                return (
                  <li key={item.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_auto] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto]">
                    <label className="sr-only" htmlFor={`secenek-${item.id}`}>
                      Seçenek
                    </label>
                    <input
                      id={`secenek-${item.id}`}
                      value={item.label}
                      onChange={(event) => updateItem(itemIndex, { label: event.target.value })}
                      placeholder="Seçenek"
                      maxLength={80}
                      className={inputClass}
                    />
                    <label className="sr-only" htmlFor={`deger-${item.id}`}>
                      Değer
                    </label>
                    <input
                      id={`deger-${item.id}`}
                      value={item.value}
                      onChange={(event) => updateItem(itemIndex, { value: event.target.value.replace(",", ".") })}
                      inputMode="decimal"
                      placeholder={result.unit === "%" ? "%" : "kişi"}
                      className={cn(inputClass, "text-right font-mono tabular-nums")}
                    />
                    <span aria-hidden="true" className="hidden h-2 overflow-hidden rounded-full bg-muted sm:block">
                      <span className="block h-full rounded-full bg-brand-accent/70 transition-[width]" style={{ width: `${width}%` }} />
                    </span>
                    <button
                      type="button"
                      className={iconButton}
                      aria-label={`${item.label || "Seçeneği"} kaldır`}
                      onClick={() => update(index, { items: result.items.filter((_, i) => i !== itemIndex) })}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 pl-5">
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-brand-accent hover:bg-muted"
                onClick={() => update(index, { items: [...result.items, { id: nextId(), label: "", value: "" }] })}
              >
                <Plus className="h-3.5 w-3.5" />
                Seçenek ekle
              </button>
              {result.unit === "%" && numbers.length > 0 && (
                <span className={cn("font-mono text-xs", Math.abs(total - 100) > 1 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")}>
                  Toplam %{Math.round(total * 10) / 10}
                </span>
              )}
            </div>
          </fieldset>
        );
      })}
      <button
        type="button"
        className={addButton}
        onClick={() =>
          onChange([
            ...value,
            { id: nextId(), question: "", note: "", unit: "%", items: [{ id: nextId(), label: "", value: "" }, { id: nextId(), label: "", value: "" }] },
          ])
        }
      >
        <Plus className="h-4 w-4" />
        Soru ekle
      </button>
    </div>
  );
}
