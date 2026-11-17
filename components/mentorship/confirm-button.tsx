"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

function Button({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={label} className={cn("disabled:opacity-60", className)}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Sunucu işlemini (isteğe bağlı) onay penceresiyle çalıştıran tek düğmelik form. */
export function ConfirmButton({
  action,
  fields,
  confirm,
  children,
  className,
  label,
}: {
  action: (formData: FormData) => void;
  fields: Record<string, string>;
  confirm?: string;
  children: ReactNode;
  className?: string;
  label?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button className={className} label={label}>
        {children}
      </Button>
    </form>
  );
}
