import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/** CDN：将静态资源前缀指到 CDN 域名，例如 https://cdn.example.com */
const assetPrefix =
  process.env.ASSET_PREFIX?.trim() ||
  process.env.NEXT_PUBLIC_ASSET_PREFIX?.trim() ||
  undefined;

/** 批量上传多图时，总大小会超过单张上限，需提高整包请求体限制 */
const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  ...(assetPrefix ? { assetPrefix } : {}),
  experimental: {
    serverActions: {
      bodySizeLimit: "128mb",
    },
    proxyClientMaxBodySize: "128mb",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
      {
        source: "/uploads/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/patterns/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
