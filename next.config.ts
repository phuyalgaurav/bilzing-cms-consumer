import type { NextConfig } from "next";
const mock = process.env.CMS_MOCK_MODE === "true";
if (mock && (process.env.CMS_MOCK_LOCAL !== "1" || process.env.CI || process.env.VERCEL || process.env.NETLIFY)) {
  throw new Error("Mock mode is local only. Use the documented mock commands.");
}
const nextConfig: NextConfig = {
  poweredByHeader: false,
  distDir: mock ? ".next-mock" : ".next",
  turbopack: { root: process.cwd() },
};
export default nextConfig;
