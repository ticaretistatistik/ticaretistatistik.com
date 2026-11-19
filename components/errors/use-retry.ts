"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";

export type BoundaryError = Error & { digest?: string };

/** Hatayı tarayıcı konsoluna yazar. */
export function useLogError(error: BoundaryError) {
  useEffect(() => {
    console.error(error);
  }, [error]);
}

/**
 * Hata sınırları için ortak davranış: hatayı konsola yazar ve "Tekrar dene" için sunucudaki
 * veriyi yeniden ister. Yalnızca reset() çağrılırsa sunucu bileşeni yeniden çalışmaz; önce
 * router.refresh() gerekir. Kök hata sayfasında (global-error) yönlendirici olmadığından
 * orada kullanılmaz.
 */
export function useRetry(error: BoundaryError, reset: () => void) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useLogError(error);

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return { retry, pending };
}
