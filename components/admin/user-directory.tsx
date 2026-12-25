"use client";

import { useMemo, useState, type SelectHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";
import { ChevronDown, Loader2, Search } from "lucide-react";
import { updateUserRole } from "@/app/yonetim/actions";
import { ROLE_HINT, ROLE_LABEL, ROLES, type AppRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import { DeleteUserButton } from "./delete-user-button";
import { UserAvatar } from "./user-avatar";

export interface DirectoryUser {
  id: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  role: AppRole | null;
  /** Mentör, Mezun, Öğrenci gibi site içi sıfatlar */
  tags: string[];
  addedAt: string;
  /** null: davet edildi, henüz giriş yapmadı */
  lastSignIn: string | null;
  isSelf: boolean;
}

export type DirectoryGroup = "ekip" | "diger";

const GROUPS: { key: DirectoryGroup; label: string; hint: string }[] = [
  { key: "ekip", label: "Panel ekibi", hint: "Rolü olan ve yönetim paneline girebilen hesaplar." },
  { key: "diger", label: "Site hesapları", hint: "Siteye Google ile giriş yapan mentör, öğrenci, mezun ve üyeler. Yönetim paneline giremezler." },
];

const COLUMNS = "lg:grid lg:grid-cols-[minmax(0,1fr)_9rem_15rem_2.25rem] lg:items-center lg:gap-4";
const searchClass =
  "h-10 w-full pl-10 pr-4 rounded-full border border-border bg-background text-sm text-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30";

/** Aramada büyük/küçük harf ve Türkçe karakter farkı önemsenmez. */
const searchKey = (text: string) => text.toLocaleLowerCase("tr").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i");

/** Safari'nin kendi kutusu yerine her tarayıcıda aynı görünen açılır liste. */
function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={cn("relative block shrink-0", className)}>
      <select
        {...props}
        className="h-full w-full cursor-pointer appearance-none rounded-full border border-border bg-background pl-3.5 pr-9 text-sm text-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
      />
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </span>
  );
}

function SaveRole() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand-accent px-3.5 text-sm font-semibold text-brand-accent-foreground hover:bg-brand-mid disabled:opacity-60 dark:hover:bg-brand-light"
    >
      {pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      Kaydet
    </button>
  );
}

/** Rol seçimi; "Kaydet" yalnızca seçim değişince görünür. */
function RoleForm({ user, label }: { user: DirectoryUser; label: string }) {
  const [role, setRole] = useState<string>(user.role ?? "");
  return (
    <form action={updateUserRole} className="flex items-center gap-2">
      <input type="hidden" name="user_id" value={user.id} />
      <Select
        name="role"
        aria-label={`${label} için rol`}
        value={role}
        onChange={(event) => setRole(event.target.value)}
        className="h-9 w-32"
      >
        <option value="">Rol yok</option>
        {ROLES.map((item) => (
          <option key={item} value={item}>
            {ROLE_LABEL[item]}
          </option>
        ))}
      </Select>
      {role !== (user.role ?? "") && <SaveRole />}
    </form>
  );
}

function UserRow({ user }: { user: DirectoryUser }) {
  const label = user.name || user.email || "İsimsiz kullanıcı";
  return (
    <li className={cn("flex flex-col gap-3 px-4 py-4 md:px-5", COLUMNS)}>
      <div className="flex min-w-0 items-center gap-3">
        <UserAvatar name={label} src={user.avatarUrl} size="lg" />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="min-w-0 truncate text-sm font-semibold text-foreground">{label}</span>
            {[...(user.isSelf ? ["Sen"] : []), ...user.tags].map((tag) => (
              <span key={tag} className="rounded-full border border-border bg-muted/50 px-2 py-px text-[11px] font-medium text-muted-foreground">
                {tag}
              </span>
            ))}
          </p>
          {user.name && user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
        </div>
      </div>
      <div className="text-xs text-muted-foreground" title={`Eklendi: ${user.addedAt}`}>
        {user.lastSignIn ? (
          <>
            <span className="lg:hidden">Son giriş: </span>
            {user.lastSignIn}
          </>
        ) : (
          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-px font-medium text-amber-700 dark:text-amber-300">Giriş bekleniyor</span>
        )}
      </div>
      {user.isSelf ? (
        <p className="text-sm text-foreground" title="Kendi rolünü değiştiremezsin">
          {user.role ? ROLE_LABEL[user.role] : "Rol yok"}
        </p>
      ) : (
        <div className="flex items-center justify-between gap-2 lg:contents">
          {/* Rol kaydedilince seçim yeni değerle baştan kurulur */}
          <RoleForm key={user.role ?? "yok"} user={user} label={label} />
          <DeleteUserButton userId={user.id} label={label} invitedOnly={!user.lastSignIn} />
        </div>
      )}
    </li>
  );
}

/** Kullanıcı listesi: grup sekmeleri, arama ve rol filtresi. */
export function UserDirectory({ users, initialGroup }: { users: DirectoryUser[]; initialGroup: DirectoryGroup }) {
  const [group, setGroup] = useState<DirectoryGroup>(initialGroup);
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<AppRole | "">("");

  const groups = useMemo(() => ({ ekip: users.filter((user) => user.role), diger: users.filter((user) => !user.role) }), [users]);
  const needle = searchKey(query.trim());
  const visible = groups[group].filter((user) => (group === "diger" || !role || user.role === role) && (!needle || searchKey(`${user.name ?? ""} ${user.email ?? ""} ${user.tags.join(" ")}`).includes(needle)));
  const filtered = Boolean(needle) || (group === "ekip" && Boolean(role));

  return (
    <div className="mt-8">
      <div role="group" aria-label="Hesap grubu" className="flex gap-1 overflow-x-auto border-b border-border">
        {GROUPS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={group === item.key}
            onClick={() => setGroup(item.key)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-medium transition-colors",
              group === item.key ? "border-brand-accent text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            <span className="rounded-full bg-muted px-2 py-px font-mono text-[11px] text-muted-foreground">{groups[item.key].length}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{GROUPS.find((item) => item.key === group)?.hint}</p>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input type="search" aria-label="Kullanıcı ara" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Ad ya da e-posta ara" className={searchClass} />
        </div>
        {group === "ekip" && (
          <Select aria-label="Role göre filtrele" value={role} onChange={(event) => setRole(event.target.value as AppRole | "")} className="h-10 sm:w-40">
            <option value="">Tüm roller</option>
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {ROLE_LABEL[item]}
              </option>
            ))}
          </Select>
        )}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <div aria-hidden="true" className={cn("hidden border-b border-border bg-muted/40 px-5 py-2.5 text-xs font-medium text-muted-foreground", COLUMNS)}>
          <span>Kişi</span>
          <span>Son giriş</span>
          <span>Rol</span>
        </div>
        {visible.length ? (
          <ul className="divide-y divide-border">
            {visible.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </ul>
        ) : (
          <p className="px-6 py-12 text-center text-sm text-muted-foreground">{filtered ? "Aramana uyan hesap yok." : "Bu grupta hesap yok."}</p>
        )}
      </div>
      <p className="sr-only" role="status">
        {visible.length} hesap listeleniyor
      </p>

      {group === "ekip" && (
        <dl className="mt-5 space-y-1 text-xs text-muted-foreground">
          {ROLES.map((item) => (
            <div key={item} className="flex gap-2">
              <dt className="w-16 shrink-0 font-medium text-foreground">{ROLE_LABEL[item]}</dt>
              <dd>{ROLE_HINT[item]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
