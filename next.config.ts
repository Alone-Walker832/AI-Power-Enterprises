import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const analytics = Boolean(process.env["NEXT_PUBLIC_GA_ID"] ?? process.env["VITE_GA_ID"]);

// The one Supabase project: the dashboard uploads photos to it, and the site shows them from it.
function supabaseOrigin(): URL | null {
  try {
    return new URL(process.env["NEXT_PUBLIC_SUPABASE_URL"] ?? "");
  } catch {
    return null;
  }
}
const supabase = supabaseOrigin();

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}${analytics ? " https://www.googletagmanager.com" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  // Pictures come from the site itself and from this project's storage, nowhere else.
  `img-src 'self' data: blob:${supabase ? ` ${supabase.origin}` : ""}${analytics ? " https://*.google-analytics.com https://*.googletagmanager.com" : ""}`,
  `connect-src 'self'${supabase ? ` ${supabase.origin}` : ""}${analytics ? " https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com" : ""}`,
  "frame-src https://maps.google.com https://www.google.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(supabase?.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-XSS-Protection", value: "0" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Development only: allow opening the dev server by IP, and stop `next dev` editing AGENTS.md.
  allowedDevOrigins: ["127.0.0.1"],
  agentRules: false,
  experimental: { agentUpgrade: false },
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    // Only the public image buckets of this project can be resized by the server.
    remotePatterns: supabase
      ? [
          {
            protocol: supabase.protocol === "http:" ? ("http" as const) : ("https" as const),
            hostname: supabase.hostname,
            port: supabase.port,
            pathname: "/storage/v1/object/public/**",
          },
        ]
      : [],
  },
  turbopack: { root: process.cwd() },
  // The PDF routes read the logo from disk, so it has to travel with them.
  outputFileTracingIncludes: { "/dashboard/**": ["./public/logo.png"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/(sitemap.xml|robots.txt|site.webmanifest)",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
