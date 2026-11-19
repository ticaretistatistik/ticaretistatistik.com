import type { Metadata } from "next";
import { FormShell } from "@/app/(site)/mentorluk/form-shell";
import { SuggestionForm } from "@/components/glossary/suggestion-form";
import { getPublishedTermFresh } from "@/lib/glossary-data";
import { turnstileSiteKey } from "@/lib/turnstile";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Terim öner — İstatistik Sözlüğü", robots: { index: false } };

export default async function SuggestTermPage(props: { searchParams: Promise<{ terim?: string; ad?: string }> }) {
  const searchParams = await props.searchParams;
  const target = searchParams.terim ? await getPublishedTermFresh(searchParams.terim) : null;
  const siteKey = turnstileSiteKey();

  return (
    <FormShell
      backHref={target ? `/sozluk/${target.slug}` : "/sozluk"}
      backLabel={target ? target.term : "İstatistik sözlüğü"}
      eyebrow={target ? "Düzeltme önerisi" : "Terim önerisi"}
      title={target ? `“${target.term}” tanımını geliştir` : "Terim öner"}
      intro={
        target
          ? "Mevcut tanım aşağıda. Değiştirmek istediğin yerleri düzenle; topluluk yönetimi inceledikten sonra güncellenir."
          : "Sözlükte olmayan bir terimi öner. Giriş yapman gerekmez; topluluk yönetimi inceledikten sonra yayınlanır."
      }
    >
      {siteKey ? (
        <SuggestionForm
          siteKey={siteKey}
          target={target?.slug}
          defaults={target ? { term: target.term, en: target.en, definition: target.definition, example: target.example, related: target.related } : { term: searchParams.ad?.slice(0, 80) }}
        />
      ) : (
        <p className="text-center text-sm text-muted-foreground">Öneri formu şu an kapalı. Lütfen daha sonra tekrar dene.</p>
      )}
    </FormShell>
  );
}
