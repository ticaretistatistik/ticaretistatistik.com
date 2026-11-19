import type { Metadata } from "next";
import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronDown, FileText, FolderKanban, KeyRound, Trash2 } from "lucide-react";
import { PersonForm } from "@/components/admin/person-form";
import { UserAvatar } from "@/components/admin/user-avatar";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { deletePerson } from "./actions";

export const metadata: Metadata = { title: "Kişiler" };

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  silindi: { ok: true, text: "Kişi silindi." },
  kullaniliyor: { ok: false, text: "Bu kişi bir projede ya da blog yazısında geçiyor; önce oralardan çıkar." },
  silinemedi: { ok: false, text: "Kişi silinemedi." },
};

export default async function PeoplePage(props: { searchParams: Promise<{ silindi?: string; hata?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await requireRole(["admin", "editor"]);
  if (!session) return null;
  const isAdmin = session.role === "admin";

  const supabase = await createClient();
  const [{ data: people }, { data: memberships }, { data: posts }] = await Promise.all([
    supabase.from("authors").select("key, name, title, url, image_url, profile_id").order("name"),
    supabase.from("project_members").select("person_key"),
    supabase.from("posts").select("author_keys"),
  ]);

  const projectCount = new Map<string, number>();
  (memberships ?? []).forEach((row) => projectCount.set(row.person_key, (projectCount.get(row.person_key) ?? 0) + 1));
  const postCount = new Map<string, number>();
  (posts ?? []).forEach((post) => post.author_keys.forEach((key) => postCount.set(key, (postCount.get(key) ?? 0) + 1)));

  // Yalnızca yönetici: kişileri panel hesaplarına bağlamak için hesap listesi (gizli anahtarlı istemci bu kontrolden sonra)
  let profiles: { id: string; label: string }[] | undefined;
  if (isAdmin) {
    const [{ data: profileRows }, { data: usersData }] = await Promise.all([
      supabase.from("profiles").select("id, full_name").order("full_name"),
      createAdminClient().auth.admin.listUsers({ perPage: 200 }),
    ]);
    const emails = new Map((usersData?.users ?? []).map((user) => [user.id, user.email ?? ""]));
    profiles = (profileRows ?? []).map((profile) => ({
      id: profile.id,
      label: [profile.full_name, emails.get(profile.id)].filter(Boolean).join(" · ") || profile.id,
    }));
  }
  const profileLabel = new Map((profiles ?? []).map((profile) => [profile.id, profile.label]));
  const message = searchParams.silindi ? MESSAGES.silindi : searchParams.hata ? MESSAGES[searchParams.hata] : null;

  return (
    <div>
      <h1 className="font-serif text-3xl font-normal text-foreground md:text-4xl">Kişiler</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Blog yazarları ve proje ekipleri bu listeden seçilir; ad, unvan ve fotoğraf sitede bu bilgilerle görünür.
        {isAdmin && " Bir kişiyi panel hesabına bağlarsan, ekibinde olduğu projeleri taslakken düzenleyebilir."}
      </p>

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={
            message.ok
              ? "mt-6 flex items-center gap-2 rounded-xl border border-emerald-600/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200"
              : "mt-6 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          }
        >
          {message.ok ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {message.text}
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-border bg-card p-5 md:p-6">
        <h2 className="mb-4 font-semibold text-foreground">Yeni kişi ekle</h2>
        <PersonForm profiles={profiles} />
      </section>

      <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <ul className="divide-y divide-border">
          {(people ?? []).map((person) => {
            const projects = projectCount.get(person.key) ?? 0;
            const postsOf = postCount.get(person.key) ?? 0;
            const inUse = projects + postsOf > 0;
            return (
              <li key={person.key}>
                <details className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 hover:bg-muted/40 md:px-6 [&::-webkit-details-marker]:hidden">
                    <UserAvatar name={person.name} src={person.image_url} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{person.name}</p>
                      <p className="truncate text-sm text-muted-foreground">{person.title || "Unvan yok"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {projects > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5">
                          <FolderKanban className="h-3.5 w-3.5" />
                          {projects} proje
                        </span>
                      )}
                      {postsOf > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5">
                          <FileText className="h-3.5 w-3.5" />
                          {postsOf} yazı
                        </span>
                      )}
                      {person.profile_id && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full border border-brand-accent/30 bg-brand-accent/10 px-2 py-0.5 text-brand-accent"
                          title={profileLabel.get(person.profile_id) ?? "Panel hesabına bağlı"}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Panel hesabı
                        </span>
                      )}
                    </div>
                    <span className="inline-flex h-8 items-center gap-1 rounded-full border border-border px-3 text-xs font-medium text-foreground">
                      Düzenle
                      <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                    </span>
                  </summary>
                  <div className="border-t border-border bg-background/50 p-4 md:px-6 md:py-5">
                    <PersonForm person={person} profiles={profiles} />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
                      <span>
                        Anahtar: <code className="font-mono">{person.key}</code>
                        {person.url && (
                          <a href={person.url} target="_blank" rel="noopener noreferrer" className="ml-3 inline-flex items-center gap-1 text-brand-accent hover:underline">
                            Bağlantıyı aç
                            <ArrowUpRight className="h-3 w-3" />
                            <span className="sr-only">(yeni sekmede açılır)</span>
                          </a>
                        )}
                      </span>
                      {isAdmin &&
                        (inUse ? (
                          <span>Projelerde ya da yazılarda geçtiği için silinemez.</span>
                        ) : (
                          <form action={deletePerson}>
                            <input type="hidden" name="key" value={person.key} />
                            <button type="submit" className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 font-medium text-rose-600 hover:bg-rose-500/10 dark:text-rose-400">
                              <Trash2 className="h-3.5 w-3.5" />
                              Kişiyi sil
                            </button>
                          </form>
                        ))}
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
