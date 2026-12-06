"use client";

import { useEffect, useRef } from "react";

const NAVY = "#1F274B";

/**
 * Giriş kartının QR kodu. Sitenin açıldığı adresi kullanır (yerelde ve önizlemelerde de doğru
 * çalışsın); koyu kare modüller telefon kameralarında en güvenilir okunan biçimdir.
 */
export function PassQr({ path, label }: { path: string; label: string }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    import("qr-code-styling").then(({ default: QRCodeStyling }) => {
      if (cancelled || !container.current) return;
      container.current.innerHTML = "";
      new QRCodeStyling({
        type: "svg",
        width: 320,
        height: 320,
        data: new URL(path, window.location.origin).toString(),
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
  }, [path]);

  return (
    <div role="img" aria-label={label} className="mx-auto aspect-square w-full max-w-[280px] rounded-2xl bg-white p-4">
      <div ref={container} className="h-full w-full [&>svg]:h-full [&>svg]:w-full" />
    </div>
  );
}
