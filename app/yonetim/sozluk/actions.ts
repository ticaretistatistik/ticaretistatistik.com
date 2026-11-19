"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { parseRelated, termSlug } from "@/lib/glossary";
import { SLUG_PATTERN } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

const BASE = "/yonetim/sozluk";

export interface TermFormState {
  status: "idle" | "saved" | "error";
  message?: string;
  version?: number;
}

function revalidateGlossary(...slugs: (string | null | undefined)[]) {
  revalidatePath("/sozluk");
  revalidatePath("/api/arama");
  revalidatePath(BASE);
  revalidatePath("/yonetim", "layout");
  Array.from(new Set(slugs.filter(Boolean))).forEach((slug) => revalidatePath(`/sozluk/${slug}`));
}

const text = (formData: FormData, key: string, max: number) => String(formData.get(key) ?? "").trim().slice(0, max);

async function isStaff() {
  const role = (await getSession())?.profile?.role;
  return role === "admin" || role === "editor";
}

/**
 * Terim kaydı: öneriyi onaylama (accept), yeni terim (create) ya da düzenleme (edit).
 * Onaylamada terim ve öneri tek işlemde güncellenir (accept_glossary_suggestion).
 */
export async function saveTerm(prev: TermFormState, formData: FormData): Promise<TermFormState> {
  if (!(await isStaff())) return { status: "error", message: "Sözlüğü yalnızca yöneticiler ve editörler düzenleyebilir." };

  const mode = String(formData.get("mode") ?? "create") as "accept" | "create" | "edit";
  const term = text(formData, "term", 80);
  const slug = termSlug(text(formData, "slug", 120) || term);
  const values = {
    term,
    en: text(formData, "en", 80) || null,
    definition: text(formData, "definition", 2000),
    example: text(formData, "example", 2000),
    related: parseRelated(String(formData.get("related") ?? "")),
  };
  if (!term) return { status: "error", message: "Terimi yaz." };
  if (values.definition.length < 10) return { status: "error", message: "Tanım en az 10 karakter olmalı." };
  if (!SLUG_PATTERN.test(slug)) return { status: "error", message: "Adres geçersiz." };

  const supabase = await createClient();
  const conflict = (code?: string) => (code === "23505" ? "Bu adreste başka bir terim var; adresi değiştir." : "Kaydedilemedi. Lütfen tekrar dene.");

  if (mode === "accept") {
    const { error } = await supabase.rpc("accept_glossary_suggestion", {
      p_suggestion_id: text(formData, "suggestion_id", 64),
      p_term: { ...values, slug },
    });
    if (error) return { status: "error", message: error.code === "23505" ? conflict(error.code) : /değerlendirildi/.test(error.message) ? "Bu öneri zaten değerlendirilmiş." : conflict() };
    revalidateGlossary(slug);
    redirect(`${BASE}?tamam=onaylandi`);
  }

  const contributors = parseRelated(String(formData.get("contributors") ?? "")).slice(0, 30);
  const status = formData.get("published") === "on" ? "published" : "draft";

  if (mode === "edit") {
    const id = text(formData, "id", 64);
    const { data: previous } = await supabase.from("glossary_terms").select("slug").eq("id", id).maybeSingle();
    const { error } = await supabase.from("glossary_terms").update({ ...values, slug, contributors, status }).eq("id", id);
    if (error) return { status: "error", message: conflict(error.code) };
    revalidateGlossary(slug, previous?.slug);
    return { status: "saved", message: "Terim güncellendi.", version: (prev.version ?? 0) + 1 };
  }

  const { error } = await supabase.from("glossary_terms").insert({ ...values, slug, contributors, status });
  if (error) return { status: "error", message: conflict(error.code) };
  revalidateGlossary(slug);
  return { status: "saved", message: "Terim eklendi.", version: (prev.version ?? 0) + 1 };
}

export async function rejectSuggestionAction(formData: FormData) {
  const session = await getSession();
  if (!(await isStaff()) || !session) redirect(`${BASE}?hata=yetki`);
  const { data, error } = await (await createClient())
    .from("glossary_suggestions")
    .update({
      status: "rejected",
      review_note: text(formData, "note", 500) || null,
      reviewed_by: session.user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", text(formData, "suggestion_id", 64))
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  revalidateGlossary();
  redirect(error || !data ? `${BASE}?hata=durum` : `${BASE}?tamam=reddedildi`);
}

export async function deleteTermAction(formData: FormData) {
  if (!(await isStaff())) redirect(`${BASE}?sekme=terimler&hata=yetki`);
  const { data } = await (await createClient()).from("glossary_terms").delete().eq("id", text(formData, "id", 64)).select("slug").maybeSingle();
  revalidateGlossary(data?.slug);
  redirect(`${BASE}?sekme=terimler&tamam=silindi`);
}
