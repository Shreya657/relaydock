import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
 async rewrites() {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
  return [
    {
      source: "/api/:path*",
      destination: `${apiUrl}/api/:path*`,
    },
    {
      source: "/v1/:path*",
      destination: `${apiUrl}/v1/:path*`,
    },
  ];
},
};

export default nextConfig;