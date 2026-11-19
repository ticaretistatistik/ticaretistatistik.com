"use client";

import { SiteError } from "@/components/errors/site-error";
import type { BoundaryError } from "@/components/errors/use-retry";

// Site ya da panel iskeletinin (layout) kendisi hata verdiğinde: menüsüz, tek başına gösterilir.
export default function Error({ error, reset }: { error: BoundaryError; reset: () => void }) {
  return <SiteError error={error} reset={reset} standalone />;
}
