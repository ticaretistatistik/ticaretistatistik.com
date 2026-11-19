"use client";

import { PanelError } from "@/components/admin/panel-error";
import type { BoundaryError } from "@/components/errors/use-retry";

export default function Error({ error, reset }: { error: BoundaryError; reset: () => void }) {
  return <PanelError error={error} reset={reset} />;
}
