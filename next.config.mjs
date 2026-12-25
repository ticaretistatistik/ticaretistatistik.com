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
  // Kaldırılan eski /topluluk sayfalarına gelen bağlantılar güncel karşılıklarına gitsin
  async redirects() {
    return [
      { source: "/topluluk/ekibimiz", destination: "/ekibimiz", permanent: true },
      { source: "/topluluk/etkinliklerimiz", destination: "/etkinlikler", permanent: true },
    ];
  },
};

export default nextConfig;
