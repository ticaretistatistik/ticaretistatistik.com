import type { Metadata } from "next";
import { AlertCircle, CheckCircle2, ChevronDown, Info, Trash2 } from "lucide-react";
import { TicketForm, type UpcomingEvent } from "@/components/admin/ticket-form";
import { ConfirmButton } from "@/components/mentorship/confirm-button";
import { Pill } from "@/components/mentorship/parts";
import { TicketArt } from "@/components/ticket/ticket-art";
import { requireRole } from "@/lib/auth";
import { getEvents } from "@/lib/calendar";
import { TICKET_STATE, ticketState, type TicketRow } from "@/lib/ticket";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import { deleteTicketAction, toggleTicketAction } from "./actions";

export const metadata: Metadata = { title: "Duyuru bileti" };

const OK: Record<string, string> = {
  acildi: "Bilet etkinleştirildi.",
  kapatildi: "Bilet kapatıldı; sitede görünmüyor.",
  silindi: "Bilet silindi.",
};

const dateTime = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
const button =
  "inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

function windowText(ticket: TicketRow) {
  if (!ticket.show_from && !ticket.show_until) return "Süresiz";
  return [ticket.show_from ? dateTime.format(new Date(ticket.show_from)) : "Hemen", ticket.show_until ? dateTime.format(new Date(ticket.show_until)) : "kapatılana kadar"].join(" → ");
}

export default async function TicketAdminPage(props: { searchParams: Promise<{ tamam?: string; hata?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;

  const [{ data }, calendar] = await Promise.all([
    (await createClient()).from("site_tickets").select("*").order("updated_at", { ascending: false }),
    getEvents().catch(() => []),
  ]);
  const tickets = data ?? [];
  const events: UpcomingEvent[] = calendar
    .filter((event) => event.status === "upcoming")
    .slice(0, 20)
    .map((event) => ({ id: event.id, title: event.title, startsAt: event.rawDate.toISOString(), location: event.location ?? "" }));
  const live = tickets.filter((ticket) => ticketState(ticket) === "live");
  const notice = searchParams.tamam ? { ok: true, text: OK[searchParams.tamam] } : searchParams.hata ? { ok: false, text: "İşlem yapılamadı; sayfayı yenileyip tekrar dene." } : null;

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Duyuru bileti</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Sitenin sağ altında beliren davet bileti. Bir etkinliğe, kayıt formuna ya da duyuruya yönlendirmek için kullan; ne zaman görüneceğini tarih
        aralığıyla ayarlayabilirsin.
      </p>

      {notice?.text && (
        <p
          role={notice.ok ? "status" : "alert"}
          className={cn(
            "mt-6 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            notice.ok ? "border-emerald-600/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200" : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
          )}
        >
          {notice.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {notice.text}
        </p>
      )}
      {live.length > 1 && (
        <p className="mt-6 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          Şu an {live.length} bilet aynı anda görünür durumda; sitede yalnızca biri gösterilir (en son başlayan, eşitse en son güncellenen).
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-card p-5 md:p-6">
        <h2 className="mb-4 font-semibold text-foreground">Yeni bilet</h2>
        <TicketForm events={events} />
      </section>

      {tickets.length > 0 && (
        <section aria-labelledby="biletler" className="mt-8">
          <h2 id="biletler" className="font-semibold text-foreground">
            Biletler
          </h2>
          <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {tickets.map((ticket) => {
              const state = ticketState(ticket);
              return (
                <li key={ticket.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-4 p-4 hover:bg-muted/40 md:px-6 [&::-webkit-details-marker]:hidden">
                      <div className="hidden h-[82px] w-[192px] shrink-0 overflow-visible sm:block" aria-hidden="true">
                        <div className="origin-top-left scale-[0.6]">
                          <TicketArt
                            ticket={{
                              id: ticket.id,
                              kicker: ticket.kicker,
                              title: ticket.title,
                              eventAt: ticket.event_at,
                              location: ticket.location,
                              ctaLabel: ticket.cta_label,
                              url: ticket.url,
                              theme: ticket.theme,
                            }}
                          />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-foreground">{ticket.title}</p>
                        <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">{ticket.url}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Görünme: {windowText(ticket)}</p>
                      </div>
                      <Pill tone={TICKET_STATE[state].tone}>{TICKET_STATE[state].label}</Pill>
                      <span className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium text-foreground">
                        Düzenle
                        <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                      </span>
                    </summary>
                    <div className="border-t border-border bg-background/50 p-4 md:px-6 md:py-5">
                      <TicketForm ticket={ticket} events={events} />
                      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                        <ConfirmButton
                          action={toggleTicketAction}
                          fields={{ id: ticket.id, active: ticket.active ? "0" : "1" }}
                          className={cn(button, "border border-border text-foreground hover:bg-muted")}
                        >
                          {ticket.active ? "Kapat" : "Etkinleştir"}
                        </ConfirmButton>
                        <ConfirmButton
                          action={deleteTicketAction}
                          fields={{ id: ticket.id }}
                          confirm={`"${ticket.title}" bileti silinsin mi?`}
                          className={cn(button, "text-rose-600 hover:bg-rose-500/10 dark:text-rose-400")}
                        >
                          <Trash2 className="h-4 w-4" />
                          Sil
                        </ConfirmButton>
                      </div>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
