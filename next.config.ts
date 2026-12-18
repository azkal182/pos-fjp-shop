import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },
  images: {
    remotePatterns: [
      // Cloudflare R2 public bucket (pub-*.r2.dev)
      {
        protocol: "https",
        hostname: "*.r2.dev",
      },
      // Custom domain R2
      {
        protocol: "https",
        hostname: "pos-khadzik.banza.my.id",
      },
    ],
  },
};

export default nextConfig;
