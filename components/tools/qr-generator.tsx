"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Copy, Download, ImageOff, Link2, Lock, RotateCcw, Type, Upload, UserRound, Wifi } from "lucide-react";
import type QRCodeStyling from "qr-code-styling";
import type { DotType, Options } from "qr-code-styling";
import { BrandMark } from "@/components/brand/brand-mark";
import {
  QR_CAPACITY,
  colorWarning,
  qrPayload,
  utf8Length,
  type ContactData,
  type ErrorCorrection,
  type QrContentType,
  type WifiData,
  type WifiSecurity,
} from "@/lib/qr-content";
import { cn } from "@/lib/utils";

// QR kod oluşturucu: her şey tarayıcıda üretilir, girilen bilgiler (Wi‑Fi şifresi dahil) hiçbir
// yere gönderilmez. Çizim kütüphanesi (qr-code-styling) yalnızca bu sayfada, açılınca yüklenir.

const TYPES: { value: QrContentType; label: string; icon: typeof Link2 }[] = [
  { value: "url", label: "Bağlantı", icon: Link2 },
  { value: "text", label: "Metin", icon: Type },
  { value: "wifi", label: "Wi‑Fi", icon: Wifi },
  { value: "vcard", label: "Kişi kartı", icon: UserRound },
];

const DOT_STYLES: { value: DotType; label: string }[] = [
  { value: "square", label: "Kare" },
  { value: "rounded", label: "Yuvarlatılmış" },
  { value: "extra-rounded", label: "Çok yuvarlak" },
  { value: "dots", label: "Nokta" },
  { value: "classy", label: "Klasik" },
  { value: "classy-rounded", label: "Klasik yuvarlak" },
];

const EC_LEVELS: { value: ErrorCorrection; label: string }[] = [
  { value: "L", label: "Düşük (%7)" },
  { value: "M", label: "Orta (%15)" },
  { value: "Q", label: "Yüksek (%25)" },
  { value: "H", label: "En yüksek (%30)" },
];

/** Logo, kodun bir kısmını kapatır; hata düzeltme ne kadar yüksekse o kadar büyük logo okunabilir kalır. */
const MAX_LOGO: Record<ErrorCorrection, number> = { L: 0.2, M: 0.25, Q: 0.35, H: 0.4 };

const COLOR_PRESETS = [
  { label: "Lacivert", fg: "#1f274b", bg: "#ffffff" },
  { label: "Siyah", fg: "#000000", bg: "#ffffff" },
  { label: "Orta lacivert", fg: "#364ba1", bg: "#ffffff" },
  { label: "Buz zemin", fg: "#1f274b", bg: "#e1e6fa" },
];

const EXPORT_SIZES = [512, 1024, 2048];
const PREVIEW_SIZE = 320;
const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const HEX = /^#[0-9a-f]{6}$/i;

const EMPTY_WIFI: WifiData = { ssid: "", password: "", security: "WPA", hidden: false };
const EMPTY_CONTACT: ContactData = { firstName: "", lastName: "", phone: "", email: "", org: "", title: "", url: "" };

const DEFAULTS = {
  type: "url" as QrContentType,
  url: "https://ticaretistatistik.com",
  fg: "#1f274b",
  bg: "#ffffff",
  dots: "square" as DotType,
  ec: "Q" as ErrorCorrection,
  logoSize: 0.3,
  exportSize: 1024,
};

const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";
const fieldClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30";
const labelClass = "text-sm font-medium text-foreground";
const secondaryButton = cn(
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50",
  focusRing,
);

interface Logo {
  src: string;
  name: string;
}

interface Style {
  fg: string;
  bg: string;
  dots: DotType;
  ec: ErrorCorrection;
  logo: Logo | null;
  logoSize: number;
}

/**
 * qr-code-styling, metni bayt kipinde her karakterin yalnızca son 8 bitiyle yazar; "ş", "ğ", "İ" gibi
 * harfler bozulur. Metin önce UTF-8 baytlarına çevrilip her baytı bir karakter olacak şekilde verilir;
 * telefon kameraları UTF-8'i tanır.
 */
const utf8Binary = (value: string) => Array.from(new TextEncoder().encode(value), (byte) => String.fromCharCode(byte)).join("");

