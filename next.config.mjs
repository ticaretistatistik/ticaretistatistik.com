/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    // E-posta ekleri için; Vercel bir istekte en fazla 4,5 MB kabul eder (bkz. EMAIL_ATTACHMENTS_MAX_BYTES)
    serverActions: { bodySizeLimit: "4300kb" },
  },
  images: {
    unoptimized: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Geçici vercel.app adresi arama sonuçlarında çıkmasın; asıl alan adı etkilenmez.
  // robots.txt ile engellenmez: bot sayfayı okuyamazsa bu başlığı da göremez.
  async headers() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "ticaretistatistik.vercel.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  // Kaldırılan eski /topluluk sayfalarına gelen bağlantılar güncel karşılıklarına gitsin
  async redirects() {
    return [
      { source: "/topluluk/ekibimiz", destination: "/ekibimiz", permanent: true },
      { source: "/topluluk/etkinliklerimiz", destination: "/etkinlikler", permanent: true },
    ];
  },
};

export default nextConfig;
