"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  FileSpreadsheet,
  FileUp,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type { CertificateContent } from "@/lib/certificate/pdf";
import type { ParsedSheet } from "@/lib/certificate/sheet";
import {
  DEFAULT_TEMPLATE,
  MAX_SIGNERS,
  availableTokens,
  columnLetter,
  extractParticipants,
  fillTokens,
  guessNameColumn,
  sanitizeTemplate,
  type CertificateTemplate,
  type Participant,
  type SheetMapping,
} from "@/lib/certificate/template";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";
import { fieldClass, labelClass } from "../form-parts";
import { CertificateMailer, type MailAccount } from "./certificate-mailer";

const STORAGE_KEY = "katilim-belgesi:sablon";
const MAX_FILE_BYTES = 10 * 1024 * 1024;

// PDF (pdf-lib + fontkit) ve Excel (SheetJS) kütüphaneleri büyük; sayfa açılınca değil, gerektiğinde yüklenir
const loadPdf = () => import("@/lib/certificate/pdf");
const loadSheet = () => import("@/lib/certificate/sheet");
const PREVIEW_ROWS = 15;
const PREVIEW_COLUMNS = 12;

export function Section({ step, title, hint, children }: { step: number; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-accent font-mono text-xs font-semibold text-brand-accent-foreground">{step}</span>
        <div>
          <h2 className="font-semibold text-foreground">{title}</h2>
          {hint && <p className="mt-0.5 text-sm text-muted-foreground">{hint}</p>}
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function Field({ id, label, hint, children, className }: { id: string; label: ReactNode; hint?: string; children: ReactNode; className?: string }) {
  return (
    // Etiketler farklı uzunlukta olsa da aynı satırdaki kutular hizalı kalsın
    <div className={cn("flex flex-col", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-auto pt-1.5">{children}</div>
    </div>
  );
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

const formatBytes = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Etkinlik kaydından gelen hazır liste (yoklamada giriş yapanlar) ve etkinlik bilgileri. */
export interface StudioSource {
  sheet: ParsedSheet;
  label: string;
  eventName: string;
  eventDate: string;
  eventPlace: string;
}

/**
 * Katılım belgesi stüdyosu: Excel'den katılımcıları okur, şablonu düzenler, PDF'leri ZIP olarak indirir.
 * `source` verilirse liste etkinlik kaydından hazır gelir (yine de başka bir dosya yüklenebilir).
 */
export function CertificateStudio({ source, mail }: { source?: StudioSource; mail: MailAccount }) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [mapping, setMapping] = useState<SheetMapping>({ headerRow: 1, firstRow: 2, lastRow: null, nameColumn: null, numberColumn: null });
  const [template, setTemplate] = useState<CertificateTemplate>(DEFAULT_TEMPLATE);
  const [loaded, setLoaded] = useState(false);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const templateFileRef = useRef<HTMLInputElement>(null);

  // Şablon bu tarayıcıda hatırlanır (katılımcı listesi hiçbir yerde saklanmaz). Etkinlik kaydından
  // gelindiyse etkinlik adı, tarihi ve yeri kayıtlı şablonun üzerine yazılır.
  useEffect(() => {
    let next = DEFAULT_TEMPLATE;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) next = sanitizeTemplate(JSON.parse(saved));
    } catch {
      // Depolama kapalıysa varsayılan şablonla devam
    }
    if (source) {
      next = { ...next, eventName: source.eventName.slice(0, 120), eventDate: source.eventDate.slice(0, 60), eventPlace: source.eventPlace.slice(0, 80) };
      setSheets([source.sheet]);
      setFileName(source.label);
      selectSheet([source.sheet], 0);
    }
    setTemplate(next);
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(template));
    } catch {
      // yok say
    }
  }, [template, loaded]);

  const sheet = sheets[sheetIndex];
  const rows = useMemo(() => sheet?.rows ?? [], [sheet]);
  const headers = useMemo(() => (mapping.headerRow > 0 ? rows[mapping.headerRow - 1] ?? [] : []), [rows, mapping.headerRow]);
  const { participants, skipped } = useMemo(() => extractParticipants(rows, mapping, template), [rows, mapping, template]);
  const tokens = useMemo(() => availableTokens(headers, sheet?.columnCount ?? 0), [headers, sheet]);
  const sample: Participant = { row: 0, name: "Ad Soyad", number: `${template.numberPrefix}${String(template.numberStart).padStart(3, "0")}`, cells: [] };
  const current = participants[Math.min(previewIndex, participants.length - 1)] ?? sample;

  const contentFor = (participant: Participant): CertificateContent => {
    const fill = (text: string) => fillTokens(text, participant, template, headers);
    return {
      layout: template.layout,
      kicker: fill(template.kicker),
      title: fill(template.title),
      intro: fill(template.intro),
      name: participant.name,
      body: fill(template.body),
      number: template.showNumber ? participant.number : null,
      signers: template.signers,
      eventName: template.eventName,
    };
  };
  const currentContent = contentFor(current);
  const unknownTokens = Array.from(new Set([currentContent.kicker, currentContent.title, currentContent.intro, currentContent.body].join(" ").match(/\{[^{}]{1,40}\}/g) ?? []));

  // Canlı önizleme: gerçek PDF, kısa bir beklemeyle yeniden üretilir
  const previewKey = JSON.stringify(currentContent);
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { loadAssets, renderCertificate } = await loadPdf();
        const bytes = await renderCertificate(await loadAssets(), JSON.parse(previewKey) as CertificateContent);
        if (cancelled) return;
        const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        setPreviewError(null);
      } catch {
        if (!cancelled) setPreviewError("Önizleme oluşturulamadı.");
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [previewKey, loaded]);

  // Sayfadan çıkınca son önizleme adresi bırakılır
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    [],
  );

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileError(null);
    setResult(null);
    if (file.size > MAX_FILE_BYTES) return setFileError("Dosya en fazla 10 MB olabilir.");
    try {
      const { parseSpreadsheet } = await loadSheet();
      const parsed = await parseSpreadsheet(file);
      if (!parsed.length || parsed.every((item) => !item.rows.length)) return setFileError("Dosyada okunabilir bir tablo bulunamadı.");
      setSheets(parsed);
      setFileName(file.name);
      const first = parsed.findIndex((item) => item.rows.length > 0);
      selectSheet(parsed, Math.max(0, first));
    } catch {
      setFileError("Dosya okunamadı. .xlsx, .xls, .ods ya da .csv olduğundan emin ol.");
    }
  }

  /** Sayfa seçilince başlık satırı ve ad sütunu tahmin edilir (ilk 10 satıra bakılır). */
  function selectSheet(list: ParsedSheet[], index: number) {
    setSheetIndex(index);
    setPreviewIndex(0);
    const target = list[index];
    let headerRow = 0;
    let nameColumn: number | null = null;
    for (let row = 0; row < Math.min(10, target.rows.length); row += 1) {
      const guess = guessNameColumn(target.rows[row]);
      if (guess !== null) {
        headerRow = row + 1;
        nameColumn = guess;
        break;
      }
    }
    setMapping({ headerRow, firstRow: headerRow + 1, lastRow: null, nameColumn, numberColumn: null });
  }

  const update = <K extends keyof CertificateTemplate>(key: K, value: CertificateTemplate[K]) => setTemplate((previous) => ({ ...previous, [key]: value }));
  const setRow = (key: "headerRow" | "firstRow" | "lastRow") => (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value === "" ? null : Math.max(0, Math.floor(Number(event.target.value)));
    setMapping((previous) => {
      if (key === "lastRow") return { ...previous, lastRow: value };
      if (key === "headerRow") {
        const header = value ?? 0;
        return { ...previous, headerRow: header, firstRow: previous.firstRow <= header ? header + 1 : previous.firstRow };
      }
      return { ...previous, firstRow: Math.max(1, value ?? 1) };
    });
    setPreviewIndex(0);
  };

  function insertToken(token: string) {
    const element = bodyRef.current;
    const text = `{${token}}`;
    const start = element?.selectionStart ?? template.body.length;
    const end = element?.selectionEnd ?? start;
    update("body", `${template.body.slice(0, start)}${text}${template.body.slice(end)}`.slice(0, 600));
    requestAnimationFrame(() => {
      element?.focus();
      element?.setSelectionRange(start + text.length, start + text.length);
    });
  }

  async function generateAll() {
    if (!participants.length) return;
    setResult(null);
    setProgress({ done: 0, total: participants.length });
    try {
      const { certificateFileName, loadAssets, renderCertificate, zipFiles } = await loadPdf();
      const assets = await loadAssets();
      const files: Record<string, Uint8Array> = {};
      for (let index = 0; index < participants.length; index += 1) {
        files[certificateFileName(index, participants[index].name, participants.length)] = await renderCertificate(assets, contentFor(participants[index]));
        if (index % 5 === 4) {
          setProgress({ done: index + 1, total: participants.length });
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      const zip = zipFiles(files);
      const name = `katilim-belgeleri-${slugify(template.eventName) || "etkinlik"}.zip`;
      download(new Blob([zip], { type: "application/zip" }), name);
      setResult(`${participants.length} belge hazırlandı: ${name} (${formatBytes(zip.length)})`);
    } catch {
      setResult("Belgeler üretilirken bir hata oluştu. Lütfen tekrar dene.");
    } finally {
      setProgress(null);
    }
  }

  async function downloadCurrent() {
    const { certificateFileName, loadAssets, renderCertificate } = await loadPdf();
    const bytes = await renderCertificate(await loadAssets(), currentContent);
    download(new Blob([bytes as BlobPart], { type: "application/pdf" }), certificateFileName(Math.max(0, participants.indexOf(current)), current.name, participants.length || 1));
  }

  async function importTemplate(file: File | undefined) {
    if (!file) return;
    try {
      setTemplate(sanitizeTemplate(JSON.parse(await file.text())));
    } catch {
      setFileError("Şablon dosyası okunamadı.");
    }
  }

  /** Tek katılımcının PDF'i (e-posta eki için). */
  async function certificateFor(participant: Participant) {
    const { certificateFileName, loadAssets, renderCertificate } = await loadPdf();
    const bytes = await renderCertificate(await loadAssets(), contentFor(participant));
    return new File([bytes as BlobPart], certificateFileName(Math.max(0, participants.indexOf(participant)), participant.name, participants.length || 1), { type: "application/pdf" });
  }

  const columnOptions = Array.from({ length: sheet?.columnCount ?? 0 }, (_, index) => {
    const header = headers[index]?.trim();
    const sampleValue = rows[mapping.firstRow - 1]?.[index]?.trim();
    return { index, label: `${columnLetter(index)}${header ? ` — ${header}` : sampleValue ? ` — ör. ${sampleValue}` : ""}`.slice(0, 60) };
  });
  const inRange = (rowNumber: number) => rowNumber >= mapping.firstRow && rowNumber <= (mapping.lastRow ?? rows.length);
  const generating = progress !== null;

  return (
    <div className="space-y-6">
      {/* 1. Katılımcı listesi (tablo için tam genişlik) */}
        <Section
          step={1}
          title="Katılımcı listesi"
          hint={
            <span className="inline-flex items-start gap-1.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              {source
                ? "Liste etkinlik kaydından geldi: yoklamada giriş yapanlar. Başka bir liste kullanmak için dosya yükleyebilirsin; yüklenen dosya kaydedilmez."
                : "Dosya tarayıcında işlenir ve kaydedilmez. Katılımcı bilgisi yalnızca belgeleri e-postayla gönderirsen sunucudan geçer."}
            </span>
          }
        >
          <label
            htmlFor="belge-dosya"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-background px-6 py-8 text-center transition-colors hover:border-brand-accent focus-within:border-brand-accent"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              onFile(event.dataTransfer.files?.[0]);
            }}
          >
            {fileName ? <FileSpreadsheet className="h-8 w-8 text-brand-accent" /> : <Upload className="h-8 w-8 text-muted-foreground" />}
            <span className="text-sm font-semibold text-foreground">{fileName ?? "Excel dosyasını seç ya da buraya sürükle"}</span>
            <span className="text-xs text-muted-foreground">.xlsx, .xls, .ods ya da .csv · en fazla 10 MB</span>
            <input
              id="belge-dosya"
              type="file"
              accept=".xlsx,.xls,.ods,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv"
              className="sr-only"
              onChange={(event) => {
                onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
          {fileError && (
            <p role="alert" className="mt-3 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-4 w-4" />
              {fileError}
            </p>
          )}

          {sheet && (
            <>
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {sheets.length > 1 && (
                  <Field id="belge-sayfa" label="Sayfa" className="col-span-2 sm:col-span-4">
                    <select id="belge-sayfa" value={sheetIndex} onChange={(event) => selectSheet(sheets, Number(event.target.value))} className={fieldClass}>
                      {sheets.map((item, index) => (
                        <option key={item.name} value={index}>
                          {item.name} ({item.rows.length} satır)
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                <Field id="belge-baslik-satiri" label="Başlık satırı" hint="Yoksa 0">
                  <input id="belge-baslik-satiri" type="number" min={0} max={rows.length} value={mapping.headerRow} onChange={setRow("headerRow")} className={fieldClass} />
                </Field>
                <Field id="belge-ilk-satir" label="İlk katılımcı satırı" hint="Başlığın altı">
                  <input id="belge-ilk-satir" type="number" min={1} max={rows.length} value={mapping.firstRow} onChange={setRow("firstRow")} className={fieldClass} />
                </Field>
                <Field id="belge-son-satir" label="Son satır" hint="Boşsa sona kadar">
                  <input id="belge-son-satir" type="number" min={mapping.firstRow} max={rows.length} value={mapping.lastRow ?? ""} onChange={setRow("lastRow")} placeholder={String(rows.length)} className={fieldClass} />
                </Field>
                <Field id="belge-ad-sutunu" label="Ad soyad sütunu" hint="Zorunlu">
                  <select
                    id="belge-ad-sutunu"
                    value={mapping.nameColumn ?? ""}
                    onChange={(event) => setMapping({ ...mapping, nameColumn: event.target.value === "" ? null : Number(event.target.value) })}
                    className={cn(fieldClass, mapping.nameColumn === null && "border-amber-500")}
                  >
                    <option value="">Seç</option>
                    {columnOptions.map((option) => (
                      <option key={option.index} value={option.index}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field id="belge-no-sutunu" label="Belge no" className="col-span-2">
                  <select
                    id="belge-no-sutunu"
                    value={mapping.numberColumn ?? ""}
                    onChange={(event) => setMapping({ ...mapping, numberColumn: event.target.value === "" ? null : Number(event.target.value) })}
                    className={fieldClass}
                  >
                    <option value="">Otomatik numara ({template.numberPrefix}001…)</option>
                    {columnOptions.map((option) => (
                      <option key={option.index} value={option.index}>
                        Sütundan: {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <p className="col-span-2 self-end text-sm text-muted-foreground" aria-live="polite">
                  <strong className="text-foreground">{participants.length}</strong> katılımcı
                  {skipped > 0 && ` · ${skipped} boş satır atlandı`}
                </p>
              </div>

              {/* Tablo önizlemesi */}
              <div className="mt-5 overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/60">
                    <tr>
                      <th className="w-10 px-2 py-1.5 text-center font-mono font-normal text-muted-foreground">#</th>
                      {Array.from({ length: Math.min(sheet.columnCount, PREVIEW_COLUMNS) }, (_, index) => (
                        <th
                          key={index}
                          className={cn(
                            "px-2 py-1.5 font-mono font-semibold",
                            index === mapping.nameColumn ? "text-emerald-700 dark:text-emerald-300" : index === mapping.numberColumn ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground",
                          )}
                        >
                          {columnLetter(index)}
                          {index === mapping.nameColumn && " · ad"}
                          {index === mapping.numberColumn && " · no"}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.slice(0, PREVIEW_ROWS).map((row, rowIndex) => {
                      const rowNumber = rowIndex + 1;
                      const isHeader = rowNumber === mapping.headerRow;
                      return (
                        <tr key={rowNumber} className={cn(isHeader ? "bg-brand-accent/10 font-semibold" : !inRange(rowNumber) && "opacity-40")}>
                          <td className="px-2 py-1.5 text-center font-mono text-muted-foreground">{rowNumber}</td>
                          {row.slice(0, PREVIEW_COLUMNS).map((cell, columnIndex) => (
                            <td
                              key={columnIndex}
                              className={cn(
                                "max-w-[12rem] truncate px-2 py-1.5 text-foreground",
                                !isHeader && columnIndex === mapping.nameColumn && inRange(rowNumber) && "bg-emerald-500/10",
                              )}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {(rows.length > PREVIEW_ROWS || sheet.columnCount > PREVIEW_COLUMNS) && (
                <p className="mt-2 text-xs text-muted-foreground">
                  İlk {Math.min(rows.length, PREVIEW_ROWS)} satır ve {Math.min(sheet.columnCount, PREVIEW_COLUMNS)} sütun gösteriliyor; tablo {rows.length} satır, {sheet.columnCount} sütun.
                </p>
              )}
            </>
          )}
        </Section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="min-w-0 space-y-6">
        {/* 2. Belge metni */}
        <Section step={2} title="Belge metni" hint="Metinlerde yer tutucular her katılımcı için doldurulur.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
            <Field id="belge-etkinlik" label="Etkinlik adı" hint="{etkinlik}" className="sm:col-span-6">
              <input id="belge-etkinlik" value={template.eventName} onChange={(event) => update("eventName", event.target.value.slice(0, 120))} placeholder="ör. Veri Bilimine Giriş Atölyesi" className={fieldClass} />
            </Field>
            <Field id="belge-tarih" label="Tarih" hint="{tarih}" className="sm:col-span-3">
              <input id="belge-tarih" value={template.eventDate} onChange={(event) => update("eventDate", event.target.value.slice(0, 60))} placeholder="ör. 18 Kasım 2026" className={fieldClass} />
            </Field>
            <Field id="belge-yer" label="Yer" hint="{yer}" className="sm:col-span-3">
              <input id="belge-yer" value={template.eventPlace} onChange={(event) => update("eventPlace", event.target.value.slice(0, 80))} placeholder="ör. Sütlüce Yerleşkesi" className={fieldClass} />
            </Field>
            <Field id="belge-ust" label="Üst satır" className="sm:col-span-6">
              <input id="belge-ust" value={template.kicker} onChange={(event) => update("kicker", event.target.value.slice(0, 80))} className={fieldClass} />
            </Field>
            <Field id="belge-baslik" label="Başlık" className="sm:col-span-3">
              <input id="belge-baslik" value={template.title} onChange={(event) => update("title", event.target.value.slice(0, 60))} className={fieldClass} />
            </Field>
            <Field id="belge-giris" label="İsimden önceki satır" className="sm:col-span-3">
              <input id="belge-giris" value={template.intro} onChange={(event) => update("intro", event.target.value.slice(0, 80))} className={fieldClass} />
            </Field>
            <Field id="belge-aciklama" label="Açıklama" hint="İsimden sonraki paragraf." className="sm:col-span-6">
              <textarea
                id="belge-aciklama"
                ref={bodyRef}
                value={template.body}
                onChange={(event) => update("body", event.target.value.slice(0, 600))}
                rows={3}
                className={fieldClass}
              />
            </Field>
            <div className="sm:col-span-6">
              <p className="text-xs text-muted-foreground">Eklemek için tıkla:</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[...tokens.fixed, ...tokens.named, ...tokens.letters].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => insertToken(token)}
                    className="rounded-full border border-border bg-background px-2.5 py-0.5 font-mono text-xs text-foreground transition-colors hover:border-brand-accent hover:text-brand-accent"
                  >
                    {`{${token}}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Section>

        {/* 3. Görünüm ve imzalar */}
        <Section step={3} title="Görünüm ve imzalar">
          <fieldset>
            <legend className={labelClass}>Düzen</legend>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:max-w-md">
              {(
                [
                  { value: "serit", label: "Lacivert şerit" },
                  { value: "cerceve", label: "Çerçeve" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={template.layout === option.value}
                  onClick={() => update("layout", option.value)}
                  className={cn(
                    "rounded-xl border p-2 text-left text-sm transition-colors",
                    template.layout === option.value ? "border-brand-accent ring-2 ring-brand-accent/30" : "border-border hover:border-foreground/20",
                  )}
                >
                  <span aria-hidden="true" className="relative block aspect-[297/210] overflow-hidden rounded-md border border-border bg-[#FBFAF6]">
                    {option.value === "serit" ? (
                      <>
                        <span className="absolute inset-y-0 left-0 w-1/4 bg-[#1F274B]" />
                        <span className="absolute left-[34%] top-[30%] h-1 w-1/3 rounded bg-[#1F274B]" />
                        <span className="absolute left-[34%] top-[48%] h-1.5 w-1/2 rounded bg-[#1F274B]/70" />
                        <span className="absolute left-[34%] top-[60%] h-0.5 w-1/2 rounded bg-[#5B6386]/50" />
                      </>
                    ) : (
                      <>
                        <span className="absolute inset-[6%] rounded-sm border-2 border-[#1F274B]" />
                        <span className="absolute left-1/2 top-[32%] h-1 w-1/3 -translate-x-1/2 rounded bg-[#1F274B]" />
                        <span className="absolute left-1/2 top-[48%] h-1.5 w-1/2 -translate-x-1/2 rounded bg-[#1F274B]/70" />
                        <span className="absolute left-1/2 top-[60%] h-0.5 w-1/2 -translate-x-1/2 rounded bg-[#5B6386]/50" />
                      </>
                    )}
                  </span>
                  <span className="mt-2 block font-medium text-foreground">{option.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className={labelClass}>İmzalar</legend>
            <div className="mt-2 space-y-2">
              {template.signers.map((signer, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <label className="sr-only" htmlFor={`imza-ad-${index}`}>
                    {index + 1}. imzacının adı
                  </label>
                  <input
                    id={`imza-ad-${index}`}
                    value={signer.name}
                    onChange={(event) => update("signers", template.signers.map((item, i) => (i === index ? { ...item, name: event.target.value.slice(0, 60) } : item)))}
                    placeholder="Ad soyad"
                    className={cn(fieldClass, "sm:flex-1")}
                  />
                  <label className="sr-only" htmlFor={`imza-unvan-${index}`}>
                    {index + 1}. imzacının unvanı
                  </label>
                  <input
                    id={`imza-unvan-${index}`}
                    value={signer.title}
                    onChange={(event) => update("signers", template.signers.map((item, i) => (i === index ? { ...item, title: event.target.value.slice(0, 60) } : item)))}
                    placeholder="Unvan"
                    className={cn(fieldClass, "sm:flex-1")}
                  />
                  <button
                    type="button"
                    aria-label={`${index + 1}. imzayı kaldır`}
                    onClick={() => update("signers", template.signers.filter((_, i) => i !== index))}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {template.signers.length < MAX_SIGNERS && (
                <button
                  type="button"
                  onClick={() => update("signers", [...template.signers, { name: "", title: "" }])}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-dashed border-border px-3.5 text-sm font-medium text-foreground hover:border-brand-accent hover:text-brand-accent"
                >
                  <Plus className="h-4 w-4" />
                  İmza ekle
                </button>
              )}
            </div>
          </fieldset>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex cursor-pointer items-center gap-2 self-end pb-2.5 text-sm text-foreground">
              <input type="checkbox" checked={template.showNumber} onChange={(event) => update("showNumber", event.target.checked)} className="h-4 w-4 accent-[hsl(var(--brand-accent))]" />
              Belge numarası yaz
            </label>
            <Field id="belge-no-onek" label="Numara öneki">
              <input id="belge-no-onek" value={template.numberPrefix} onChange={(event) => update("numberPrefix", event.target.value.slice(0, 24))} disabled={!template.showNumber} className={fieldClass} />
            </Field>
            <Field id="belge-no-baslangic" label="Başlangıç numarası">
              <input
                id="belge-no-baslangic"
                type="number"
                min={0}
                value={template.numberStart}
                onChange={(event) => update("numberStart", Math.max(0, Math.floor(Number(event.target.value) || 0)))}
                disabled={!template.showNumber}
                className={fieldClass}
              />
            </Field>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-t border-border pt-5">
            <button
              type="button"
              onClick={() => download(new Blob([JSON.stringify(template, null, 2)], { type: "application/json" }), `belge-sablonu-${slugify(template.eventName) || "etkinlik"}.json`)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm text-foreground hover:bg-muted"
            >
              <FileDown className="h-4 w-4" />
              Şablonu dışa aktar
            </button>
            <input
              ref={templateFileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(event) => {
                importTemplate(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <button type="button" onClick={() => templateFileRef.current?.click()} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3.5 text-sm text-foreground hover:bg-muted">
              <FileUp className="h-4 w-4" />
              Şablon içe aktar
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm("Şablon varsayılan hâline dönsün mü?")) setTemplate(DEFAULT_TEMPLATE);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4" />
              Varsayılana dön
            </button>
          </div>
        </Section>

        {/* 4. E-posta */}
        <CertificateMailer
          // Başka liste yüklenince gönderim durumu sıfırlansın
          key={`${fileName}:${sheetIndex}`}
          mail={mail}
          participants={participants}
          current={current}
          columns={columnOptions}
          fill={(text, participant) => fillTokens(text, participant, template, headers)}
          certificateFor={certificateFor}
        />
        </div>

        {/* Önizleme ve üretim */}
        <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-foreground">Önizleme</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Önceki katılımcı"
                disabled={previewIndex <= 0 || !participants.length}
                onClick={() => setPreviewIndex((index) => Math.max(0, index - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[4.5rem] text-center font-mono text-xs text-muted-foreground" aria-live="polite">
                {participants.length ? `${Math.min(previewIndex, participants.length - 1) + 1} / ${participants.length}` : "örnek"}
              </span>
              <button
                type="button"
                aria-label="Sonraki katılımcı"
                disabled={previewIndex >= participants.length - 1}
                onClick={() => setPreviewIndex((index) => Math.min(participants.length - 1, index + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="mt-3 aspect-[297/210] overflow-hidden rounded-lg border border-border bg-muted">
            {previewUrl ? (
              <iframe title={`${current.name} katılım belgesi önizlemesi`} src={`${previewUrl}#toolbar=0&navpanes=0&view=FitH`} className="h-full w-full" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Önizleme hazırlanıyor…
              </div>
            )}
          </div>
          {previewError && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{previewError}</p>}
          {unknownTokens.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Tanınmayan yer tutucu: {unknownTokens.join(", ")}
            </p>
          )}
          <button type="button" onClick={downloadCurrent} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-accent hover:underline">
            <Download className="h-4 w-4" />
            Bu belgeyi PDF olarak indir
          </button>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <button
            type="button"
            onClick={generateAll}
            disabled={!participants.length || generating}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-6 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-50 dark:hover:bg-brand-light"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {participants.length ? `${participants.length} belgeyi ZIP olarak indir` : "Önce katılımcı listesini yükle"}
          </button>
          {progress && (
            <div className="mt-3" role="status" aria-live="polite">
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-brand-accent transition-[width]" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {progress.done} / {progress.total} belge hazırlandı…
              </p>
            </div>
          )}
          {result && (
            <p role="status" className="mt-3 text-sm text-foreground">
              {result}
            </p>
          )}
          {mapping.nameColumn === null && sheet && <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">Ad soyad sütununu seç.</p>}
        </div>
        </aside>
      </div>
    </div>
  );
}
