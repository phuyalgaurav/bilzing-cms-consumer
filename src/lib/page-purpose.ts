import type { ManifestPage } from "@/lib/manifest";
import type { ResolvedPublicFeature } from "@/lib/public-features";

export type PagePurpose = "landing" | "collection" | "detail" | "editorial" | "conversion" | "contact";

const contactSections = new Set(["contact", "inquiry_form", "lead_form", "quote_request"]);
const conversionSections = new Set([
  "admission_form", "booking_form", "event_registration", "membership_form",
  "order_form", "payment_request", "property_inquiry", "review_form", "subscription_form",
]);

export function pagePurpose(path: string, page?: ManifestPage, feature?: ResolvedPublicFeature | null): PagePurpose {
  if (path === "/") return "landing";
  if (feature?.identifier) return "detail";
  const sectionTypes = new Set(page?.sections.map((section) => section.type) ?? []);
  if ([...sectionTypes].some((type) => contactSections.has(type))) return "contact";
  if ([...sectionTypes].some((type) => conversionSections.has(type))) return "conversion";
  if (feature?.create && !feature.read) return "conversion";
  if (feature?.read) return "collection";
  return "editorial";
}
