"use client";

import { useEffect, useLayoutEffect } from "react";
import "@/app/globals.css";
import { SiteErrorView } from "@/components/errors/site-error";
import { useLogError, type BoundaryError } from "@/components/errors/use-retry";
import { fraunces, inter } from "@/lib/fonts";

const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * En dış hata sınırı: kök layout çöktüğünde onun yerine geçer, bu yüzden <html> ve <body>
 * burada çizilir. Next bu sayfayı tarayıcıda çizer ve yönlendirici çalışmaz; "Tekrar dene"
 * sayfayı baştan yükler. Tema sağlayıcı da olmadığından kayıtlı tema seçimi (next-themes ile
 * aynı anahtar) ilk karede uygulanır.
 */
export default function GlobalError({ error }: { error: BoundaryError; reset: () => void }) {
  useLogError(error);

  useBrowserLayoutEffect(() => {
    let dark = false;
    try {
      const saved = localStorage.getItem("theme");
      dark = saved === "dark" || ((!saved || saved === "system") && matchMedia("(prefers-color-scheme: dark)").matches);
    } catch {
      dark = matchMedia("(prefers-color-scheme: dark)").matches;
    }
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, []);

  return (
    <html lang="tr" suppressHydrationWarning>
      <head>
        <title>Bir hata oluştu · İstatistik Topluluğu</title>
      </head>
      <body className={`${inter.variable} ${fraunces.variable} bg-background font-sans text-foreground`}>
        <SiteErrorView digest={error.digest} onRetry={() => window.location.reload()} standalone />
      </body>
    </html>
  );
}
