// İstatistik sözlüğü: tipler ve yardımcılar (sunucuda ve tarayıcıda kullanılır)
import type { Database } from "@/lib/supabase/database.types";
import { slugify } from "@/lib/slug";

export type GlossaryTermRow = Database["public"]["Tables"]["glossary_terms"]["Row"];
export type GlossarySuggestionRow = Database["public"]["Tables"]["glossary_suggestions"]["Row"];

export interface GlossaryTerm {
  id: string;
  slug: string;
  term: string;
  en: string | null;
  definition: string;
  example: string;
  related: string[];
  contributors: string[];
}

/** Türk alfabesi (harf dizini için). */
export const TR_ALPHABET = ["A", "B", "C", "Ç", "D", "E", "F", "G", "Ğ", "H", "I", "İ", "J", "K", "L", "M", "N", "O", "Ö", "P", "R", "S", "Ş", "T", "U", "Ü", "V", "Y", "Z"];

const collator = new Intl.Collator("tr", { sensitivity: "base" });
export const compareTerms = (a: { term: string }, b: { term: string }) => collator.compare(a.term, b.term);

/** Terimin dizindeki harfi ("istatistik" → İ, "ışık" → I); alfabe dışıysa "#". */
export function letterOf(term: string) {
  const first = term.trim().charAt(0).toLocaleUpperCase("tr");
  return TR_ALPHABET.includes(first) ? first : "#";
}

export function termSlug(term: string) {
  return slugify(term);
}

/** "Nicel veri, Nitel veri" → ["Nicel veri", "Nitel veri"] */
export function parseRelated(value: string) {
  return Array.from(new Set(value.split(/[,;\n]/).map((item) => item.trim().slice(0, 80)).filter(Boolean))).slice(0, 12);
}

/** Her gün (İstanbul saatine göre) aynı kalan, günden güne değişen terim. */
export function termOfTheDay<T>(terms: T[], date = new Date()): T | null {
  if (!terms.length) return null;
  const day = new Date(date.toLocaleDateString("en-CA", { timeZone: "Europe/Istanbul" }));
  const index = Math.floor(day.getTime() / 86_400_000) % terms.length;
  return terms[index];
}
