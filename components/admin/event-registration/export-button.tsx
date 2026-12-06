"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { slugify } from "@/lib/slug";

/** Katılımcı listesini tarayıcıda .xlsx olarak indirir (veri sayfada zaten var; sunucuya ayrıca gidilmez). */
export function ExportButton({ title, header, rows }: { title: string; header: string[]; rows: string[][] }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      const { utils, writeFile } = await import("xlsx");
      const sheet = utils.aoa_to_sheet([header, ...rows]);
      sheet["!cols"] = header.map((label, index) => ({ wch: Math.min(40, Math.max(label.length, ...rows.map((row) => (row[index] ?? "").length)) + 2) }));
      const book = utils.book_new();
      utils.book_append_sheet(book, sheet, "Katılımcılar");
      writeFile(book, `${slugify(title) || "etkinlik"}-katilimcilar.xlsx`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={busy || rows.length === 0}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50"
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSpreadsheet className="h-4 w-4" />}
      Excel indir
    </button>
  );
}
