"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { parseRelated, termSlug } from "@/lib/glossary";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { verifyTurnstile } from "@/lib/turnstile";

export interface SuggestionState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Önerilen terim zaten varsa: düzeltme önerisine yönlendirmek için */
  existingSlug?: string;
  /** Başarılı gönderimden sonra formu ve doğrulamayı sıfırlamak için */
  version?: number;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);

/**
 * Girişsiz terim önerisi. Sıra: tuzak alanı → alan doğrulaması → Cloudflare Turnstile →
 * gizli anahtarla kayıt. Tabloya dışarıdan yazma kapalı olduğundan doğrulama atlanamaz.
 */
export async function submitGlossarySuggestion(prev: SuggestionState, formData: FormData): Promise<SuggestionState> {
  const done: SuggestionState = {
    status: "saved",
    message: "Önerin alındı, teşekkürler! Topluluk yönetimi inceledikten sonra sözlükte yayınlanacak.",
    version: (prev.version ?? 0) + 1,
  };

  // Tuzak alan: insanlar görmez, robotlar doldurur. Robota başarılı gibi görünür, hiçbir şey kaydedilmez.
  if (text(formData, "website", 200)) return done;

  const kind = formData.get("kind") === "edit" ? "edit" : "new";
  const targetSlug = text(formData, "target", 120);
  const term = text(formData, "term", 80);
  const definition = text(formData, "definition", 2000);
  const contributorName = text(formData, "contributor_name", 80);
  const contributorEmail = text(formData, "contributor_email", 200);
  const showName = formData.get("show_name") === "on";

  const fieldErrors: Record<string, string> = {};
  if (!term) fieldErrors.term = "Terimi yaz.";
  if (definition.length < 10) fieldErrors.definition = "Tanımı biraz daha açık yaz (en az 10 karakter).";
  if (contributorEmail && !EMAIL.test(contributorEmail)) fieldErrors.contributor_email = "E-posta adresi geçersiz.";
  if (showName && !contributorName) fieldErrors.contributor_name = "Adının görünmesini istiyorsan adını yaz.";
  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki eksikleri tamamla.", fieldErrors, version: prev.version };

  const forwarded = (await headers()).get("x-forwarded-for");
  const verified = await verifyTurnstile(String(formData.get("cf-turnstile-response") ?? ""), forwarded?.split(",")[0]?.trim());
  if (!verified) return { status: "error", message: "Robot doğrulaması tamamlanamadı. Kutucuğu yeniden işaretleyip tekrar dene.", version: (prev.version ?? 0) + 1 };

  // Hedef terim (düzeltme önerisi) ya da aynı adlı mevcut terim
  const { data: published } = await createPublicClient({ fresh: true }).from("glossary_terms").select("id, slug").eq("status", "published");
  const target = kind === "edit" ? published?.find((item) => item.slug === targetSlug) : undefined;
  if (kind === "edit" && !target) return { status: "error", message: "Düzeltmek istediğin terim bulunamadı.", version: (prev.version ?? 0) + 1 };
  if (kind === "new") {
    const existing = published?.find((item) => item.slug === termSlug(term));
    if (existing) {
      return {
        status: "error",
        message: "Bu terim sözlükte zaten var. Tanımını geliştirmek için düzeltme önerebilirsin.",
        existingSlug: existing.slug,
        version: (prev.version ?? 0) + 1,
      };
    }
  }

  const { error } = await createAdminClient()
    .from("glossary_suggestions")
    .insert({
      kind,
      term_id: target?.id ?? null,
      term,
      en: text(formData, "en", 80) || null,
      definition,
      example: text(formData, "example", 2000),
      related: parseRelated(String(formData.get("related") ?? "")),
      note: text(formData, "note", 1000),
      contributor_name: contributorName || null,
      contributor_email: contributorEmail || null,
      show_name: showName,
    });
  if (error) return { status: "error", message: "Önerin kaydedilemedi. Lütfen biraz sonra tekrar dene.", version: (prev.version ?? 0) + 1 };

  revalidatePath("/yonetim/sozluk");
  revalidatePath("/yonetim", "layout");
  return done;
}
