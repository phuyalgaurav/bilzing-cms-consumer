import type { Manifest, Section } from "./manifest";

type RecordData = Record<string, unknown>;
const samples: Record<string, RecordData[]> = {
  services: [
    { title: "Consultation", description: "A focused conversation to understand your goals, answer questions, and work out the next step.", duration: 30 },
    { title: "Planning & preparation", description: "A clear plan, an agreed scope, and the details you need before getting started." },
    { title: "Ongoing support", description: "Practical help after delivery, with room to adapt as your needs change." },
  ],
  products: [
    { name: "Everyday essential", description: "Sample product: an introduction to your core collection.", price: 1200, currency: "NPR" },
    { name: "Signature edition", description: "Sample product: space for materials, dimensions, and what makes this item different.", price: 2400, currency: "NPR" },
    { name: "Complete collection", description: "Sample product: a complementary set, presented together.", price: 3600, currency: "NPR" },
  ],
  "menu-items": [
    { name: "Seasonal bowl", description: "Sample dish with fresh seasonal ingredients.", price: 450, currency: "NPR" },
    { name: "House special", description: "Sample signature dish. Replace with your actual menu and allergens.", price: 650, currency: "NPR" },
    { name: "Freshly brewed coffee", description: "Sample drink, made to order.", price: 220, currency: "NPR" },
  ],
  faqs: [
    { question: "How do I get started?", answer: "Sample answer: use the contact page to tell the team what you need." },
    { question: "Can I request something specific?", answer: "Sample answer: describe your requirements when making an enquiry." },
    { question: "Where can I find more information?", answer: "Sample answer: browse the available pages or contact the team directly." },
  ],
  offers: [{ title: "Your next offer goes here", description: "Sample promotion. Add real dates, eligibility, and terms before publishing an offer." }],
  posts: [
    { title: "Behind the scenes", excerpt: "Sample story: introduce the people, process, and care behind your work." },
    { title: "A useful guide", excerpt: "Sample article: share something practical with your visitors." },
    { title: "What’s coming next", excerpt: "Sample update: a place for your latest news." },
  ],
  "business-profile": [{ name: "A little about us", description: "Sample introduction. Tell visitors what you do, who you help, and what they can expect when they work with you." }],
  "team-members": [{ name: "Meet your team", description: "Sample profile. Add a real team member, their role, and a short introduction." }],
  "gallery-items": [{ title: "A closer look", description: "Sample gallery entry. Add your photography here." }],
  projects: [{ title: "Featured project", description: "Sample project. Explain the brief, the work, and the result." }],
  plans: [
    { name: "Essential", description: "Sample plan for individuals. Replace with real benefits and billing terms." },
    { name: "Professional", description: "Sample plan for growing teams. Describe the additional support and included features." },
    { name: "Custom", description: "Sample plan for tailored requirements. Add your actual eligibility and enquiry process." },
  ],
  events: [{ title: "Meet the team", description: "Sample event. Publish confirmed dates, a venue, and registration details before accepting bookings." }],
  rooms: [{ name: "A space to unwind", description: "Sample room. Add real photography, amenities, rates, and availability." }],
  properties: [{ title: "Featured property", description: "Sample listing. Add verified property details, photographs, and viewing information." }],
};

export function sampleContentEnabled(manifest: Manifest) {
  const hostname = manifest.site.canonical_domain.toLowerCase();
  const demoDomain = (process.env.CMS_DEMO_DOMAIN || "demo.bilzing.com").toLowerCase();
  return process.env.CMS_SAMPLE_CONTENT !== "false" &&
    (hostname.endsWith(`.${demoDomain}`) || hostname.endsWith(".localhost"));
}

export function sampleRecords(manifest: Manifest, resource: string): RecordData[] {
  if (!sampleContentEnabled(manifest)) return [];
  const records = samples[resource];
  // Never fabricate reviews, availability, payment details, or real locations.
  if (!records) return [];
  return records.map((record, index) => ({
    id: `sample-${resource}-${index + 1}`, slug: `sample-${resource}-${index + 1}`, ...record,
  }));
}

export function sampleStarterSection(manifest: Manifest, section: Section): Section | null {
  if (!sampleContentEnabled(manifest) || section.type !== "rich_text") return null;
  if (section.body === "Replace this starter copy with your main services, packages, or areas of expertise.") {
    return { ...section, type: "feature_grid", title: "Support at every step", body: "An example service offering, ready to replace with your own.", props: { items: samples.services } };
  }
  if (section.body === "Share your background, values, experience, and what makes your team different.") {
    return { ...section, title: "Good work starts with understanding", body: "Sample introduction: we start by listening, take time to understand what matters, and keep the next steps clear.\nUse this space to introduce your real story, approach, and team. Replace these example paragraphs when your content is ready." };
  }
  return null;
}
