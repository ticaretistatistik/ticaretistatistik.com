import type { Metadata, Viewport } from "next";
import "@/app/globals.css";
import { CookieConsent } from "@/components/analytics/cookie-consent";
import { SiteIntro } from "@/components/brand/site-intro";
import { ThemeProvider } from "@/components/theme-provider";
import { GA_ID } from "@/lib/analytics";
import { fraunces, inter } from "@/lib/fonts";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  // Paylaşım görselleri ve kanonik adresler yayındaki alan adına göre tam adres olsun
  metadataBase: new URL(SITE_URL),
  title: "İstanbul Ticaret Üniversitesi İstatistik Topluluğu",
  description: "İstatistik ve Veri Bilimi alanında etkinlikler, eğitimler ve projeler düzenleyen öğrenci topluluğu.",
  icons: {
    icon: [
      { url: "/img/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    ],
    apple: { url: "/img/apple-touch-icon.png", sizes: "180x180" },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f9fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0c15" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className={`${inter.variable} ${fraunces.variable} font-sans bg-background text-foreground transition-colors duration-300 ease-in-out`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          {/* Tema betiğinden sonra gelmeli: perde ilk karede doğru temada çizilsin */}
          <SiteIntro />
          {children}
          {GA_ID && <CookieConsent gaId={GA_ID} />}
        </ThemeProvider>
      </body>
    </html>
  );
}