function buildOptions(data: string, size: number, style: Style): Options {
  return {
    type: "svg",
    width: size,
    height: size,
    data: utf8Binary(data),
    // Okuyucuların kodu bulabilmesi için kenarda boşluk (sessiz bölge) bırakılır
    margin: Math.round(size * 0.05),
    qrOptions: { mode: "Byte", errorCorrectionLevel: style.ec },
    image: style.logo?.src,
    imageOptions: { hideBackgroundDots: true, imageSize: style.logoSize, margin: Math.round(size * 0.012), saveAsBlob: true },
    dotsOptions: { type: style.dots, color: style.fg },
    cornersSquareOptions: { color: style.fg },
    cornersDotOptions: { color: style.fg },
    backgroundOptions: { color: style.bg },
  };
}

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5 md:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function Field({ id, label, hint, children, className }: { id: string; label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const [draft, setDraft] = useState(value);
  useEffect(() => setDraft(value), [value]);
  return (
    <Field id={id} label={label}>
      <div className="flex gap-2">
        <input
          type="color"
          aria-label={`${label} seç`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-[2.625rem] w-12 shrink-0 cursor-pointer rounded-xl border border-border bg-background p-1"
        />
        <input
          id={id}
          value={draft}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            const next = event.target.value.trim();
            setDraft(next);
            if (HEX.test(next)) onChange(next.toLowerCase());
          }}
          onBlur={() => setDraft(value)}
          className={cn(fieldClass, "font-mono uppercase")}
        />
      </div>
    </Field>
  );
}

