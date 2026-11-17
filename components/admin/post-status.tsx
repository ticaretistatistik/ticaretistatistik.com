import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";

type PostStatus = Database["public"]["Enums"]["post_status"];

export const POST_STATUS_META: Record<PostStatus, { label: string; className: string }> = {
  draft: { label: "Taslak", className: "border-border bg-muted text-muted-foreground" },
  review: { label: "İncelemede", className: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  published: { label: "Yayında", className: "border-emerald-600/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
  archived: { label: "Arşiv", className: "border-border bg-card text-muted-foreground" },
};

export function PostStatusPill({ status, className }: { status: PostStatus; className?: string }) {
  const meta = POST_STATUS_META[status];
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", meta.className, className)}>
      {meta.label}
    </span>
  );
}
