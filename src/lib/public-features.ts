import type { Manifest, Resource } from "@/lib/manifest";

export type PublicFeature = {
  path: string;
  module: string;
  read?: string;
  create?: string;
  title: string;
  description: string;
  detail?: boolean;
  relatedOptions?: Record<string, { module: string; resource: string }>;
  submitLabel?: string;
  enabled?: boolean;
  available?: boolean;
  readAvailable?: boolean;
  createAvailable?: boolean;
  showRead?: boolean;
  showCreate?: boolean;
  showInNavigation?: boolean;
  navigationLabel?: string;
};

export type ResolvedPublicFeature = PublicFeature & { identifier?: string };

// These are stable presentation routes, not tenant content. A route only exists
// when Django includes its public capability in the tenant manifest. An
// explicitly authored CMS page at the same path always wins in the page route.
export const publicFeatures: PublicFeature[] = [
  { path: "/about", module: "settings", read: "business-profile", title: "About", description: "Business information and contact details." },
  { path: "/contact", module: "contact_management", create: "inquiries", title: "Contact us", description: "Send a message to the team.", submitLabel: "Send message" },
  { path: "/newsletter", module: "notifications", create: "subscriptions", title: "Newsletter", description: "Choose how you would like to receive updates.", submitLabel: "Subscribe" },
  { path: "/blog", module: "blog", read: "posts", title: "Blog and news", description: "Stories, updates and useful information.", detail: true },
  { path: "/blog/authors", module: "blog", read: "authors", title: "Authors", description: "Meet the people behind the stories." },
  { path: "/blog/categories", module: "blog", read: "categories", title: "Topics", description: "Browse news and articles by topic." },
  { path: "/team", module: "team_management", read: "team-members", title: "Our team", description: "Meet the people who make the work possible.", detail: true },
  { path: "/team/departments", module: "team_management", read: "departments", title: "Departments", description: "Explore the teams across the organisation." },
  { path: "/careers", module: "team_management", read: "job-postings", title: "Careers", description: "Current opportunities to join the team.", detail: true },
  { path: "/services", module: "service_catalog", read: "services", title: "Services", description: "Explore the services currently available.", detail: true },
  { path: "/services/categories", module: "service_catalog", read: "service-categories", title: "Service categories", description: "Browse services by category." },
  { path: "/products", module: "product_catalog", read: "products", title: "Products", description: "Browse the current product collection.", detail: true },
  { path: "/products/categories", module: "product_catalog", read: "product-categories", title: "Product categories", description: "Browse products by category." },
  { path: "/products/variants", module: "product_catalog", read: "variants", title: "Product options", description: "Available product variants and options." },
  { path: "/checkout", module: "orders", create: "orders", title: "Place an order", description: "Send an order request securely.", submitLabel: "Place order", relatedOptions: { items: { module: "product_catalog", resource: "products" } } },
  { path: "/payment", module: "payments", read: "payment-methods", create: "payment-requests", title: "Payments", description: "View accepted payment methods or submit a payment request.", submitLabel: "Submit payment request" },
  { path: "/delivery", module: "delivery", read: "delivery-zones", title: "Delivery", description: "Available delivery areas, charges and options." },
  { path: "/book", module: "booking", read: "availability", create: "appointments", title: "Book an appointment", description: "Review availability and request a suitable time.", submitLabel: "Request appointment", relatedOptions: { service: { module: "service_catalog", resource: "services" } } },
  { path: "/reviews", module: "reviews", read: "reviews", create: "reviews", title: "Reviews", description: "Read customer experiences or share your own.", submitLabel: "Submit review", relatedOptions: { service: { module: "service_catalog", resource: "services" } } },
  { path: "/offers", module: "offers", read: "offers", title: "Offers", description: "Current promotions, packages and limited-time offers.", detail: true },
  { path: "/memberships", module: "membership", read: "plans", create: "memberships", title: "Memberships", description: "Compare membership plans and apply to join.", detail: true, submitLabel: "Apply for membership", relatedOptions: { plan: { module: "membership", resource: "plans" } } },
  { path: "/gallery", module: "gallery", read: "gallery-items", title: "Gallery", description: "A visual collection of recent work and moments.", detail: true },
  { path: "/gallery/albums", module: "gallery", read: "albums", title: "Albums", description: "Browse curated image and media collections.", detail: true },
  { path: "/portfolio", module: "gallery", read: "projects", title: "Portfolio", description: "Selected projects, work and case studies.", detail: true },
  { path: "/locations", module: "location_management", read: "locations", title: "Locations", description: "Find branches, opening hours and visitor information.", detail: true },
  { path: "/sales-enquiry", module: "crm", create: "leads", title: "Talk to sales", description: "Tell the team what you need and how to reach you.", submitLabel: "Send enquiry" },
  { path: "/request-a-quote", module: "quotation", create: "quote-requests", title: "Request a quote", description: "Share your requirements for a tailored quotation.", submitLabel: "Request quote" },
  { path: "/subscriptions", module: "subscription", read: "plans", create: "subscriptions", title: "Subscriptions", description: "Compare recurring plans and start a subscription.", detail: true, submitLabel: "Start subscription", relatedOptions: { plan: { module: "subscription", resource: "plans" } } },
  { path: "/events", module: "events", read: "events", create: "registrations", title: "Events", description: "Explore upcoming events and register your place.", detail: true, submitLabel: "Register", relatedOptions: { event: { module: "events", resource: "events" } } },
  { path: "/faqs", module: "faq", read: "faqs", title: "Frequently asked questions", description: "Clear answers to common questions." },
  { path: "/faqs/categories", module: "faq", read: "faq-categories", title: "FAQ categories", description: "Browse questions by topic." },
  { path: "/rooms", module: "room_management", read: "rooms", title: "Rooms", description: "Explore available rooms, features and capacity.", detail: true },
  { path: "/rooms/types", module: "room_management", read: "room-types", title: "Room types", description: "Compare room categories and facilities.", detail: true },
  { path: "/admissions", module: "admissions", read: "programs", create: "applications", title: "Admissions", description: "Explore programmes and submit an application.", detail: true, submitLabel: "Submit application", relatedOptions: { program: { module: "admissions", resource: "programs" } } },
  { path: "/menu", module: "menu_management", read: "menu-items", title: "Menu", description: "Browse currently available dishes and items.", detail: true },
  { path: "/menu/sections", module: "menu_management", read: "menu-sections", title: "Menu sections", description: "Browse the menu by section." },
  { path: "/properties", module: "property_listings", read: "properties", create: "property-inquiries", title: "Properties", description: "Explore available properties and request more information.", detail: true, submitLabel: "Ask about a property", relatedOptions: { property: { module: "property_listings", resource: "properties" } } },
];

