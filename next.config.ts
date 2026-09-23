import type { NextConfig } from "next";
const mock = process.env.CMS_MOCK_MODE === "true";
if (mock && (process.env.CMS_MOCK_LOCAL !== "1" || process.env.CI || process.env.VERCEL || process.env.NETLIFY)) {
  throw new Error("Mock mode is local only. Use the documented mock commands.");
}
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Vercel's Next.js adapter reads .next. Keep only local verification builds
  // and the local mock runtime away from a running dev compiler.
  distDir: mock ? ".next-mock" : process.env.VERCEL ? ".next" : process.env.NODE_ENV === "production" ? ".next-build" : ".next",
  turbopack: { root: process.cwd() },
};
export default nextConfig;
