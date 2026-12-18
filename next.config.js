/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy. Everything the site uses is served from its own
 * origin (fonts are self-hosted by next/font, GSAP and Lenis are bundled).
 * Next.js needs inline scripts for hydration and inline styles for
 * next/image and GSAP; the dev server also needs eval for fast refresh.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

/**
 * Source files kept in public/ but never shown on the page as they are: the
 * raw logo and photo uploads, the original PNG renders (the page uses
 * optimised copies) and the video frames the hero sequence is built from.
 * Requests for them get the 404 page. Nothing is deleted; to publish one,
 * remove its line here.
 */
const unpublished = [
  "/hero-video-frames/:path*",
  // The folder name has a space, which arrives encoded in the request path.
  "/assets/images/Partner%20logos/:path*",
  "/assets/images/title.png",
  "/assets/images/timeline-robot.png",
  "/assets/images/backgrounds/arena-sparks.jpg",
  "/assets/images/bots/bot-chassis.webp",
  "/assets/images/timeline/:file.png",
  "/assets/images/timeline/:file.jpg",
  "/assets/images/timeline/regclose.webp",
  "/assets/logos/logo-black.png",
  "/assets/logos/logo-white.png",
  "/assets/logos/partners-lockup.png",
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  experimental: {
    // Server actions accept 1 MB by default. The University form carries a payment
    // slip photo of up to 4 MB (src/lib/validation/payment-slip.ts), and the form's
    // other fields travel in the same request. Vercel itself stops bodies near 4.5 MB.
    serverActions: { bodySizeLimit: "5mb" },
  },

  images: {
    formats: ["image/avif", "image/webp"],
    // Optimised copies are cached for a month; the source files rarely change.
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Static artwork: browsers keep it a day and may use a stale copy for a
      // week while revalidating. File names are not hashed, so not "immutable".
      {
        source: "/:dir(assets|hero-frames)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },

  async rewrites() {
    return {
      // Checked before files in public/, so these never reach the file.
      beforeFiles: unpublished.map((source) => ({ source, destination: "/404-not-published" })),
    };
  },
};

module.exports = nextConfig;
