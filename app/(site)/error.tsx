"use client";

import { SiteError } from "@/components/errors/site-error";
import type { BoundaryError } from "@/components/errors/use-retry";

// Site sayfalarındaki hatalar: menü ve alt bilgi yerinde kalır.
export default function Error({ error, reset }: { error: BoundaryError; reset: () => void }) {
  return <SiteError error={error} reset={reset} />;
}
