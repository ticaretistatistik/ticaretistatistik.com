"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { formatForCopy, formatNumber, parseNumberInput } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

// Araç sayfalarının ortak parçaları: bölüm kartı, alan, Türkçe sayı kutusu, seçim düğmeleri, sonuç kartı.

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";
export const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30";
export const labelClass = "text-sm font-medium text-foreground";
export const secondaryButton = cn(
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
  focusRing,
);
export const selectedButton = "border-brand-accent bg-brand-light/60 dark:bg-brand-accent/15";

export function Section({ title, description, children, action, className }: { title: string; description?: ReactNode; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5 md:p-6", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Field({ id, label, hint, error, children, className }: { id: string; label: ReactNode; hint?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-hata`} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

interface NumberFieldProps {
  id: string;
  label: ReactNode;
  value: number;
  onChange: (value: number) => void;
  hint?: ReactNode;
  min?: number;
  /** Alt sınır dahil değilse (ör. σ > 0). */
  exclusiveMin?: boolean;
  max?: number;
  integer?: boolean;
  className?: string;
}

/**
 * Sayı kutusu: "3,5" ve "3.5" ikisi de kabul edilir. Yazarken geçersiz/boş bir ara durum
 * (ör. "-" ya da silinmiş kutu) son geçerli değeri sıfırlamaz; hata kutunun altında söylenir.
 */
export function NumberField({ id, label, value, onChange, hint, min, exclusiveMin, max, integer, className }: NumberFieldProps) {
  // Kutudaki yazı: tam duyarlık, ondalık virgül ("1e-5" gibi bilimsel gösterim de okunabilir)
  const [draft, setDraft] = useState(() => (Number.isFinite(value) ? formatForCopy(value) : ""));
  const [error, setError] = useState<string | null>(null);

  // Değer dışarıdan değişince (ör. sıfırla, hazır ayar) kutuyu güncelle
  useEffect(() => {
    if (parseNumberInput(draft) !== value && Number.isFinite(value)) {
      setDraft(formatForCopy(value));
      setError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const validate = (number: number): string | null => {
    if (Number.isNaN(number)) return "Geçerli bir sayı gir (ör. 3,5).";
    if (integer && !Number.isInteger(number)) return "Tam sayı olmalı.";
    if (min !== undefined && (exclusiveMin ? number <= min : number < min)) return exclusiveMin ? `${formatNumber(min)}'dan büyük olmalı.` : `En az ${formatNumber(min)} olmalı.`;
    if (max !== undefined && number > max) return `En fazla ${formatNumber(max)} olabilir.`;
    return null;
  };

  return (
    <Field id={id} label={label} hint={hint} error={error} className={className}>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={draft}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-hata` : undefined}
        onChange={(event) => {
          const text = event.target.value;
          setDraft(text);
          const number = parseNumberInput(text);
          const problem = validate(number);
          setError(text.trim() === "" ? "Bir değer gir." : problem);
          if (!problem) onChange(number);
        }}
        className={cn(fieldClass, "tabular-nums", error && "border-red-500 focus:border-red-500 focus:ring-red-500/30")}
      />
    </Field>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

/** Radyo düğmesi grubu, hap görünümünde. */
export function Segmented<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  className,
  hideLegend,
}: {
  legend: string;
  name: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  hideLegend?: boolean;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className={cn(labelClass, "mb-1.5", hideLegend && "sr-only")}>{legend}</legend>
      <div className={cn("grid gap-2", className ?? "grid-cols-2")}>
        {options.map(({ value: optionValue, label, icon: Icon }) => (
          <label
            key={optionValue}
            className={cn(
              "flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2 text-center text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent",
              value === optionValue ? cn(selectedButton, "text-foreground") : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            <input type="radio" name={name} value={optionValue} checked={value === optionValue} onChange={() => onChange(optionValue)} className="sr-only" />
            {Icon && <Icon aria-hidden className="h-4 w-4 shrink-0" />}
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Sonuç kartı: değer önde (büyük), etiket ve kısa açıklama altta. */
export function Stat({ label, value, hint, emphasis, className }: { label: ReactNode; value: ReactNode; hint?: ReactNode; emphasis?: boolean; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-border bg-background p-3.5", emphasis && "border-brand-accent/40 bg-brand-light/40 dark:bg-brand-accent/10", className)}>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className={cn("mt-1 break-words font-semibold text-foreground", emphasis ? "text-2xl" : "text-lg")}>{value}</div>
      {hint && <div className="mt-1 text-xs leading-snug text-muted-foreground">{hint}</div>}
    </div>
  );
}
