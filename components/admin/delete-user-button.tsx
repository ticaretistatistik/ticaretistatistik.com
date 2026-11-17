"use client";

import { useFormStatus } from "react-dom";
import { Loader2, Trash2, UserX } from "lucide-react";
import { deleteUser } from "@/app/yonetim/actions";

function Submit({ label, invitedOnly }: { label: string; invitedOnly: boolean }) {
  const { pending } = useFormStatus();
  const text = invitedOnly ? `${label} için daveti geri al` : `${label} kullanıcısını sistemden kaldır`;
  const Icon = invitedOnly ? UserX : Trash2;
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={text}
      title={invitedOnly ? "Daveti geri al" : "Kullanıcıyı sistemden kaldır"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-rose-500/10 hover:text-rose-600 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:text-rose-400"
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
    </button>
  );
}

/** Kullanıcıyı (ya da henüz girmemiş bir daveti) onay alarak siler. */
export function DeleteUserButton({ userId, label, invitedOnly }: { userId: string; label: string; invitedOnly: boolean }) {
  const question = invitedOnly
    ? `${label} için davet geri alınsın mı?\n\nBu adresle artık panele giriş yapılamaz.`
    : `${label} sistemden kaldırılsın mı?\n\nHesabı silinir ve panele erişimi hemen kalkar. Yazdığı yazılar ve projeler sitede kalır. Tekrar eklemek için yeniden davet etmen gerekir.`;
  return (
    <form
      action={deleteUser}
      onSubmit={(event) => {
        if (!window.confirm(question)) event.preventDefault();
      }}
    >
      <input type="hidden" name="user_id" value={userId} />
      <Submit label={label} invitedOnly={invitedOnly} />
    </form>
  );
}
