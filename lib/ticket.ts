// Duyuru bileti: tipler, temalar ve tarih yardımcıları (sunucuda ve tarayıcıda kullanılır)
import type { Database } from "@/lib/supabase/database.types";

export type TicketTheme = Database["public"]["Enums"]["ticket_theme"];
export type TicketRow = Database["public"]["Tables"]["site_tickets"]["Row"];

/** Sitede gösterilen bilet (herkese açık alanlar). */
export interface TicketView {
  id: string;
  kicker: string;
  title: string;
  eventAt: string | null;
  location: string | null;
  ctaLabel: string;
  url: string;
  theme: TicketTheme;
  updatedAt: string;
}

export const TICKET_THEMES: Record<TicketTheme, { label: string; paper: string; ink: string; accent: string }> = {
  krem: { label: "Krem", paper: "#F6EEDA", ink: "#1F274B", accent: "#B4472F" },
  lacivert: { label: "Lacivert", paper: "#1F274B", ink: "#F6EEDA", accent: "#94A6F0" },
  mavi: { label: "Açık mavi", paper: "#DCE3FF", ink: "#1F274B", accent: "#3D4FA3" },
};

export const TICKET_URL_PATTERN = /^(https:\/\/\S+|\/(?!\/)\S*)$/;

const TZ = "Europe/Istanbul";

/** Biletin üzerindeki tarih parçaları: gün, ay (KAS), gün adı ve saat. */
export function ticketDateParts(iso: string) {
  const date = new Date(iso);
  const get = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("tr-TR", { timeZone: TZ, ...options }).format(date);
  return {
    day: get({ day: "numeric" }),
    month: get({ month: "short" }).replace(".", "").toLocaleUpperCase("tr"),
    weekday: get({ weekday: "short" }),
    time: get({ hour: "2-digit", minute: "2-digit" }),
  };
}

/** Bilet numarası: kimlikten türetilen 4 haneli "No. 0427" (yalnızca süs). */
export function ticketSerial(id: string) {
  const n = parseInt(id.replace(/-/g, "").slice(0, 6), 16) % 10000;
  return `No. ${String(Number.isFinite(n) ? n : 0).padStart(4, "0")}`;
}

/** timestamptz → İstanbul saatine göre <input type="datetime-local"> değeri. */
export function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** <input type="datetime-local"> değeri (İstanbul saati, UTC+3) → ISO; boşsa null. */
export function fromLocalInput(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00+03:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export type TicketState = "live" | "scheduled" | "expired" | "off";

export const TICKET_STATE: Record<TicketState, { label: string; tone: "live" | "wait" | "muted" | "done" }> = {
  live: { label: "Sitede görünüyor", tone: "live" },
  scheduled: { label: "Zamanlanmış", tone: "wait" },
  expired: { label: "Süresi doldu", tone: "done" },
  off: { label: "Kapalı", tone: "muted" },
};

export function ticketState(row: Pick<TicketRow, "active" | "show_from" | "show_until">, now = Date.now()): TicketState {
  if (!row.active) return "off";
  if (row.show_from && new Date(row.show_from).getTime() > now) return "scheduled";
  if (row.show_until && new Date(row.show_until).getTime() <= now) return "expired";
  return "live";
}
