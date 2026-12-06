"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Link2Off, QrCode, RefreshCw, ScanLine } from "lucide-react";
import { updateDoorLink } from "@/app/yonetim/etkinlikler/kayit-actions";
import { CopyButton } from "@/components/brand/copy-button";
import { PassQr } from "@/components/events/pass-qr";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { doorHref } from "@/lib/event-registration";

const button =
  "inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted";

/** Kapıdaki gönüllülerin hesapsız açtığı yoklama linki: kopyala, QR göster, yenile, kapat. */
export function DoorLink({ eventUid, token }: { eventUid: string; token: string | null }) {
  const [origin, setOrigin] = useState("");
  const [showQr, setShowQr] = useState(false);
  useEffect(() => setOrigin(window.location.origin), []);

  if (!token) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-sm text-muted-foreground">Link kapalı. Oluşturduğunda linki açan kişi giriş yapmadan yalnızca bu etkinlik için QR okutabilir ve yalnızca adları görür.</p>
        <ConfirmButton action={updateDoorLink} fields={{ event_uid: eventUid, intent: "create" }} className={button}>
          <ScanLine className="h-4 w-4" />
          Yoklama linki oluştur
        </ConfirmButton>
      </div>
    );
  }

  const url = origin ? `${origin}${doorHref(token)}` : doorHref(token);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5">
        <code className="min-w-0 flex-1 truncate text-xs text-foreground">{url}</code>
        <CopyButton value={url} label="Kopyala" />
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={doorHref(token)} target="_blank" rel="noopener noreferrer" className={button}>
          <ExternalLink className="h-4 w-4" />
          Yoklama ekranını aç
        </a>
        <button type="button" onClick={() => setShowQr((value) => !value)} className={button} aria-expanded={showQr}>
          <QrCode className="h-4 w-4" />
          {showQr ? "QR'ı gizle" : "Telefona aktar (QR)"}
        </button>
        <ConfirmButton
          action={updateDoorLink}
          fields={{ event_uid: eventUid, intent: "rotate" }}
          confirm="Yeni link oluşturulunca eski link hemen çalışmaz. Devam edilsin mi?"
          className={button}
        >
          <RefreshCw className="h-4 w-4" />
          Yenile
        </ConfirmButton>
        <ConfirmButton action={updateDoorLink} fields={{ event_uid: eventUid, intent: "close" }} confirm="Yoklama linki kapatılsın mı?" className={button}>
          <Link2Off className="h-4 w-4" />
          Kapat
        </ConfirmButton>
      </div>
      {showQr && (
        <div className="max-w-[220px]">
          <PassQr path={doorHref(token)} label="Yoklama linkinin QR kodu" />
          <p className="mt-2 text-xs text-muted-foreground">Gönüllü telefonun kamerasıyla okutup linki açsın.</p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Linki yalnızca kapıdaki ekiple paylaş. Etkinlikten sonra kapatman önerilir.</p>
    </div>
  );
}
