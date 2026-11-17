"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenText, Contact, FileText, FolderKanban, GraduationCap, Handshake, Users } from "lucide-react";
import type { AppRole } from "@/lib/auth";
import { cn } from "@/lib/utils";

export function PanelNav({ role, badges = {} }: { role: AppRole; badges?: Record<string, number> }) {
  const pathname = usePathname();
  const links = [
    { href: "/yonetim/yazilar", label: "Yazılar", icon: FileText },
    { href: "/yonetim/projeler", label: "Projeler", icon: FolderKanban },
    ...(role === "admin" || role === "editor"
      ? [
          { href: "/yonetim/mentorluk", label: "Mentörlük", icon: Handshake },
          { href: "/yonetim/mezun-agi", label: "Mezun ağı", icon: GraduationCap },
          { href: "/yonetim/sozluk", label: "Sözlük", icon: BookOpenText },
          { href: "/yonetim/kisiler", label: "Kişiler", icon: Contact },
        ]
      : []),
    ...(role === "admin" ? [{ href: "/yonetim/kullanicilar", label: "Kullanıcılar", icon: Users }] : []),
  ];
  return (
    <nav aria-label="Panel" className="flex min-w-0 items-center gap-1 overflow-x-auto">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            title={label}
            className={cn(
              "inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent",
              active ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="hidden md:inline">{label}</span>
            {badges[href] ? (
              <span className="rounded-full bg-brand-accent px-1.5 py-px font-mono text-[10px] leading-4 text-brand-accent-foreground">
                {badges[href]}
                <span className="sr-only"> bekleyen</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
