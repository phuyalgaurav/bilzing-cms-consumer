import type { NextConfig } from "next";
const mock = process.env.CMS_MOCK_MODE === "true";
if (mock && (process.env.CMS_MOCK_LOCAL !== "1" || process.env.CI || process.env.VERCEL || process.env.NETLIFY)) {
  throw new Error("Mock mode is local only. Use the documented mock commands.");
}
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // A production verification build may run while `npm run local` keeps the
  // shared runtime open. Never let it overwrite the active dev compiler state.
  distDir: mock ? ".next-mock" : process.env.NODE_ENV === "production" ? ".next-build" : ".next",
  turbopack: { root: process.cwd() },
};
export default nextConfig;
