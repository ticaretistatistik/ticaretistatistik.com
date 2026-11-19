"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, CheckCircle2, Loader2, Upload, X } from "lucide-react";
import { savePerson, type PersonSaveState } from "@/app/yonetim/kisiler/actions";
import { cn } from "@/lib/utils";
import { keepValues } from "@/lib/keep-form-values";
import { IMAGE_TYPES, fieldClass, labelClass, uploadMedia } from "./form-parts";
import { UserAvatar } from "./user-avatar";

export interface PersonValue {
  key: string;
  name: string;
  title: string | null;
  url: string | null;
  image_url: string | null;
  profile_id: string | null;
}

function SubmitButton({ isNew }: { isNew: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-accent px-5 text-sm font-semibold text-brand-accent-foreground transition-colors hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {isNew ? "Kişiyi ekle" : "Kaydet"}
    </button>
  );
}

/** Kişi ekleme/düzenleme formu. `profiles` yalnızca yöneticiye verilir (panel hesabı bağlama). */
export function PersonForm({ person, profiles }: { person?: PersonValue; profiles?: { id: string; label: string }[] }) {
  const [state, action] = useActionState<PersonSaveState, FormData>(savePerson, { status: "idle", version: 0 });
  const [name, setName] = useState(person?.name ?? "");
  const [imageUrl, setImageUrl] = useState(person?.image_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const idPrefix = person ? `kisi-${person.key}` : "yeni-kisi";

  // Yeni kişi eklenince form boşalsın
  useEffect(() => {
    if (state.status === "saved" && !person) {
      formRef.current?.reset();
      setName("");
      setImageUrl("");
    }
  }, [state, person]);

  async function pick(file: File | undefined) {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    const result = await uploadMedia(file, "kisiler");
    setUploading(false);
    if ("error" in result) setUploadError(result.error);
    else setImageUrl(result.url);
  }

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={keepValues(action)}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target instanceof HTMLInputElement) event.preventDefault();
      }}
      className="grid grid-cols-1 gap-4 md:grid-cols-[auto_minmax(0,1fr)]"
    >
      <input type="hidden" name="key" value={person?.key ?? ""} />
      <input type="hidden" name="image_url" value={imageUrl} />

      <div className="flex flex-row items-center gap-3 md:flex-col md:items-start">
        <UserAvatar name={name || "?"} src={imageUrl || null} size="lg" className="!h-20 !w-20 text-lg" />
        <input
          ref={fileRef}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => {
            pick(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Fotoğraf
          </button>
          {imageUrl && (
            <button
              type="button"
              aria-label="Fotoğrafı kaldır"
              onClick={() => setImageUrl("")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${idPrefix}-ad`} className={labelClass}>
            Ad soyad
          </label>
          <input
            id={`${idPrefix}-ad`}
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
            className={cn(fieldClass, "mt-1.5")}
          />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-unvan`} className={labelClass}>
            Unvan / görev
          </label>
          <input
            id={`${idPrefix}-unvan`}
            name="title"
            defaultValue={person?.title ?? ""}
            maxLength={80}
            placeholder="ör. Veri ve Gelişim Birimi Üyesi"
            className={cn(fieldClass, "mt-1.5")}
          />
        </div>
        <div className={profiles ? undefined : "sm:col-span-2"}>
          <label htmlFor={`${idPrefix}-url`} className={labelClass}>
            Bağlantı <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>
          </label>
          <input
            id={`${idPrefix}-url`}
            name="url"
            defaultValue={person?.url ?? ""}
            inputMode="url"
            placeholder="https://linkedin.com/in/…"
            className={cn(fieldClass, "mt-1.5 font-mono text-xs")}
          />
        </div>
        {profiles && (
          <div>
            <label htmlFor={`${idPrefix}-hesap`} className={labelClass}>
              Panel hesabı
            </label>
            <select id={`${idPrefix}-hesap`} name="profile_id" defaultValue={person?.profile_id ?? ""} className={cn(fieldClass, "mt-1.5")}>
              <option value="">Bağlı değil</option>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <SubmitButton isNew={!person} />
          <div aria-live="polite" className="text-sm">
            {state.status === "saved" && state.message && (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {state.message}
              </span>
            )}
            {(state.status === "error" || uploadError) && (
              <span role="alert" className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                <AlertCircle className="h-4 w-4" />
                {uploadError ?? state.message}
              </span>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
