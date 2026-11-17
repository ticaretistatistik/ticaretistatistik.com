import { TICKET_THEMES, ticketDateParts, ticketSerial, type TicketView } from "@/lib/ticket";
import { cn } from "@/lib/utils";

// 320×136'lık bilet: yanlarda yarım daire çentikler, koparma çizgisinde (x=232) üst/alt çentikler
const SHAPE =
  "M10,0 H223 A9,9 0 0 0 241,0 H310 A10,10 0 0 1 320,10 V60 A8,8 0 0 0 320,76 V126 A10,10 0 0 1 310,136 H241 A9,9 0 0 0 223,136 H10 A10,10 0 0 1 0,126 V76 A8,8 0 0 0 0,60 V10 A10,10 0 0 1 10,0 Z";

/**
 * Retro 2D bilet görseli (yalnızca görünüm; bağlantı ve kapatma düğmesi dışarıda).
 * Sitedeki bilet ve paneldeki önizleme aynı bileşeni kullanır.
 */
export function TicketArt({ ticket, className }: { ticket: Omit<TicketView, "updatedAt">; className?: string }) {
  const theme = TICKET_THEMES[ticket.theme] ?? TICKET_THEMES.krem;
  const date = ticket.eventAt ? ticketDateParts(ticket.eventAt) : null;

  return (
    <div className={cn("relative h-[136px] w-[320px] shrink-0 text-left", className)} style={{ color: theme.ink }}>
      <svg viewBox="0 0 320 136" overflow="visible" aria-hidden="true" className="absolute inset-0 h-full w-full" style={{ filter: `drop-shadow(4px 4px 0 ${theme.ink})` }}>
        <path d={SHAPE} fill={theme.paper} stroke={theme.ink} strokeWidth={2} strokeLinejoin="round" />
        <rect x="11" y="11" width="210" height="114" rx="6" fill="none" stroke={theme.ink} strokeOpacity={0.22} />
        <line x1="232" y1="16" x2="232" y2="120" stroke={theme.ink} strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="3 4" strokeLinecap="round" />
      </svg>

      {/* Ana gövde */}
      <div className="absolute bottom-[18px] left-[24px] top-[19px] flex w-[190px] flex-col">
        <p className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: theme.accent }}>
          {ticket.kicker || "Davetlisin"}
        </p>
        <p className="mt-1 line-clamp-2 font-serif text-[19px] leading-[1.12]">{ticket.title || "Etkinlik başlığı"}</p>
        <p className="mt-auto truncate font-mono text-[10.5px] opacity-80">
          {[date && `${date.weekday} · ${date.time}`, ticket.location].filter(Boolean).join(" · ") || " "}
        </p>
        <p className="mt-1 inline-flex items-center gap-1 text-[12px] font-semibold underline decoration-2 underline-offset-[3px]" style={{ textDecorationColor: theme.accent }}>
          {ticket.ctaLabel || "Yerini ayırt"}
          <span aria-hidden="true">→</span>
        </p>
      </div>

      {/* Koçan */}
      <div aria-hidden="true" className="absolute inset-y-0 right-0 flex w-[88px] flex-col items-center justify-between py-[16px]">
        <span className="font-mono text-[8.5px] tracking-[0.12em] opacity-70">{ticketSerial(ticket.id || "0")}</span>
        {date ? (
          <span className="flex flex-col items-center leading-none">
            <span className="font-serif text-[34px]">{date.day}</span>
            <span className="mt-1 font-mono text-[11px] font-semibold tracking-[0.2em]" style={{ color: theme.accent }}>
              {date.month}
            </span>
          </span>
        ) : (
          <span className="font-serif text-[30px] leading-none" style={{ color: theme.accent }}>
            ★
          </span>
        )}
        <span className="font-mono text-[8.5px] font-semibold uppercase tracking-[0.3em] opacity-70">Giriş</span>
      </div>
    </div>
  );
}
