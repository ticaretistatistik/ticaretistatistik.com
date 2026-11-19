"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ClipboardList, FlaskConical } from "lucide-react";
import { deleteProject, saveProject, type ProjectSaveState } from "@/app/yonetim/projeler/actions";
import { parseLinks, parseResults, parseSurvey, STATUS_META, STATUSES_BY_TYPE, type ProjectStatus, type ProjectType } from "@/lib/project-meta";
import { slugify } from "@/lib/slug";
import type { Database } from "@/lib/supabase/database.types";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { Card, CoverField, PublishCard, SlugField, fieldClass, labelClass, uploadMedia } from "../form-parts";
import { DeleteForm, RichEditor, useUnsavedWarning } from "../post-editor";
import { LinkListEditor, ResultsEditor, type LinkDraft, type ResultDraft } from "./list-editors";
import { MemberPicker, type MemberValue, type Person } from "./member-picker";

type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
type AppRole = Database["public"]["Enums"]["app_role"];

const SAVED_MESSAGES: Record<string, string> = { draft: "Taslak kaydedildi.", review: "İncelemeye gönderildi.", publish: "Yayınlandı." };

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });

export interface ProjectEditorProps {
  project?: ProjectRow;
  members?: MemberValue[];
  people: Person[];
  role: AppRole;
  savedIntent?: string;
  teamError?: boolean;
}

