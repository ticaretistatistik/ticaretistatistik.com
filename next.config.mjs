/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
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
