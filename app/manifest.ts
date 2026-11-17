import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "İstanbul Ticaret Üniversitesi İstatistik Topluluğu",
    short_name: "İstatistik Ticaret",
    description: "İstatistik ve Veri Bilimi alanında etkinlikler, eğitimler ve projeler düzenleyen öğrenci topluluğu.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f9fc",
    theme_color: "#1f274b",
    icons: [
      { src: "/img/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/img/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/img/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
