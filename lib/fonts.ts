import { Fraunces, Inter } from "next/font/google";

// Kök layout ve en dış hata sayfası (app/global-error.tsx) aynı yazı tiplerini kullanır.
// Türkçe karakterler (ğ, ş, ı, İ) "latin-ext" alt kümesinde yer alır.
export const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter" });
export const fraunces = Fraunces({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
});
