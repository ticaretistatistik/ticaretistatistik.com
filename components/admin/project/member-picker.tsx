"use client";

import { useId, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, UserPlus, X } from "lucide-react";
import { ROLE_SUGGESTIONS } from "@/lib/project-meta";
import { cn } from "@/lib/utils";
import { UserAvatar } from "../user-avatar";

export interface Person {
  key: string;
  name: string;
  title: string | null;
  imageUrl: string | null;
}

export interface MemberValue {
  key: string;
  role: string;
}

const normalize = (text: string) => text.toLocaleLowerCase("tr").normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i");

const iconButton =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent";

/** Projeye kişi atama: ara-ekle, görev yaz, sırala, çıkar. */
export function MemberPicker({
  people,
  value,
  onChange,
  canManagePeople,
}: {
  people: Person[];
  value: MemberValue[];
  onChange: (next: MemberValue[]) => void;
  canManagePeople: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const rolesId = useId();

  const byKey = useMemo(() => new Map(people.map((person) => [person.key, person])), [people]);
  const selected = new Set(value.map((member) => member.key));
  const matches = useMemo(() => {
    const q = normalize(query.trim());
    return people.filter((person) => !selected.has(person.key) && (!q || normalize(`${person.name} ${person.title ?? ""}`).includes(q))).slice(0, 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, query, value]);

  function add(person: Person) {
    onChange([...value, { key: person.key, role: "" }]);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  }
  const move = (index: number, delta: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item);
    onChange(next);
  };

  return (
    <div>
      <datalist id={rolesId}>
        {ROLE_SUGGESTIONS.map((role) => (
          <option key={role} value={role} />
        ))}
      </datalist>

      {value.length > 0 ? (
        <ol className="divide-y divide-border overflow-hidden rounded-xl border border-border">
          {value.map((member, index) => {
            const person = byKey.get(member.key);
            return (
              <li key={member.key} className="flex flex-wrap items-center gap-3 bg-background px-3 py-2.5 sm:flex-nowrap">
                <UserAvatar name={person?.name ?? member.key} src={person?.imageUrl} />
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate text-sm font-medium text-foreground">{person?.name ?? `${member.key} (listede yok)`}</p>
                  {person?.title && <p className="truncate text-xs text-muted-foreground">{person.title}</p>}
                </div>
                <label className="sr-only" htmlFor={`gorev-${member.key}`}>
                  {person?.name} için projedeki görev
                </label>
                <input
                  id={`gorev-${member.key}`}
                  list={rolesId}
                  value={member.role}
                  onChange={(event) => onChange(value.map((item, i) => (i === index ? { ...item, role: event.target.value } : item)))}
                  placeholder="Görevi (ör. Proje lideri)"
                  maxLength={80}
                  className="h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none sm:w-52"
                />
                <div className="flex items-center">
                  <button type="button" className={iconButton} aria-label={`${person?.name} yukarı taşı`} disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={`${person?.name} aşağı taşı`}
                    disabled={index === value.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={cn(iconButton, "hover:bg-rose-500/10 hover:text-rose-600")}
                    aria-label={`${person?.name} ekipten çıkar`}
                    onClick={() => onChange(value.filter((_, i) => i !== index))}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">
          Henüz kimse atanmadı. Aşağıdan kişi arayıp ekle.
        </p>
      )}

      {/* Kişi ekle */}
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          role="combobox"
          aria-expanded={open && matches.length > 0}
          aria-controls={listId}
          aria-activedescendant={open && matches[active] ? `${listId}-${matches[active].key}` : undefined}
          aria-label="Ekibe kişi ekle"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((index) => Math.min(index + 1, matches.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(index - 1, 0));
            } else if (event.key === "Enter") {
              // Form gönderilmesin
              event.preventDefault();
              if (open && matches[active]) add(matches[active]);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          placeholder="Kişi ara ve ekle…"
          className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-accent focus:outline-none focus:ring-2 focus:ring-brand-accent/30"
        />
        {open && (
          <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-black/10 dark:shadow-black/40">
            {matches.length > 0 ? (
              <ul id={listId} role="listbox" aria-label="Kişiler" className="max-h-64 overflow-y-auto p-1">
                {matches.map((person, index) => (
                  <li
                    key={person.key}
                    id={`${listId}-${person.key}`}
                    role="option"
                    aria-selected={index === active}
                    onMouseEnter={() => setActive(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => add(person)}
                    className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2", index === active ? "bg-muted" : "hover:bg-muted/60")}
                  >
                    <UserAvatar name={person.name} src={person.imageUrl} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{person.name}</span>
                      {person.title && <span className="block truncate text-xs text-muted-foreground">{person.title}</span>}
                    </span>
                    <Plus className="h-4 w-4 text-muted-foreground" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-3 text-sm text-muted-foreground">{query ? "Eşleşen kişi yok." : "Listedeki herkes ekipte."}</p>
            )}
            {canManagePeople && (
              <a
                href="/yonetim/kisiler"
                target="_blank"
                rel="noopener noreferrer"
                onMouseDown={(event) => event.preventDefault()}
                className="flex items-center gap-2 border-t border-border px-3 py-2.5 text-sm font-medium text-brand-accent hover:bg-muted/60"
              >
                <UserPlus className="h-4 w-4" />
                Listede yok mu? Kişiler sayfasında ekle
                <span className="sr-only">(yeni sekmede açılır)</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
