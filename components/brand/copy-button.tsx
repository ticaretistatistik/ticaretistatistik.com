"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
}

/** Değeri panoya kopyalar; kısa bir "Kopyalandı" geri bildirimi gösterir. */
export function CopyButton({ value, label, className }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      // Pano izni yoksa sessizce geç; değer zaten ekranda okunabilir.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "group/copy inline-flex items-center gap-1.5 rounded-md font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
    >
      {label && <span className="opacity-60">{label}</span>}
      <span>{value}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity group-hover/copy:opacity-60 group-focus-visible/copy:opacity-60" />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? `${value} kopyalandı` : `${value} değerini kopyala`}
      </span>
    </button>
  );
}