export function manifestResource(manifest: Manifest, moduleKey: string, resourceKey: string, capability: "read" | "create"): Resource | null {
  const resource = manifest.modules.find((module) => module.key === moduleKey)?.resources.find((item) => item.key === resourceKey);
  if (!resource) return null;
  return capability === "read" ? (resource.public_read ? resource : null) : (resource.public_create ? resource : null);
}

export function featureEnabled(manifest: Manifest, feature: PublicFeature) {
  if (feature.enabled === false) return false;
  return Boolean(
    (feature.read && manifestResource(manifest, feature.module, feature.read, "read"))
    || (feature.create && manifestResource(manifest, feature.module, feature.create, "create")),
  );
}

export function manifestFeatures(manifest: Manifest) {
  return Array.isArray(manifest.features) ? manifest.features : publicFeatures;
}

export function resolvePublicFeature(manifest: Manifest, pathname: string): ResolvedPublicFeature | null {
  const normalized = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  const features = manifestFeatures(manifest);
  const exact = features.find((feature) => feature.path === normalized && featureEnabled(manifest, feature));
  if (exact) return exact;
  for (const feature of features) {
    if (!feature.detail || feature.showRead === false || !featureEnabled(manifest, feature)) continue;
    const prefix = `${feature.path}/`;
    if (normalized.startsWith(prefix)) {
      const identifier = decodeURIComponent(normalized.slice(prefix.length));
      if (identifier && !identifier.includes("/")) return { ...feature, identifier };
    }
  }
  return null;
}

export function featureDetailHref(manifest: Manifest, moduleKey: string, resourceKey: string, record: Record<string, unknown>) {
  const feature = manifestFeatures(manifest).find((item) => item.module === moduleKey && item.read === resourceKey && item.detail && item.enabled !== false && item.showRead !== false);
  const identifier = String(record.slug ?? record.id ?? "").trim();
  return feature && identifier ? `${feature.path}/${encodeURIComponent(identifier)}` : "";
}

export function siblingFeatures(manifest: Manifest, moduleKey: string) {
  return manifestFeatures(manifest).filter((feature) => feature.module === moduleKey && featureEnabled(manifest, feature));
}
