import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/webhooks/stripe": ["./public/logo.jpg", "./assets/fonts/NotoSans-Regular.ttf", "./assets/fonts/NotoSans-Bold.ttf"],
    "/owner/reports/export": ["./public/logo.jpg", "./assets/fonts/NotoSans-Regular.ttf", "./assets/fonts/NotoSans-Bold.ttf"],
    "/owner/orders/[id]/invoice": ["./public/logo.jpg", "./assets/fonts/NotoSans-Regular.ttf", "./assets/fonts/NotoSans-Bold.ttf"],
  },
  async headers() {
    return [
      {
        source: "/favicon.ico",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
