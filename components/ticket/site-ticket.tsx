"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { TICKET_THEMES, ticketDateParts, type TicketView } from "@/lib/ticket";
import { cn } from "@/lib/utils";
import { TicketArt } from "./ticket-art";

const STORAGE_KEY = "duyuru-bileti:kapatildi";
// Formların olduğu sayfalarda bilet dikkat dağıtmasın
const HIDDEN_ON = ["/giris", "/mentorluk/basvuru", "/mentorluk/mentor-ol", "/mezun-agi/katil", "/sozluk/oner", "/uye", "/katilim", "/yoklama"];

const versionOf = (ticket: TicketView) => `${ticket.id}:${ticket.updatedAt}`;

function readDismissed() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/** Sağ altta beliren duyuru bileti; ziyaretçi kapatınca bilet güncellenene kadar gösterilmez. */
export function SiteTicket() {
  const pathname = usePathname();
  const [ticket, setTicket] = useState<TicketView | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    fetch("/api/bilet")
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { ticket: TicketView | null } | null) => {
        if (cancelled || !data?.ticket || readDismissed() === versionOf(data.ticket)) return;
        setTicket(data.ticket);
        timer = setTimeout(() => !cancelled && setShown(true), 900);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  if (!ticket) return null;
  const target = ticket.url.split(/[?#]/)[0];
  if (HIDDEN_ON.some((path) => pathname.startsWith(path)) || (target.startsWith("/") && decodeURIComponent(pathname) === decodeURIComponent(target))) return null;

  function dismiss() {
    setShown(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, versionOf(ticket!));
    } catch {
      // Depolama kapalıysa yalnızca bu ziyaret için gizlenir
    }
    setTimeout(() => setTicket(null), 400);
  }

  const theme = TICKET_THEMES[ticket.theme] ?? TICKET_THEMES.krem;
  const external = ticket.url.startsWith("https://");
  const date = ticket.eventAt ? ticketDateParts(ticket.eventAt) : null;
  const label = [ticket.kicker, ticket.title, date && `${date.day} ${date.month} ${date.time}`, ticket.location].filter(Boolean).join(", ");
  const linkClass =
    "block rounded-[12px] transition-transform duration-300 ease-out hover:-translate-y-1 hover:rotate-[3deg] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:transform-none";

  return (
    <aside
      aria-label="Duyuru"
      className={cn(
        "fixed bottom-4 right-4 z-40 origin-bottom-right transition-[transform,opacity] duration-500 ease-out print:hidden max-[380px]:scale-[0.9] motion-reduce:transition-none sm:bottom-6 sm:right-6",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[160%] opacity-0",
      )}
    >
      <div className="relative -rotate-3">
        {external ? (
          <a href={ticket.url} target="_blank" rel="noopener noreferrer" aria-label={`${label} — ${ticket.ctaLabel} (yeni sekmede açılır)`} className={linkClass}>
            <TicketArt ticket={ticket} />
          </a>
        ) : (
          <Link href={ticket.url} aria-label={`${label} — ${ticket.ctaLabel}`} className={linkClass}>
            <TicketArt ticket={ticket} />
          </Link>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Duyuruyu kapat"
          className="absolute -right-2.5 -top-2.5 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent motion-reduce:transition-none"
          style={{ background: theme.paper, color: theme.ink, borderColor: theme.ink }}
        >
          <X className="h-3.5 w-3.5" strokeWidth={3} />
        </button>
      </div>
    </aside>
  );
}