export function ProjectEditor({ project, members: initialMembers = [], people, role, savedIntent, teamError }: ProjectEditorProps) {
  const isPublisher = role === "admin" || role === "editor";
  const [state, formAction] = useActionState<ProjectSaveState, FormData>(
    saveProject,
    teamError
      ? { status: "error", message: "Proje kaydedildi ama ekip kaydedilemedi; ekibi kontrol edip tekrar kaydet." }
      : savedIntent && SAVED_MESSAGES[savedIntent]
        ? { status: "saved", message: SAVED_MESSAGES[savedIntent] }
        : { status: "idle" },
  );

  // Liste öğeleri için kararlı anahtarlar
  const idRef = useRef(0);
  const nextId = () => ++idRef.current;

  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(project));
  const [summary, setSummary] = useState(project?.summary ?? "");
  const [type, setType] = useState<ProjectType>(project?.type ?? "proje");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "planlaniyor");
  const [startDate, setStartDate] = useState(project?.start_date ?? today());
  const [endDate, setEndDate] = useState(project?.end_date ?? "");
  const [coverUrl, setCoverUrl] = useState(project?.cover_url ?? "");
  const [content, setContent] = useState(project?.content ?? "");
  const [findings, setFindings] = useState(project?.findings ?? "");
  const [members, setMembers] = useState<MemberValue[]>(initialMembers);
  const [links, setLinks] = useState<LinkDraft[]>(() => parseLinks(project?.links).map((link) => ({ id: nextId(), ...link })));
  const initialSurvey = useMemo(() => parseSurvey(project?.survey), [project?.survey]);
  const [survey, setSurvey] = useState({
    formUrl: initialSurvey?.formUrl ?? "",
    duration: initialSurvey?.duration?.toString() ?? "",
    questions: initialSurvey?.questions?.toString() ?? "",
    participants: initialSurvey?.participants?.toString() ?? "",
  });
  const [results, setResults] = useState<ResultDraft[]>(() =>
    parseResults(project?.results).map((result) => ({
      id: nextId(),
      question: result.question,
      note: result.note ?? "",
      unit: result.unit,
      items: result.items.map((item) => ({ id: nextId(), label: item.label, value: String(item.value) })),
    })),
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [activeIntent, setActiveIntent] = useState<string | null>(null);
  const intentRef = useRef<HTMLInputElement>(null);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const isSurvey = type === "anket";
  const touch = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setDirty(true);
  };

  useEffect(() => {
    if (state.status === "saved") setDirty(false);
  }, [state]);
  useUnsavedWarning(dirty);

  function chooseType(next: ProjectType) {
    setType(next);
    if (!STATUSES_BY_TYPE[next].includes(status)) setStatus(STATUSES_BY_TYPE[next][0]);
    setDirty(true);
  }

  async function uploadImage(file: File) {
    setUploadError(null);
    const result = await uploadMedia(file, `projeler/${effectiveSlug || "taslak"}`);
    if ("error" in result) {
      setUploadError(result.error);
      return null;
    }
    return result.url;
  }

  const errors = state.fieldErrors ?? {};

  return (
    <>
      <form
        action={formAction}
        onSubmit={keepValues(formAction)}
        onChange={() => setDirty(true)}
        // Metin kutularında Enter formu göndermesin
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
        }}
        className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <input type="hidden" name="id" value={project?.id ?? ""} />
        <input ref={intentRef} type="hidden" name="intent" defaultValue="draft" />
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="content" value={content} />
        <input type="hidden" name="findings" value={findings} />
        <input type="hidden" name="members" value={JSON.stringify(members)} />
        <input type="hidden" name="links" value={JSON.stringify(links.map(({ label, url }) => ({ label, url })))} />
        <input type="hidden" name="survey" value={JSON.stringify(survey)} />
        <input
          type="hidden"
          name="results"
          value={JSON.stringify(results.map(({ question, note, unit, items }) => ({ question, note, unit, items: items.map(({ label, value }) => ({ label, value })) })))}
        />

        {/* Ana sütun */}
        <div className="min-w-0 space-y-5">
          <div>
            <label htmlFor="title" className="sr-only">
              Proje adı
            </label>
            <input
              id="title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={isSurvey ? "Anketin adı" : "Projenin adı"}
              maxLength={200}
              aria-invalid={Boolean(errors.title) || undefined}
              className="w-full border-0 bg-transparent font-serif text-3xl text-foreground placeholder:text-muted-foreground/60 focus:outline-none md:text-4xl"
            />
            {errors.title && <p className="mt-1 text-sm text-rose-600 dark:text-rose-400">{errors.title}</p>}
            <label htmlFor="summary" className="sr-only">
              Kısa özet
            </label>
            <textarea
              id="summary"
              name="summary"
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              placeholder="Bir iki cümlelik özet: kartlarda ve arama sonuçlarında görünür."
              maxLength={400}
              rows={2}
              className="mt-2 w-full resize-none border-0 bg-transparent text-lg leading-relaxed text-muted-foreground placeholder:text-muted-foreground/60 focus:outline-none"
            />
            {errors.summary && <p className="text-sm text-rose-600 dark:text-rose-400">{errors.summary}</p>}
          </div>

          <Card title="Tür ve durum">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div role="radiogroup" aria-label="Tür" className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-background p-1 sm:col-span-2">
                {(
                  [
                    { value: "proje", label: "Proje", hint: "Araç, çalışma, analiz", icon: FlaskConical },
                    { value: "anket", label: "Anket", hint: "Form, katılım, sonuçlar", icon: ClipboardList },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={type === option.value}
                    onClick={() => chooseType(option.value)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                      type === option.value ? "bg-brand-accent text-brand-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <option.icon className="h-5 w-5 shrink-0" />
                    <span>
                      <span className="block text-sm font-semibold">{option.label}</span>
                      <span className={cn("block text-xs", type === option.value ? "opacity-80" : "")}>{option.hint}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="status" className={labelClass}>
                  Durum
                </label>
                <select id="status" name="status" value={status} onChange={(event) => setStatus(event.target.value as ProjectStatus)} className={cn(fieldClass, "mt-1.5")}>
                  {STATUSES_BY_TYPE[type].map((option) => (
                    <option key={option} value={option}>
                      {STATUS_META[option].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="start_date" className={labelClass}>
                  {isSurvey ? "Yayın tarihi" : "Başlangıç tarihi"}
                </label>
                <input
                  id="start_date"
                  name="start_date"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className={cn(fieldClass, "mt-1.5")}
                  required
                />
              </div>
              <div>
                <label htmlFor="end_date" className={labelClass}>
                  {isSurvey ? "Son yanıt günü" : "Bitiş tarihi"} <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
                </label>
                <input
                  id="end_date"
                  name="end_date"
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(event) => setEndDate(event.target.value)}
                  className={cn(fieldClass, "mt-1.5")}
                />
              </div>
            </div>
            {errors.dates && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.dates}</p>}
          </Card>

          <Card
            title="Ekip"
            hint="Projede çalışan kişileri ekle ve görevlerini yaz; sitede proje sayfasında listelenir. Panel hesabına bağlı kişiler bu projeyi taslakken düzenleyebilir."
          >
            <MemberPicker people={people} value={members} onChange={touch(setMembers)} canManagePeople={isPublisher} />
            {errors.members && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.members}</p>}
          </Card>

          {isSurvey && (
            <Card title="Anket bilgileri" hint="Durum “Yanıtlara açık” iken sitede “Ankete katıl” düğmesi bu forma gider.">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label htmlFor="form_url" className={labelClass}>
                    Form adresi
                  </label>
                  <input
                    id="form_url"
                    value={survey.formUrl}
                    onChange={(event) => setSurvey({ ...survey, formUrl: event.target.value })}
                    placeholder="https://forms.gle/…"
                    inputMode="url"
                    className={cn(fieldClass, "mt-1.5 font-mono text-xs")}
                  />
                </div>
                {(
                  [
                    { key: "duration", label: "Süre (dk)" },
                    { key: "questions", label: "Soru sayısı" },
                    { key: "participants", label: "Yanıt sayısı (n)" },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <label htmlFor={`survey_${field.key}`} className={labelClass}>
                      {field.label}
                    </label>
                    <input
                      id={`survey_${field.key}`}
                      value={survey[field.key]}
                      onChange={(event) => setSurvey({ ...survey, [field.key]: event.target.value.replace(/\D/g, "") })}
                      inputMode="numeric"
                      className={cn(fieldClass, "mt-1.5 font-mono tabular-nums")}
                    />
                  </div>
                ))}
              </div>
              {errors.survey && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.survey}</p>}
            </Card>
          )}

          {isSurvey && (
            <Card title="Sonuçlar" hint="Her soru sitede yatay çubuk grafik olarak gösterilir. Sonuçları açıklayınca durumu “Sonuçlar açıklandı” yap.">
              <ResultsEditor value={results} onChange={touch(setResults)} nextId={nextId} />
              {errors.results && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.results}</p>}
            </Card>
          )}

          {isSurvey && (
            <div>
              <h2 className="text-sm font-semibold text-foreground">Bulgular</h2>
              <p className="mb-2 mt-1 text-xs text-muted-foreground">
                Sonuçlardan çıkan başlıca bulgular: kısa, sayıyla desteklenmiş cümleler. Sitede sonuç grafiklerinin üstünde ayrı bir bölüm olarak görünür; boş
                bırakılırsa bölüm gösterilmez.
              </p>
              <RichEditor
                initialMarkdown={project?.findings ?? ""}
                onChange={(markdown) => {
                  setFindings(markdown);
                  setDirty(true);
                }}
                onUploadImage={uploadImage}
              />
            </div>
          )}

          <Card title="Bağlantılar" hint="Proje sayfasının başında düğme olarak görünür; ilki ana düğmedir. Site içi sayfalar için / ile başla (ör. /blog/…).">
            <LinkListEditor value={links} onChange={touch(setLinks)} nextId={nextId} />
            {errors.links && <p className="mt-2 text-sm text-rose-600 dark:text-rose-400">{errors.links}</p>}
          </Card>

          <div>
            <h2 className="text-sm font-semibold text-foreground">{isSurvey ? "Anket hakkında" : "Proje açıklaması"}</h2>
            {isSurvey && <p className="mb-2 mt-1 text-xs text-muted-foreground">Anketin amacı, hedef kitlesi ve yöntemi (ne zaman, nasıl, kaç kişiye uygulandığı). Bulguları yukarıdaki ayrı alana yaz.</p>}
            {!isSurvey && <div className="mb-2" />}
            <RichEditor
              initialMarkdown={project?.content ?? ""}
              onChange={(markdown) => {
                setContent(markdown);
                setDirty(true);
              }}
              onUploadImage={uploadImage}
            />
            {uploadError && (
              <p role="alert" className="mt-2 flex items-center gap-2 text-sm text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4" />
                {uploadError}
              </p>
            )}
          </div>
        </div>

        {/* Yan sütun */}
        <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <PublishCard
            status={project?.publish_status}
            isPublisher={isPublisher}
            onIntent={(intent) => {
              if (intentRef.current) intentRef.current.value = intent;
              setActiveIntent(intent);
            }}
            activeIntent={activeIntent}
            state={state}
            dirty={dirty}
            publicHref={project ? `/projeler/${project.slug}` : undefined}
            publicLabel="Projeyi sitede gör"
          />

          <SlugField
            prefix="/projeler/"
            label="Proje adresi"
            value={effectiveSlug}
            onChange={(value) => {
              setSlugTouched(true);
              setSlug(value);
            }}
            error={errors.slug}
          />

          <CoverField value={coverUrl} folder={`projeler/${effectiveSlug || "taslak"}`} onChange={touch(setCoverUrl)} hint="Kapak yoksa kartlarda türüne göre marka görseli kullanılır." />

          <Card title="Etiketler" hint="Virgülle ayır: araç, açık kaynak">
            <input name="tags" aria-label="Etiketler" defaultValue={project?.tags.join(", ") ?? ""} className={fieldClass} />
          </Card>
        </aside>
      </form>

      {project && role === "admin" && <DeleteForm action={deleteProject} id={project.id} title={project.title} label="Projeyi sil" />}
    </>
  );
}
