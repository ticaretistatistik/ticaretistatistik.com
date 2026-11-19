"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { TICKET_URL_PATTERN, fromLocalInput, type TicketTheme } from "@/lib/ticket";
import { createClient } from "@/lib/supabase/server";

const BASE = "/yonetim/bilet";
const THEMES: TicketTheme[] = ["krem", "lacivert", "mavi"];

export interface TicketFormState {
  status: "idle" | "saved" | "error";
  message?: string;
  version?: number;
}

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);

function revalidateTicket() {
  revalidatePath("/api/bilet");
  revalidatePath(BASE);
}

async function isStaff() {
  const role = (await getSession())?.profile?.role;
  return role === "admin" || role === "editor";
}

/** Bağlantıyı düzenler: site içi yol olduğu gibi, alan adı yazıldıysa https:// eklenir. */
function normalizeUrl(raw: string) {
  const value = raw.trim();
  if (value.startsWith("/")) return value;
  if (/^http:\/\//i.test(value)) return value.replace(/^http:/i, "https:");
  if (!/^https:\/\//i.test(value) && value) return `https://${value}`;
  return value;
}

export async function saveTicket(prev: TicketFormState, formData: FormData): Promise<TicketFormState> {
  if (!(await isStaff())) return { status: "error", message: "Duyuru biletini yalnızca yöneticiler ve editörler düzenleyebilir." };

  const id = text(formData, "id", 64);
  const url = normalizeUrl(text(formData, "url", 500));
  const showFrom = fromLocalInput(text(formData, "show_from", 20));
  const showUntil = fromLocalInput(text(formData, "show_until", 20));
  const rawTheme = text(formData, "theme", 20) as TicketTheme;
  const values = {
    kicker: text(formData, "kicker", 24) || "Davetlisin",
    title: text(formData, "title", 80),
    event_at: fromLocalInput(text(formData, "event_at", 20)),
    location: text(formData, "location", 60) || null,
    cta_label: text(formData, "cta_label", 24) || "Yerini ayırt",
    url,
    theme: THEMES.includes(rawTheme) ? rawTheme : "krem",
    show_from: showFrom,
    show_until: showUntil,
    active: formData.get("active") === "on",
  };

  if (values.title.length < 2) return { status: "error", message: "Bilet başlığını yaz.", version: prev.version };
  if (!TICKET_URL_PATTERN.test(url)) return { status: "error", message: "Bağlantı https:// ile başlayan bir adres ya da / ile başlayan site içi bir yol olmalı.", version: prev.version };
  if (showFrom && showUntil && new Date(showUntil) <= new Date(showFrom)) return { status: "error", message: "Bitiş, başlangıçtan sonra olmalı.", version: prev.version };

  const supabase = await createClient();
  const { error } = id ? await supabase.from("site_tickets").update(values).eq("id", id) : await supabase.from("site_tickets").insert(values);
  if (error) return { status: "error", message: error.code === "42501" ? "Bu işlem için yetkin yok." : "Bilet kaydedilemedi.", version: prev.version };

  revalidateTicket();
  return { status: "saved", message: id ? "Bilet güncellendi." : "Bilet oluşturuldu.", version: (prev.version ?? 0) + 1 };
}

export async function toggleTicketAction(formData: FormData) {
  const { error } = await (await createClient())
    .from("site_tickets")
    .update({ active: formData.get("active") === "1" })
    .eq("id", text(formData, "id", 64));
  revalidateTicket();
  redirect(error ? `${BASE}?hata=1` : `${BASE}?tamam=${formData.get("active") === "1" ? "acildi" : "kapatildi"}`);
}

export async function deleteTicketAction(formData: FormData) {
  const { error } = await (await createClient()).from("site_tickets").delete().eq("id", text(formData, "id", 64));
  revalidateTicket();
  redirect(error ? `${BASE}?hata=1` : `${BASE}?tamam=silindi`);
}
