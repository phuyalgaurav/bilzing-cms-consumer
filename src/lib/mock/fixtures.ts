import type { Manifest } from "../manifest";
import { publicFeatures } from "../public-features";
import catalog from "./modules.json";

// Edit this file to design a website. These values are deliberately fictional.
export const site = {
  name: "Local demo studio",
  branding: {},
  theme: { primary_color: "#234d42", accent_color: "#b96536" },
  pages: [{ path: "/", title: "Local demo studio", excerpt: "A fictional website for frontend development.", seo: {}, sections: [
    { id: "intro", type: "hero", title: "Make this website your own", body: "Local mock mode. All content is fictional; forms are simulated and nothing is sent or saved." },
    { id: "guide", type: "rich_text", title: "Explore the modules", body: "Use the site navigation to browse every enabled module. Edit src/lib/mock/fixtures.ts to change pages, sections, theme, and records." },
  ] }],
} satisfies Pick<Manifest, "branding" | "theme" | "pages"> & { name: string };

// Keys include the module because resources such as plans are not globally unique.
export const records: Record<string, Array<Record<string, unknown>>> = {
  "settings/business-profile": [{ id: "1", name: "Local demo studio", description: "Fictional business profile for local development.", email: "hello@example.test" }],
  "settings/social-links": [],
  "seo_management/redirects": [],
  "seo_management/schema": [],
  "faq/faqs": [{ id: "1", slug: "local-development", question: "Does this need a backend?", answer: "No. This is a fictional fixture served inside the consumer app." }],
  "reviews/reviews": [{ id: "1", author: "Fictional reviewer", rating: 4, comment: "A sample review for testing the layout." }],
  "booking/availability": [{ id: "1", date: "2030-06-15", start_time: "10:00", end_time: "11:00", title: "Sample availability" }],
  "payments/payment-methods": [{ id: "1", name: "Simulated payment method", description: "For layout testing only. No payment is processed." }],
};

export function mockModules() {
  const requested = (process.env.CMS_MOCK_MODULES ?? "all").split(",").map((key) => key.trim()).filter(Boolean);
  const unknown = requested.filter((key) => key !== "all" && !catalog.some((module) => module.key === key));
  if (unknown.length) throw new Error(`Unknown public mock modules: ${unknown.join(", ")}`);
  return (catalog as Manifest["modules"]).filter((module) => requested.includes("all") || requested.includes(module.key));
}

export function mockManifest(hostname: string): Manifest {
  const modules = mockModules();
  return {
    version: 1,
    site: { tenant_key: "local-mock", name: site.name, canonical_domain: hostname, active: true, access: "public" },
    branding: site.branding, theme: site.theme, pages: site.pages,
    navigation: { main: [{ label: "Home", href: "/" }] },
    footer: { text: "Local mock mode · fictional content · submissions are discarded." },
    seo: { title: site.name, robots: "noindex, nofollow" }, hero: {}, modules,
    features: publicFeatures.filter((feature) => modules.some((module) => module.key === feature.module)),
  };
}

export function mockRecords(moduleKey: string, resourceKey: string) {
  const configured = records[`${moduleKey}/${resourceKey}`];
  if (configured) return configured;
  // Every public collection has useful list/detail fixtures out of the box.
  return [1, 2, 3].map((id) => ({
    id: String(id), slug: `sample-${resourceKey}-${id}`,
    name: `Sample ${resourceKey.replaceAll("-", " ")} ${id}`,
    title: `Sample ${resourceKey.replaceAll("-", " ")} ${id}`,
    description: "Fictional content for local layout and interaction testing. Edit this record in src/lib/mock/fixtures.ts.",
    body: "Sample detail content. Replace this with the content needed for your design.",
    price: 1200 * id, currency: "NPR",
  }));
}