export function QrGenerator() {
  const [type, setType] = useState<QrContentType>(DEFAULTS.type);
  const [url, setUrl] = useState(DEFAULTS.url);
  const [text, setText] = useState("");
  const [wifi, setWifi] = useState<WifiData>(EMPTY_WIFI);
  const [contact, setContact] = useState<ContactData>(EMPTY_CONTACT);
  const [fg, setFg] = useState(DEFAULTS.fg);
  const [bg, setBg] = useState(DEFAULTS.bg);
  const [dots, setDots] = useState<DotType>(DEFAULTS.dots);
  const [ec, setEc] = useState<ErrorCorrection>(DEFAULTS.ec);
  const [logo, setLogo] = useState<Logo | null>(null);
  const [logoSize, setLogoSize] = useState(DEFAULTS.logoSize);
  const [logoError, setLogoError] = useState("");
  const [exportSize, setExportSize] = useState(DEFAULTS.exportSize);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [libReady, setLibReady] = useState(false);
  const [renderError, setRenderError] = useState("");

  const libRef = useRef<typeof QRCodeStyling | null>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const payload = qrPayload(type, { url, text, wifi, contact });
  const bytes = payload ? utf8Length(payload) : 0;
  const tooLong = bytes > QR_CAPACITY[ec];
  const effectiveLogoSize = Math.min(logoSize, MAX_LOGO[ec]);
  const style = useMemo<Style>(() => ({ fg, bg, dots, ec, logo, logoSize: effectiveLogoSize }), [fg, bg, dots, ec, logo, effectiveLogoSize]);
  const warning = colorWarning(fg, bg);
  const ready = Boolean(payload) && !tooLong && libReady && !renderError;

  useEffect(() => {
    let alive = true;
    import("qr-code-styling")
      .then((module) => {
        if (!alive) return;
        libRef.current = module.default;
        setLibReady(true);
      })
      .catch(() => alive && setRenderError("QR aracı yüklenemedi. Sayfayı yenileyip tekrar dene."));
    return () => {
      alive = false;
    };
  }, []);

  // Önizleme: her değişiklikte yeni bir kod çizilir (güncelleme yerine yeniden çizim, kaldırılan logonun kalmasını önler)
  useEffect(() => {
    const Library = libRef.current;
    const box = previewRef.current;
    if (!Library || !box) return;
    box.replaceChildren();
    if (!payload || tooLong) return;
    try {
      const qr = new Library(buildOptions(payload, PREVIEW_SIZE, style));
      qr.append(box);
      const svg = box.querySelector("svg");
      if (svg && !svg.getAttribute("viewBox")) svg.setAttribute("viewBox", `0 0 ${PREVIEW_SIZE} ${PREVIEW_SIZE}`);
      setRenderError("");
    } catch {
      setRenderError("Bu içerikle QR kod oluşturulamadı.");
    }
  }, [libReady, payload, tooLong, style]);

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 3500);
    return () => clearTimeout(timer);
  }, [status]);

  /** Logo eklenince hata düzeltmeyi en az "Yüksek"e çıkar; aksi hâlde logo kodu okunmaz hâle getirebilir. */
  const applyLogo = (next: Logo) => {
    setLogo(next);
    setLogoError("");
    if (ec === "L" || ec === "M") setEc("H");
  };

  const onLogoFile = async (file: File | undefined) => {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) return setLogoError("Logo PNG, JPG, WebP ya da SVG olmalı.");
    if (file.size > MAX_LOGO_BYTES) return setLogoError("Logo en fazla 5 MB olabilir.");
    try {
      applyLogo({ src: await readAsDataUrl(file), name: file.name });
    } catch {
      setLogoError("Dosya okunamadı.");
    }
  };

  const chooseCommunityLogo = async () => {
    try {
      const response = await fetch("/img/icon.svg");
      if (!response.ok) throw new Error();
      applyLogo({ src: await readAsDataUrl(await response.blob()), name: "Topluluk logosu" });
    } catch {
      setLogoError("Topluluk logosu yüklenemedi.");
    }
  };

  const exportBlob = async (extension: "png" | "svg") => {
    const Library = libRef.current;
    if (!Library || !payload || tooLong) throw new Error("hazır değil");
    const data = await new Library(buildOptions(payload, exportSize, style)).getRawData(extension);
    if (!(data instanceof Blob)) throw new Error("boş");
    return data;
  };

  const download = async (extension: "png" | "svg") => {
    setBusy(true);
    try {
      const blob = await exportBlob(extension);
      const href = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = href;
      link.download = `qr-kod.${extension}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setStatus({ ok: false, text: "İndirilemedi. Tekrar dener misin?" });
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      setStatus({ ok: false, text: "Tarayıcın görsel kopyalamayı desteklemiyor; PNG indir'i kullan." });
      return;
    }
    try {
      // Safari, panoya yazmanın tıklamayla aynı anda başlamasını ister: görsel söz (promise) olarak verilir
      await navigator.clipboard.write([new ClipboardItem({ "image/png": exportBlob("png") })]);
      setStatus({ ok: true, text: "QR kod panoya kopyalandı." });
    } catch {
      setStatus({ ok: false, text: "Kopyalanamadı; PNG indir'i kullan." });
    }
  };

  const reset = () => {
    setType(DEFAULTS.type);
    setUrl(DEFAULTS.url);
    setText("");
    setWifi(EMPTY_WIFI);
    setContact(EMPTY_CONTACT);
    setFg(DEFAULTS.fg);
    setBg(DEFAULTS.bg);
    setDots(DEFAULTS.dots);
    setEc(DEFAULTS.ec);
    setLogo(null);
    setLogoSize(DEFAULTS.logoSize);
    setLogoError("");
    setExportSize(DEFAULTS.exportSize);
    if (fileRef.current) fileRef.current.value = "";
  };

  const setContactField = (key: keyof ContactData) => (event: { target: { value: string } }) => setContact((current) => ({ ...current, [key]: event.target.value }));

  const typeLabel = TYPES.find((item) => item.value === type)?.label ?? "";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="space-y-6">
        <Section title="İçerik">
          <fieldset>
            <legend className="sr-only">İçerik türü</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TYPES.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent",
                    type === value ? "border-brand-accent bg-brand-light/60 text-foreground dark:bg-brand-accent/15" : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  <input type="radio" name="qr-tur" value={value} checked={type === value} onChange={() => setType(value)} className="sr-only" />
                  <Icon aria-hidden="true" className="h-4 w-4" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          {type === "url" && (
            <Field id="qr-url" label="Bağlantı" hint="Başına https:// yazmazsan otomatik eklenir.">
              <input id="qr-url" type="url" inputMode="url" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://ticaretistatistik.com" className={fieldClass} />
            </Field>
          )}

          {type === "text" && (
            <Field id="qr-metin" label="Metin" hint={`${bytes} / ${QR_CAPACITY[ec]} bayt`}>
              <textarea id="qr-metin" rows={4} value={text} onChange={(event) => setText(event.target.value)} placeholder="Kodu okutan kişinin göreceği metin" className={cn(fieldClass, "resize-y")} />
            </Field>
          )}

          {type === "wifi" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="qr-ssid" label="Ağ adı (SSID)">
                <input id="qr-ssid" value={wifi.ssid} onChange={(event) => setWifi({ ...wifi, ssid: event.target.value })} autoComplete="off" className={fieldClass} />
              </Field>
              <Field id="qr-guvenlik" label="Güvenlik">
                <select id="qr-guvenlik" value={wifi.security} onChange={(event) => setWifi({ ...wifi, security: event.target.value as WifiSecurity })} className={fieldClass}>
                  <option value="WPA">WPA / WPA2 / WPA3</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Şifresiz</option>
                </select>
              </Field>
              {wifi.security !== "nopass" && (
                <Field id="qr-sifre" label="Şifre" className="sm:col-span-2">
                  <input id="qr-sifre" value={wifi.password} onChange={(event) => setWifi({ ...wifi, password: event.target.value })} autoComplete="off" spellCheck={false} className={cn(fieldClass, "font-mono")} />
                </Field>
              )}
              <label className="flex items-center gap-2 text-sm text-foreground sm:col-span-2">
                <input type="checkbox" checked={wifi.hidden} onChange={(event) => setWifi({ ...wifi, hidden: event.target.checked })} className="h-4 w-4 rounded border-border accent-[hsl(var(--brand-accent))]" />
                Gizli ağ (ağ adı yayınlanmıyor)
              </label>
            </div>
          )}

          {type === "vcard" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="qr-ad" label="Ad">
                <input id="qr-ad" value={contact.firstName} onChange={setContactField("firstName")} autoComplete="given-name" className={fieldClass} />
              </Field>
              <Field id="qr-soyad" label="Soyad">
                <input id="qr-soyad" value={contact.lastName} onChange={setContactField("lastName")} autoComplete="family-name" className={fieldClass} />
              </Field>
              <Field id="qr-tel" label="Telefon">
                <input id="qr-tel" type="tel" value={contact.phone} onChange={setContactField("phone")} autoComplete="tel" placeholder="+90 5xx xxx xx xx" className={fieldClass} />
              </Field>
              <Field id="qr-eposta" label="E-posta">
                <input id="qr-eposta" type="email" value={contact.email} onChange={setContactField("email")} autoComplete="email" className={fieldClass} />
              </Field>
              <Field id="qr-kurum" label="Kurum">
                <input id="qr-kurum" value={contact.org} onChange={setContactField("org")} autoComplete="organization" className={fieldClass} />
              </Field>
              <Field id="qr-unvan" label="Unvan">
                <input id="qr-unvan" value={contact.title} onChange={setContactField("title")} autoComplete="organization-title" className={fieldClass} />
              </Field>
              <Field id="qr-web" label="Web sitesi" className="sm:col-span-2">
                <input id="qr-web" type="url" inputMode="url" value={contact.url} onChange={setContactField("url")} autoComplete="url" className={fieldClass} />
              </Field>
            </div>
          )}

          {tooLong && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              İçerik bu hata düzeltme seviyesi için çok uzun ({bytes} / {QR_CAPACITY[ec]} bayt). Metni kısalt ya da hata düzeltmeyi düşür.
            </p>
          )}
        </Section>

        <Section title="Logo">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setLogo(null)} aria-pressed={!logo} className={cn(secondaryButton, !logo && "border-brand-accent bg-brand-light/60 dark:bg-brand-accent/15")}>
              <ImageOff aria-hidden="true" className="h-4 w-4" />
              Logo yok
            </button>
            <button
              type="button"
              onClick={chooseCommunityLogo}
              aria-pressed={logo?.name === "Topluluk logosu"}
              className={cn(secondaryButton, logo?.name === "Topluluk logosu" && "border-brand-accent bg-brand-light/60 dark:bg-brand-accent/15")}
            >
              <BrandMark className="h-4 w-4 text-brand-ink" line="hsl(var(--card))" weight={0.07} />
              Topluluk logosu
            </button>
            <label className={cn(secondaryButton, "cursor-pointer has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-accent", logo && logo.name !== "Topluluk logosu" && "border-brand-accent bg-brand-light/60 dark:bg-brand-accent/15")}>
              <Upload aria-hidden="true" className="h-4 w-4" />
              Dosya yükle
              <input
                ref={fileRef}
                type="file"
                accept={LOGO_TYPES.join(",")}
                className="sr-only"
                onChange={(event) => {
                  void onLogoFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </div>
          {logo && logo.name !== "Topluluk logosu" && <p className="truncate text-xs text-muted-foreground">Seçilen dosya: {logo.name}</p>}
          {logoError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {logoError}
            </p>
          )}
          {logo && (
            <Field id="qr-logo-boyut" label={`Logo boyutu: %${Math.round(effectiveLogoSize * 100)}`} hint="Logo büyüdükçe kod zor okunur; hata düzeltme seviyesi izin verilen en büyük boyutu belirler.">
              <input
                id="qr-logo-boyut"
                type="range"
                min={0.1}
                max={MAX_LOGO[ec]}
                step={0.05}
                value={effectiveLogoSize}
                onChange={(event) => setLogoSize(Number(event.target.value))}
                className="w-full accent-[hsl(var(--brand-accent))]"
              />
            </Field>
          )}
        </Section>

        <Section title="Görünüm">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hazır renkler">
            {COLOR_PRESETS.map((preset) => {
              const active = preset.fg === fg && preset.bg === bg;
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFg(preset.fg);
                    setBg(preset.bg);
                  }}
                  className={cn(secondaryButton, "h-9 gap-2 px-3 text-xs", active && "border-brand-accent bg-brand-light/60 dark:bg-brand-accent/15")}
                >
                  <span aria-hidden="true" className="relative h-4 w-4 rounded-full border border-border" style={{ background: preset.bg }}>
                    <span className="absolute inset-1 rounded-full" style={{ background: preset.fg }} />
                  </span>
                  {preset.label}
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <ColorField id="qr-renk" label="Kod rengi" value={fg} onChange={setFg} />
            <ColorField id="qr-zemin" label="Zemin rengi" value={bg} onChange={setBg} />
            <Field id="qr-stil" label="Nokta stili">
              <select id="qr-stil" value={dots} onChange={(event) => setDots(event.target.value as DotType)} className={fieldClass}>
                {DOT_STYLES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="qr-hata" label="Hata düzeltme" hint="Yüksek seviye, kod kısmen kapansa ya da yıpransa bile okunmasını sağlar; logo için önerilir.">
              <select id="qr-hata" value={ec} onChange={(event) => setEc(event.target.value as ErrorCorrection)} className={fieldClass}>
                {EC_LEVELS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Section>
      </div>

      <aside aria-label="Önizleme ve indirme" className="rounded-2xl border border-border bg-card p-5 md:p-6 lg:sticky lg:top-24">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Önizleme</h2>
          <button type="button" onClick={reset} className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground", focusRing)}>
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            Sıfırla
          </button>
        </div>

        <div className="mt-4 flex aspect-square items-center justify-center rounded-xl border border-border bg-muted/50 p-4">
          <div
            ref={previewRef}
            role="img"
            aria-label={ready ? `QR kod önizlemesi (${typeLabel})` : "QR kod henüz oluşturulmadı"}
            className={cn("w-full max-w-[320px] overflow-hidden rounded-lg shadow-sm [&>canvas]:h-auto [&>canvas]:w-full [&>svg]:block [&>svg]:h-auto [&>svg]:w-full", !ready && "hidden")}
          />
          {!ready && (
            <p className="px-6 text-center text-sm text-muted-foreground">
              {renderError || (!libReady ? "Hazırlanıyor…" : tooLong ? "İçerik çok uzun." : type === "wifi" ? "Ağ adını yaz, kod burada oluşsun." : type === "vcard" ? "Ad ya da kurum yaz, kod burada oluşsun." : "İçerik yaz, kod burada oluşsun.")}
            </p>
          )}
        </div>

        {warning && ready && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {warning}
          </p>
        )}

        <div className="mt-5 flex flex-col gap-1.5">
          <label htmlFor="qr-boyut" className={labelClass}>
            Çözünürlük
          </label>
          <select id="qr-boyut" value={exportSize} onChange={(event) => setExportSize(Number(event.target.value))} className={fieldClass}>
            {EXPORT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} × {size} piksel{size === 2048 ? " (baskı için)" : ""}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!ready || busy}
            onClick={() => download("png")}
            className={cn(
              "col-span-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:pointer-events-none disabled:opacity-50 dark:hover:bg-brand-light",
              focusRing,
            )}
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            PNG indir
          </button>
          <button type="button" disabled={!ready || busy} onClick={() => download("svg")} className={secondaryButton}>
            <Download aria-hidden="true" className="h-4 w-4" />
            SVG indir
          </button>
          <button type="button" disabled={!ready || busy} onClick={copy} className={secondaryButton}>
            <Copy aria-hidden="true" className="h-4 w-4" />
            Kopyala
          </button>
        </div>

        <p aria-live="polite" className={cn("mt-3 min-h-5 text-sm", status?.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400")}>
          {status && (
            <span className="inline-flex items-center gap-1.5">
              {status.ok && <Check aria-hidden="true" className="h-4 w-4" />}
              {status.text}
            </span>
          )}
        </p>

        <p className="mt-2 flex items-start gap-2 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          <Lock aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Kod tamamen tarayıcında oluşturulur; yazdığın bilgiler (Wi‑Fi şifresi dahil) ve yüklediğin logo hiçbir yere gönderilmez. SVG, baskıda
          bozulmadan büyütülebilir.
        </p>
      </aside>
    </div>
  );
}
