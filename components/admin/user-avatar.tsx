import { cn, initials } from "@/lib/utils";

/** Google profil fotoğrafı; yoksa baş harfler. */
export function UserAvatar({ name, src, size = "md", className }: { name: string; src?: string | null; size?: "md" | "lg"; className?: string }) {
  const box = size === "lg" ? "h-10 w-10 text-sm" : "h-8 w-8 text-xs";
  if (src) {
    // Google fotoğrafları yönlendiren site bilgisi gönderilince bazen yüklenmiyor
    return <img src={src} alt="" referrerPolicy="no-referrer" className={cn("shrink-0 rounded-full border border-border object-cover", box, className)} />;
  }
  return (
    <span aria-hidden="true" className={cn("flex shrink-0 items-center justify-center rounded-full bg-brand-navy font-semibold text-white", box, className)}>
      {initials(name.split("@")[0].replace(/[._-]+/g, " ")) || "?"}
    </span>
  );
}
