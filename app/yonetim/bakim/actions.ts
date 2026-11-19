"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { MAINTENANCE_CACHE_SECONDS, MAINTENANCE_MESSAGE_MAX, MAINTENANCE_TITLE_MAX } from "@/lib/maintenance";
import { createClient } from "@/lib/supabase/server";

export interface MaintenanceFormState {
  status: "idle" | "saved" | "error";
  message?: string;
}

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

const SAVED: Record<string, string> = {
  save: "Metin kaydedildi.",
  enable: `Bakım modu açıldı. Ziyaretçiler en geç ${MAINTENANCE_CACHE_SECONDS} saniye içinde bakım sayfasını görür.`,
  disable: `Bakım modu kapatıldı. Site en geç ${MAINTENANCE_CACHE_SECONDS} saniye içinde yeniden açılır.`,
};

export async function saveMaintenance(_prev: MaintenanceFormState, formData: FormData): Promise<MaintenanceFormState> {
  const session = await getSession();
  if (session?.profile?.role !== "admin") return { status: "error", message: "Bakım modunu yalnızca yöneticiler değiştirebilir." };

  const intent = String(formData.get("intent") ?? "save");
  const title = text(formData, "title", MAINTENANCE_TITLE_MAX);
  const message = text(formData, "message", MAINTENANCE_MESSAGE_MAX);
  const validText = title.length >= 2 && message.length >= 2;

  // Metin alanı boş kalsa bile site her zaman yeniden açılabilmeli
  if (!validText && intent !== "disable") return { status: "error", message: "Başlık ve mesajı doldur." };

  const values = {
    ...(validText ? { title, message } : {}),
    ...(intent === "enable" ? { enabled: true } : intent === "disable" ? { enabled: false } : {}),
  };

  const { error } = await (await createClient()).from("site_maintenance").update(values).eq("id", true).select("id").single();
  if (error) return { status: "error", message: "Kaydedilemedi; sayfayı yenileyip tekrar dene." };

  revalidatePath("/yonetim", "layout");
  return { status: "saved", message: SAVED[intent] ?? SAVED.save };
}
