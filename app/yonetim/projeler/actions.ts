"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canPublish, getSession } from "@/lib/auth";
import { STATUSES_BY_TYPE, isSafeUrl, type ProjectLink, type ProjectStatus, type ProjectSurvey, type ProjectType, type SurveyResult } from "@/lib/project-meta";
import { SLUG_PATTERN, slugify } from "@/lib/slug";
import type { Database, Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type PublishStatus = Database["public"]["Enums"]["post_status"];
type Intent = "draft" | "review" | "publish" | "unpublish";
type Field = "title" | "slug" | "summary" | "dates" | "links" | "survey" | "results" | "members";

export interface ProjectSaveState {
  status: "idle" | "saved" | "error";
  message?: string;
  fieldErrors?: Partial<Record<Field, string>>;
}

const INTENT_STATUS: Record<Intent, PublishStatus> = { draft: "draft", review: "review", publish: "published", unpublish: "draft" };
const SUCCESS_MESSAGE: Record<Intent, string> = {
  draft: "Taslak kaydedildi.",
  review: "İncelemeye gönderildi.",
  publish: "Yayınlandı.",
  unpublish: "Yayından kaldırıldı, taslağa alındı.",
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value: string) => DATE.test(value) && !Number.isNaN(new Date(`${value}T00:00:00Z`).getTime());

function parseJson(value: FormDataEntryValue | null): unknown {
  try {
    return JSON.parse(String(value ?? ""));
  } catch {
    return null;
  }
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
function count(value: unknown) {
  if (value === "" || value === null || value === undefined) return undefined;
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 && number <= 1_000_000 ? number : NaN;
}

function validateLinks(raw: unknown): ProjectLink[] | string {
  if (!Array.isArray(raw)) return [];
  const links: ProjectLink[] = [];
  for (const item of raw.slice(0, 12)) {
    const label = text(item?.label, 60);
    const url = text(item?.url, 500);
    if (!label && !url) continue;
    if (!label || !url) return "Her bağlantının hem adı hem adresi olmalı.";
    if (!isSafeUrl(url)) return `"${label}" bağlantısının adresi https:// ile ya da / ile başlamalı.`;
    links.push({ label, url });
  }
  return links;
}

function validateSurvey(raw: unknown): ProjectSurvey | null | string {
  if (!raw || typeof raw !== "object") return null;
  const source = raw as Record<string, unknown>;
  const formUrl = text(source.formUrl, 500);
  if (formUrl && !/^https:\/\/\S+$/i.test(formUrl)) return "Anket formu adresi https:// ile başlamalı.";
  const survey: ProjectSurvey = { formUrl: formUrl || undefined };
  for (const key of ["duration", "questions", "participants"] as const) {
    const value = count(source[key]);
    if (Number.isNaN(value)) return "Süre, soru ve yanıt sayıları pozitif tam sayı olmalı.";
    survey[key] = value;
  }
  return Object.values(survey).some((value) => value !== undefined) ? survey : null;
}

function validateResults(raw: unknown): SurveyResult[] | string {
  if (!Array.isArray(raw)) return [];
  const results: SurveyResult[] = [];
  for (const block of raw.slice(0, 20)) {
    const question = text(block?.question, 200);
    const items: SurveyResult["items"] = [];
    for (const item of Array.isArray(block?.items) ? block.items.slice(0, 25) : []) {
      const label = text(item?.label, 80);
      if (!label && (item?.value === "" || item?.value === undefined || item?.value === null)) continue;
      const value = Number(item?.value);
      if (!label || !Number.isFinite(value) || value < 0) return `"${question || "Adsız soru"}" sorusunda her seçeneğin adı ve 0 ya da daha büyük bir değeri olmalı.`;
      items.push({ label, value: Math.round(value * 100) / 100 });
    }
    if (!question && !items.length) continue;
    if (!question) return "Sonuçlardaki her sorunun metni olmalı.";
    if (!items.length) return `"${question}" sorusuna en az bir seçenek ekle.`;
    results.push({ question, note: text(block?.note, 200) || undefined, unit: block?.unit === "kişi" ? "kişi" : "%", items });
  }
  return results;
}

function validateMembers(raw: unknown): { key: string; role: string }[] | string {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const members: { key: string; role: string }[] = [];
  for (const item of raw.slice(0, 40)) {
    const key = text(item?.key, 80);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    members.push({ key, role: text(item?.role, 80) });
  }
  return members;
}

function revalidateProjects(...slugs: (string | null | undefined)[]) {
  revalidatePath("/projeler");
  revalidatePath("/api/arama");
  Array.from(new Set(slugs.filter(Boolean))).forEach((slug) => revalidatePath(`/projeler/${slug}`));
}

export async function saveProject(_prev: ProjectSaveState, formData: FormData): Promise<ProjectSaveState> {
  const session = await getSession();
  const role = session?.profile?.role;
  if (!session || !role) return { status: "error", message: "Bu işlem için panel yetkin yok." };

  const id = String(formData.get("id") ?? "") || null;
  const rawIntent = String(formData.get("intent") ?? "draft");
  const intent: Intent = rawIntent in INTENT_STATUS ? (rawIntent as Intent) : "draft";

  const title = String(formData.get("title") ?? "").trim();
  const slug = slugify(String(formData.get("slug") ?? "") || title);
  const summary = String(formData.get("summary") ?? "").trim();
  const content = String(formData.get("content") ?? "");
  const type: ProjectType = formData.get("type") === "anket" ? "anket" : "proje";
  // Bulgular yalnızca anketlerde; tür projeye çevrilirse boşaltılır
  const findings = type === "anket" ? String(formData.get("findings") ?? "").trim() : "";
  const rawStatus = String(formData.get("status") ?? "") as ProjectStatus;
  const status = STATUSES_BY_TYPE[type].includes(rawStatus) ? rawStatus : STATUSES_BY_TYPE[type][0];
  const startDate = String(formData.get("start_date") ?? "");
  const endDate = String(formData.get("end_date") ?? "") || null;
  const coverUrl = String(formData.get("cover_url") ?? "").trim() || null;
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((tag) => tag.trim().toLocaleLowerCase("tr").slice(0, 40))
    .filter(Boolean)
    .slice(0, 12);

  const fieldErrors: ProjectSaveState["fieldErrors"] = {};
  if (!title) fieldErrors.title = "Başlık gerekli.";
  else if (title.length > 200) fieldErrors.title = "Başlık en fazla 200 karakter olabilir.";
  if (!slug || !SLUG_PATTERN.test(slug)) fieldErrors.slug = "Adres yalnızca küçük harf, rakam ve tire içerebilir.";
  if (summary.length > 400) fieldErrors.summary = "Özet en fazla 400 karakter olabilir.";
  if (!isDate(startDate)) fieldErrors.dates = type === "anket" ? "Yayın tarihini seç." : "Başlangıç tarihini seç.";
  else if (endDate && (!isDate(endDate) || endDate < startDate)) fieldErrors.dates = "Bitiş tarihi başlangıçtan önce olamaz.";

  const links = validateLinks(parseJson(formData.get("links")));
  if (typeof links === "string") fieldErrors.links = links;
  const survey = type === "anket" ? validateSurvey(parseJson(formData.get("survey"))) : null;
  if (typeof survey === "string") fieldErrors.survey = survey;
  const results = type === "anket" ? validateResults(parseJson(formData.get("results"))) : [];
  if (typeof results === "string") fieldErrors.results = results;
  const members = validateMembers(parseJson(formData.get("members")));
  if (typeof members === "string") fieldErrors.members = members;

  if (Object.keys(fieldErrors).length) return { status: "error", message: "Formdaki hataları düzelt.", fieldErrors };
  if (coverUrl && !/^https:\/\/\S+$/.test(coverUrl)) return { status: "error", message: "Kapak görseli adresi geçersiz; görseli yeniden yükle." };

  if ((intent === "publish" || intent === "unpublish") && !canPublish(role)) {
    return { status: "error", message: "Yayınlama yetkin yok; projeyi incelemeye gönderebilirsin." };
  }

  const supabase = await createClient();
  const previous = id ? (await supabase.from("projects").select("slug, publish_status").eq("id", id).maybeSingle()).data : null;
  if (id && !previous) return { status: "error", message: "Proje bulunamadı ya da erişim yetkin yok." };

  const publishStatus = INTENT_STATUS[intent];
  const values = {
    title,
    slug,
    summary,
    content,
    findings,
    type,
    status,
    start_date: startDate,
    end_date: endDate,
    cover_url: coverUrl,
    tags,
    links: links as unknown as NonNullable<Json>,
    survey: survey as unknown as Json,
    results: results as unknown as NonNullable<Json>,
    publish_status: publishStatus,
  };

  const result = id
    ? await supabase.from("projects").update(values).eq("id", id).select("id").maybeSingle()
    : await supabase.from("projects").insert(values).select("id").maybeSingle();

  if (result.error) {
    if (result.error.code === "23505") return { status: "error", message: "Bu adres başka bir projede kullanılıyor.", fieldErrors: { slug: "Bu adres zaten kullanılıyor." } };
    if (result.error.code === "42501") return { status: "error", message: "Bu işlem için yetkin yok." };
    if (result.error.code === "23514") return { status: "error", message: "Tarih ya da durum bilgisi geçersiz." };
    return { status: "error", message: "Kaydedilemedi. Lütfen tekrar dene." };
  }
  if (!result.data) return { status: "error", message: "Bu işlem için yetkin yok." };

  const projectId = result.data.id;
  const { error: membersError } = await supabase.rpc("set_project_members", { p_project_id: projectId, p_members: members as unknown as Json });

  revalidatePath("/yonetim/projeler");
  if (publishStatus === "published" || previous?.publish_status === "published") revalidateProjects(slug, previous?.slug);

  if (membersError) {
    const message =
      membersError.code === "23503"
        ? "Proje kaydedildi ama ekipteki bir kişi artık listede yok; ekibi kontrol et."
        : membersError.code === "42501"
          ? "Proje kaydedildi ama ekibi düzenleme yetkin yok."
          : "Proje kaydedildi ama ekip kaydedilemedi.";
    if (!id) redirect(`/yonetim/projeler/${projectId}?ekip=hata`);
    return { status: "error", message, fieldErrors: { members: message } };
  }

  if (!id) redirect(`/yonetim/projeler/${projectId}?kaydedildi=${intent}`);
  return { status: "saved", message: SUCCESS_MESSAGE[intent] };
}

export async function deleteProject(formData: FormData) {
  const session = await getSession();
  if (session?.profile?.role !== "admin") throw new Error("Yalnızca yöneticiler proje silebilir.");

  const id = String(formData.get("id") ?? "");
  const { data } = await (await createClient()).from("projects").delete().eq("id", id).select("slug, publish_status").maybeSingle();
  if (data?.publish_status === "published") revalidateProjects(data.slug);
  revalidatePath("/yonetim/projeler");
  redirect("/yonetim/projeler?silindi=1");
}
