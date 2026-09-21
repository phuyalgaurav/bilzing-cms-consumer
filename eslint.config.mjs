import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  // Tenant media may come from customer-configured HTTPS hosts that cannot be
  // enumerated in next/image remotePatterns at build time.
  { rules: { "@next/next/no-img-element": "off" } },
  globalIgnores([".next/**", ".next-build/**", ".next-mock/**", "next-env.d.ts"]),
]);
