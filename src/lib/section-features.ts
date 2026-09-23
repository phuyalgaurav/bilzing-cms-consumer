import type { Section } from "@/lib/manifest";

export type SectionFeature = { module: string; read?: string; create?: string };

const sectionFeatures: Record<string, SectionFeature> = {
  products: { module: "product_catalog", read: "products" },
  product: { module: "product_catalog", read: "products" },
  product_categories: { module: "product_catalog", read: "product-categories" },
  product_variants: { module: "product_catalog", read: "variants" },
  services: { module: "service_catalog", read: "services" },
  service: { module: "service_catalog", read: "services" },
  service_categories: { module: "service_catalog", read: "service-categories" },
  blog: { module: "blog", read: "posts" },
  notices: { module: "blog", read: "notices" },
  news: { module: "blog", read: "posts" },
  authors: { module: "blog", read: "authors" },
  blog_categories: { module: "blog", read: "categories" },
  team: { module: "team_management", read: "team-members" },
  departments: { module: "team_management", read: "departments" },
  jobs: { module: "team_management", read: "job-postings" },
  careers: { module: "team_management", read: "job-postings" },
  reviews: { module: "reviews", read: "reviews" },
  offers: { module: "offers", read: "offers" },
  memberships: { module: "membership", read: "plans" },
  membership: { module: "membership", read: "plans" },
  membership_plans: { module: "membership", read: "plans" },
  gallery: { module: "gallery", read: "gallery-items" },
  albums: { module: "gallery", read: "albums" },
  gallery_items: { module: "gallery", read: "gallery-items" },
  publications: { module: "document_management", read: "publications" },
  projects: { module: "gallery", read: "projects" },
  portfolio: { module: "gallery", read: "projects" },
  locations: { module: "location_management", read: "locations" },
  location: { module: "location_management", read: "locations" },
  events: { module: "events", read: "events" },
  event: { module: "events", read: "events" },
  faq: { module: "faq", read: "faqs" },
  faq_categories: { module: "faq", read: "faq-categories" },
  rooms: { module: "room_management", read: "rooms" },
  room: { module: "room_management", read: "rooms" },
  room_types: { module: "room_management", read: "room-types" },
  menu: { module: "menu_management", read: "menu-items" },
  menu_sections: { module: "menu_management", read: "menu-sections" },
  menu_items: { module: "menu_management", read: "menu-items" },
  properties: { module: "property_listings", read: "properties" },
  property: { module: "property_listings", read: "properties" },
  booking: { module: "booking", read: "availability" },
  appointments: { module: "booking", read: "availability" },
  availability: { module: "booking", read: "availability" },
  subscriptions: { module: "subscription", read: "plans" },
  subscription_plans: { module: "subscription", read: "plans" },
  admissions: { module: "admissions", read: "programs" },
  programs: { module: "admissions", read: "programs" },
  payments: { module: "payments", read: "payment-methods" },
  payment_methods: { module: "payments", read: "payment-methods" },
  delivery: { module: "delivery", read: "delivery-zones" },
  delivery_zones: { module: "delivery", read: "delivery-zones" },
  social_links: { module: "settings", read: "social-links" },
  business_profile: { module: "settings", read: "business-profile" },
  contact: { module: "contact_management", create: "inquiries" },
  inquiry_form: { module: "contact_management", create: "inquiries" },
  newsletter: { module: "notifications", create: "subscriptions" },
  review_form: { module: "reviews", create: "reviews" },
  membership_form: { module: "membership", create: "memberships" },
  lead_form: { module: "crm", create: "leads" },
  quote_request: { module: "quotation", create: "quote-requests" },
  subscription_form: { module: "subscription", create: "subscriptions" },
  event_registration: { module: "events", create: "registrations" },
  booking_form: { module: "booking", create: "appointments" },
  // The school admission form intentionally owns both the application fields
  // and the programme list shown beside them. Marking both capabilities here
  // prevents the generated feature page from appending a duplicate programme
  // collection below an authored admissions page.
  admission_form: { module: "admissions", read: "programs", create: "applications" },
  property_inquiry: { module: "property_listings", create: "property-inquiries" },
  order_form: { module: "orders", create: "orders" },
  payment_request: { module: "payments", create: "payment-requests" },
};

export function sectionFeature(section: Section) {
  return sectionFeatures[section.type];
}

export function sectionCreateResourceKey(section: Section, hasReadResource: boolean) {
  const configured = sectionFeature(section);
  return configured?.create ?? (!hasReadResource ? section.resource : undefined);
}

export function sectionUsesFeature(section: Section, moduleKey: string, readKey?: string, createKey?: string) {
  const configured = sectionFeature(section);
  const resolvedModule = section.module ?? configured?.module;
  if (resolvedModule !== moduleKey) return false;
  const resolvedRead = configured?.read ?? section.resource;
  const resolvedCreate = configured?.create ?? section.resource;
  return Boolean((readKey && resolvedRead === readKey) || (createKey && resolvedCreate === createKey));
}
