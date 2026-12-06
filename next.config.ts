import type { NextConfig } from "next";

const immutableArtwork = [
  "/assets/opening/receiver-opening-bg-v4.webp",
  "/assets/opening/receiver-opening-tada-v5-hd.webp",
  "/assets/sender/sender-welcome-bg-v2.webp",
  "/assets/sender/sender-welcome-girl-v3-hd.webp",
  "/assets/blow-candles/flame-sprite-v2.webp",
  "/assets/rps/tada-card-back-v2.webp",
  "/assets/rps/tada-card-win-v2.webp",
  "/assets/rps/tada-card-draw-v2.webp",
  "/assets/rps/tada-card-lose-v2.webp",
  "/assets/gift/gift-preopen-hero-v2.webp",
  "/assets/gift/tada-gift-receipt-hero-v2.webp",
  "/assets/gift/tada-gift-reveal-complete-v3.webp",
  "/assets/gift/gift-ending-heading-ornaments-blue-v1.webp",
  "/assets/gift/gift-ending-footer-blue-v1.webp",
  "/assets/tada/tada-companion-guide-v2.webp",
  "/assets/demo/portfolio-scrapbook-v2.webp",
  "/assets/demo/portfolio-portrait-v2.webp",
];

const nextConfig: NextConfig = {
  agentRules: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=(), payment=(), usb=()" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      {
        source: "/models/portrait/u2netp-v1/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/vendor/onnxruntime-1.30.0/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/workers/portrait-v1.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/find-gift/find-gift-room-v2.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/find-gift/find-gift-room-thumb-v2.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/blow-candles/blow-candles-preview-v2.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/assets/blow-candles/blow-candles-preview-thumb-v2.avif",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      ...immutableArtwork.map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      })),
    ];
  },
};

export default nextConfig;
