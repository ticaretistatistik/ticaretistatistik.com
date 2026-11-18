"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AlertCircle, Download, Loader2, Maximize2, X } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-mark";
import { cardPhotoUrl, dutyLines, memberNoLabel, termLabel, validUntilLabel, type MemberCardData } from "@/lib/membership";
import { cn, initials } from "@/lib/utils";

const NAVY = "#1F274B";
const CREAM = "#F6EEDA";
const TINT = "#94A6F0";

// Koparma çizgisinin üstünde ve altında yarım daire çentikler (cqw: kart genişliğinin %1'i)
const notchTop = "radial-gradient(circle 2.2cqw at 68cqw 0, transparent 98%, #000 100%)";
const notchBottom = "radial-gradient(circle 2.2cqw at 68cqw 100%, transparent 98%, #000 100%)";
const cardShape: CSSProperties = {
  background: NAVY,
  color: CREAM,
  WebkitMaskImage: `${notchTop}, ${notchBottom}`,
  maskImage: `${notchTop}, ${notchBottom}`,
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
};

const label = "font-mono text-[2.3cqw] font-semibold uppercase tracking-[0.15em]";

/** Doğrulama sayfasına giden QR kod; koyu kare modüller telefon kameralarında en güvenilir okunan biçimdir. */
function MemberQr({ url }: { url: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    import("qr-code-styling").then(({ default: QRCodeStyling }) => {
      if (cancelled || !container.current) return;
      container.current.innerHTML = "";
      new QRCodeStyling({
        type: "svg",
        width: 300,
        height: 300,
        data: url,
        margin: 0,
        qrOptions: { mode: "Byte", errorCorrectionLevel: "M" },
        dotsOptions: { type: "square", color: NAVY },
        cornersSquareOptions: { color: NAVY },
        cornersDotOptions: { color: NAVY },
        backgroundOptions: { color: "#FFFFFF" },
      }).append(container.current);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return <div ref={container} aria-hidden="true" className="h-full w-full [&>svg]:h-full [&>svg]:w-full" />;
}

/** Dijital üyelik kartı: kart görünümü, büyütülebilir QR ve PNG indirme. */
export function MemberCard({ card }: { card: MemberCardData }) {
  const [verifyUrl, setVerifyUrl] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState(false);

  // QR, sitenin açıldığı adrese gider (yerelde ve önizlemelerde de doğru çalışsın)
  useEffect(() => setVerifyUrl(`${window.location.origin}/uye/${card.cardCode}`), [card.cardCode]);

  async function download() {
    setDownloading(true);
    setError(false);
    try {
      const { downloadMemberCard } = await import("@/lib/member-card-image");
      await downloadMemberCard(card, verifyUrl);
    } catch {
      setError(true);
    } finally {
      setDownloading(false);
    }
  }

  const memberNo = memberNoLabel(card.memberNo);
  const duty = dutyLines(card.positionTitle, card.unit);
  const actionClass =
    "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-2 focus-visible:ring-offset-card";

  return (
    <Dialog.Root>
      <div className="mx-auto w-full max-w-[460px]">
        <div className="[container-type:inline-size]">
          <div style={{ filter: `drop-shadow(1.2cqw 1.2cqw 0 ${TINT})` }}>
            <article aria-label={`${card.fullName} üyelik kartı, üye numarası ${memberNo}`} className="relative aspect-[1.585/1] overflow-hidden rounded-[4.5cqw] text-left" style={cardShape}>
              {/* Arka planda soluk marka diski */}
              <svg viewBox="-1.08 -1.08 2.16 2.16" aria-hidden="true" className="pointer-events-none absolute -bottom-[14cqw] -left-[10cqw] w-[56cqw] opacity-[0.07]">
                <path d="M0 0 L0 1 A1 1 0 1 1 1 0 Z" fill={CREAM} />
              </svg>

              {/* Üst bilgi */}
              <div className="absolute left-[5cqw] top-[4.4cqw] flex items-center gap-[2cqw]">
                <BrandMark className="!w-[7cqw] shrink-0" disc={CREAM} line={NAVY} weight={0.07} />
                <div className="leading-tight">
                  <p className="text-[3.1cqw] font-semibold">İstatistik Topluluğu</p>
                  <p className="text-[2.5cqw] opacity-70">İstanbul Ticaret Üniversitesi</p>
                </div>
              </div>

              {/* Fotoğraf */}
              <div className="absolute left-[5cqw] top-[18cqw] h-[19cqw] w-[19cqw] overflow-hidden rounded-[2.5cqw] bg-[#364BA1]">
                {card.photoUrl ? (
                  <img src={cardPhotoUrl(card.photoUrl)} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-[7cqw] font-semibold">
                    {initials(card.fullName)}
                  </span>
                )}
              </div>

              {/* Ad ve bölüm */}
              <div className="absolute left-[27cqw] top-[18cqw] w-[38cqw]">
                <p className="line-clamp-2 font-serif text-[5.4cqw] leading-[1.12]">{card.fullName}</p>
                <p className="mt-[1cqw] truncate text-[2.8cqw] opacity-80">{card.department}</p>
              </div>

              {/* Görev ve birim */}
              <div className="absolute left-[5cqw] top-[39.2cqw] w-[59cqw]">
                <p className="truncate text-[3.4cqw] font-semibold leading-[1.2]" style={{ color: TINT }}>
                  {duty.title}
                </p>
                {duty.subtitle && <p className="truncate text-[2.7cqw] leading-[1.3] opacity-[0.85]">{duty.subtitle}</p>}
              </div>

              {/* Alt bilgiler */}
              <dl className="absolute left-[5cqw] top-[50.2cqw] flex">
                <div className="w-[22cqw]">
                  <dt className={label} style={{ color: TINT }}>
                    Dönem
                  </dt>
                  <dd className="mt-[0.6cqw] text-[3.3cqw] font-semibold">{termLabel(card.validUntil)}</dd>
                </div>
                <div>
                  <dt className={label} style={{ color: TINT }}>
                    Sınıf
                  </dt>
                  <dd className="mt-[0.6cqw] text-[3.3cqw] font-semibold">{card.classYear}</dd>
                </div>
              </dl>

              {/* Koçan */}
              <div className="absolute inset-y-0 right-0 w-[32cqw] border-l-[0.35cqw] border-dashed text-center" style={{ background: CREAM, color: NAVY, borderColor: "rgba(31,39,75,0.5)" }}>
                <p className={cn(label, "mt-[5cqw]")}>Üye no</p>
                <p className="font-serif text-[6.4cqw] leading-[1.15]">{memberNo}</p>
                <Dialog.Trigger
                  aria-label="QR kodu büyüt"
                  className="absolute left-[4cqw] top-[17.5cqw] h-[24cqw] w-[24cqw] rounded-[1.8cqw] bg-white p-[1.8cqw] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mid"
                >
                  <MemberQr url={verifyUrl} />
                </Dialog.Trigger>
                <p className={cn(label, "absolute inset-x-0 top-[45.8cqw]")}>Geçerlilik</p>
                <p className="absolute inset-x-0 top-[49.4cqw] text-[3.3cqw] font-semibold">{validUntilLabel(card.validUntil)}</p>
              </div>

              {card.expired && (
                <p className="absolute left-[12cqw] top-[24cqw] -rotate-12 rounded-[1cqw] border-[0.6cqw] border-rose-400 bg-[#1F274B]/85 px-[3cqw] py-[1cqw] font-mono text-[5cqw] font-bold uppercase tracking-[0.1em] text-rose-300">
                  Süresi doldu
                </p>
              )}
            </article>
          </div>
        </div>

        {!card.expired && (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Dialog.Trigger className={cn(actionClass, "bg-brand-accent text-brand-accent-foreground hover:bg-brand-mid dark:hover:bg-brand-light")}>
              <Maximize2 className="h-4 w-4" />
              QR kodu büyüt
            </Dialog.Trigger>
            <button type="button" onClick={download} disabled={downloading || !verifyUrl} className={cn(actionClass, "border border-border bg-background text-foreground hover:bg-muted")}>
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              Kartı indir
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 flex items-center justify-center gap-1.5 text-sm text-rose-600 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Kart indirilemedi; tekrar dene.
          </p>
        )}
      </div>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm data-[state=open]:animate-fade-in motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-white p-6 text-center shadow-2xl focus:outline-none"
          style={{ color: NAVY }}
        >
          <Dialog.Close aria-label="Kapat" className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-mid">
            <X className="h-4 w-4" />
          </Dialog.Close>
          <Dialog.Title className="pr-8 text-left font-serif text-xl font-normal" style={{ color: NAVY }}>
            {card.fullName}
          </Dialog.Title>
          <p className="text-left font-mono text-xs tracking-[0.12em]">ÜYE NO {memberNo}</p>
          <div className="mx-auto mt-5 aspect-square w-full max-w-[300px]">
            <MemberQr url={verifyUrl} />
          </div>
          <p className="mt-5 text-sm">Etkinlik girişinde bu kodu okutabilirsin.</p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
