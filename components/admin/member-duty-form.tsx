"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { DEFAULT_POSITION, MEMBER_UNITS, positionsFor } from "@/lib/membership";
import { cn } from "@/lib/utils";
import { labelClass } from "./form-parts";

const selectClass = "mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-brand-accent focus:outline-none";

function Save({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
    >
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      Görevi kaydet
    </button>
  );
}

/** Yönetici için görev ve birim seçimi; görev listesi seçilen birime göre değişir. */
export function MemberDutyForm({
  action,
  profileId,
  filter,
  unit,
  position,
}: {
  action: (formData: FormData) => void;
  profileId: string;
  filter: string;
  unit: string | null;
  position: string;
}) {
  const [selectedUnit, setSelectedUnit] = useState(unit ?? "");
  const [selectedPosition, setSelectedPosition] = useState(position);
  const options = positionsFor(selectedUnit || null);
  const currentPosition = options.includes(selectedPosition) ? selectedPosition : options[0];
  const dirty = selectedUnit !== (unit ?? "") || currentPosition !== position;

  return (
    <form action={action} className="mt-4 grid grid-cols-1 items-end gap-3 rounded-xl border border-border bg-background/60 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <input type="hidden" name="profile_id" value={profileId} />
      <input type="hidden" name="durum" value={filter} />
      {!selectedUnit && <input type="hidden" name="position_title" value={DEFAULT_POSITION} />}
      <div>
        <label htmlFor={`birim-${profileId}`} className={cn(labelClass, "text-xs")}>
          Birim
        </label>
        <select id={`birim-${profileId}`} name="unit" value={selectedUnit} onChange={(event) => setSelectedUnit(event.target.value)} className={selectClass}>
          <option value="">Birimi yok</option>
          {MEMBER_UNITS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor={`gorev-${profileId}`} className={cn(labelClass, "text-xs")}>
          Görev
        </label>
        <select
          id={`gorev-${profileId}`}
          name="position_title"
          value={currentPosition}
          onChange={(event) => setSelectedPosition(event.target.value)}
          disabled={!selectedUnit}
          className={cn(selectClass, "disabled:opacity-60")}
        >
          {options.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      <Save disabled={!dirty} />
    </form>
  );
}
