"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export function PanelNav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const links = [
    { href: "/yonetim/yazilar", label: "Yazılar", icon: FileText },
    ...(isAdmin ? [{ href: "/yonetim/kullanicilar", label: "Kullanıcılar", icon: Users }] : []),
  ];
  return (
    <nav aria-label="Panel" className="flex items-center gap-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent",
              active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
