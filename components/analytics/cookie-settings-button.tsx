"use client";

import { openConsentSettings } from "@/lib/analytics";

/** Altbilgide: çerez uyarısını yeniden açar (onayı geri alma ya da sonradan verme). */
export function CookieSettingsButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      Çerez tercihleri
    </button>
  );
}
