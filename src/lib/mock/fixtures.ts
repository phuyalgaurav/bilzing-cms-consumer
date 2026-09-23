import type { Manifest } from "../manifest";
import { publicFeatures } from "../public-features";
import catalog from "./modules.json";

// Edit this file to design a website. These values are deliberately fictional.
export const site = {
  name: "Local demo studio",
  branding: {},
  theme: { primary_color: "#234d42", accent_color: "#b96536" },
  pages: [{ path: "/", title: "Local demo studio", excerpt: "A fictional website for frontend development.", seo: {}, sections: [
    { id: "intro", type: "hero", title: "Make this website your own", body: "A flexible foundation for a clear, confident digital presence.", props: { eyebrow: "Independent digital studio", cta_label: "Start a project", cta_href: "/contact" } },
    { id: "features", type: "feature_grid", title: "Everything you need to move forward", body: "Thoughtful design and practical delivery, without the unnecessary complexity.", props: { presentation: "sequential", items: [
      { title: "Clear strategy", description: "Turn ambitious ideas into a focused plan with momentum.", image: "/mock/feature-1.svg" },
      { title: "Human-centred design", description: "Create experiences that feel simple, useful, and distinctly yours.", image: "/mock/feature-2.svg" },
      { title: "Built to last", description: "A flexible foundation that keeps working as your business grows.", image: "/mock/feature-3.svg" },
    ] } },
    { id: "about-stats", type: "stats", title: "Small team. Meaningful outcomes.", body: "We partner closely with people building what comes next.", props: { items: [
      { value: "8+", label: "Years in practice" }, { value: "120", label: "Projects delivered" }, { value: "42", label: "Partner teams" }, { value: "98%", label: "Would recommend" },
    ] } },
    { id: "team", type: "team", title: "Meet the team", body: "A compact group of designers, strategists, and builders.", props: { items: [
      { name: "Alex Morgan", role: "Creative director", description: "Shapes the big picture and the details that make it matter.", image: "https://i.pravatar.cc/600?img=12" },
      { name: "Sam Lee", role: "Product designer", description: "Makes complex journeys feel clear and natural.", image: "https://i.pravatar.cc/600?img=32" },
      { name: "Jordan Patel", role: "Technical lead", description: "Builds dependable systems behind beautiful interfaces.", image: "https://i.pravatar.cc/600?img=11" },
      { name: "Taylor Kim", role: "Project partner", description: "Keeps collaboration focused, open, and moving.", image: "https://i.pravatar.cc/600?img=47" },
    ] } },
    { id: "testimonials", type: "testimonials", title: "What our partners say", body: "Good work is collaborative work.", props: { items: [
      { author: "Fictional client", role: "Founder, Northstar", comment: "The process was calm, clear, and genuinely thoughtful from day one.", rating: 5 },
      { author: "Fictional client", role: "Director, Fieldwork", comment: "We left with more clarity and a product our customers love to use.", rating: 5 },
      { author: "Fictional client", role: "CEO, Common Ground", comment: "A rare partner who can zoom out for strategy and zoom in for craft.", rating: 5 },
    ] } },
    { id: "partners", type: "logo_cloud", title: "Trusted by teams building better", props: { items: [
      { name: "Google", logo: "https://logo.clearbit.com/google.com" }, { name: "Spotify", logo: "https://logo.clearbit.com/spotify.com" }, { name: "Airbnb", logo: "https://logo.clearbit.com/airbnb.com" }, { name: "Stripe", logo: "https://logo.clearbit.com/stripe.com" }, { name: "Notion", logo: "https://logo.clearbit.com/notion.so" },
    ] } },
    { id: "faq", type: "faq", title: "Frequently asked questions", body: "A few useful answers before we begin.", props: { items: [
      { question: "What kind of projects do you take on?", answer: "We help with brand, product, and web experiences from early direction through launch." },
      { question: "How do we get started?", answer: "Send a note through the contact page. We will reply with a few questions and a suggested next step." },
      { question: "Do you work with existing teams?", answer: "Yes. We regularly join internal teams to add strategy, design, or engineering capacity." },
    ] } },
    { id: "cta", type: "cta", title: "Have something in mind?", body: "Tell us what you are building and where you want to go next.", props: { label: "Start a conversation", href: "/contact" } },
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

const lawMockModules = new Set(["settings", "service_catalog", "team_management", "blog", "contact_management", "location_management", "seo_management"]);
const lawMockRecords: Record<string, Array<Record<string, unknown>>> = {
  "settings/business-profile": [{ slug: "profile", name: "Example Legal Studio", tagline: "A fictional firm for layout review.", email: "contact@example.test", phone: "+1 555 0100", address: "100 Example Street" }],
  "service_catalog/services": [
    { slug: "business-advice", name: "Business advice", description: "A fictional practice description used to review the reading layout.", scope: ["Company matters", "Commercial agreements"], process: ["Initial review", "Written next steps"], related_practitioners: ["alex-rivera"] },
    { slug: "dispute-resolution", name: "Dispute resolution", description: "A fictional overview for reviewing long practice names and summaries.", scope: ["Early assessment", "Resolution planning"], related_practitioners: ["sam-chen"] },
    { slug: "estate-planning", name: "Estate planning", description: "A fictional practice area for testing list rhythm and detail navigation.", related_practitioners: [] },
  ],
  "team_management/team-members": [
    { slug: "alex-rivera", name: "Alex Rivera", role: "Lawyer · fictional profile", bio: "A sample biography for layout testing only.", credentials: ["Sample credential"], jurisdictions: ["Sample jurisdiction"], languages: ["English"] },
    { slug: "sam-chen", name: "Sam Chen", role: "Lawyer · fictional profile", bio: "A second sample biography with enough text to test spacing on smaller screens.", credentials: [], jurisdictions: ["Sample jurisdiction"], languages: ["English", "Nepali"] },
  ],
  "blog/posts": [
    { slug: "preparing-for-a-first-conversation", title: "Preparing for a first conversation", excerpt: "A fictional editorial summary for testing the insight hierarchy." },
    { slug: "working-through-a-complex-decision", title: "Working through a complex decision", excerpt: "Sample copy for a longer article title and preview." },
  ],
  "seo_management/schema": [],
  "settings/social-links": [],
};

export function mockModules() {
  const requested = (process.env.CMS_MOCK_MODULES ?? (process.env.CMS_MOCK_EXPERIENCE === "law_firm" ? [...lawMockModules].join(",") : "all")).split(",").map((key) => key.trim()).filter(Boolean);
  const unknown = requested.filter((key) => key !== "all" && !catalog.some((module) => module.key === key));
  if (unknown.length) throw new Error(`Unknown public mock modules: ${unknown.join(", ")}`);
  return (catalog as Manifest["modules"]).filter((module) => requested.includes("all") || requested.includes(module.key));
}

export function mockManifest(hostname: string): Manifest {
  const modules = mockModules();
  if (process.env.CMS_MOCK_EXPERIENCE === "law_firm") {
    const name = "Example Legal Studio";
    return {
      schema_version: 1, version: 1,
      experience: { id: "law_firm", version: 1, variant: "default", settings: {} },
      site: { tenant_key: "local-mock", name, canonical_domain: hostname, active: true, access: "public" },
      branding: {},
      theme: { primary_color: "#665342", secondary_color: "#1d2422", accent_color: "#bd9f74", background_color: "#f3f0ea", surface_color: "#e8e4dc", text_color: "#1b211f", muted_text_color: "#555b57", content_width: "1280px", heading_font_family: "Georgia" },
      pages: [{ path: "/", title: name, excerpt: "Fictional content for local visual review.", seo: {}, sections: [{ id: "law-mock-hero", type: "hero", title: "Clarity begins with a conversation.", body: "Fictional firm content for layout review. Replace every claim and photograph with approved tenant content.", props: { eyebrow: "Example Legal Studio", cta_label: "Send an enquiry", cta_href: "/contact" } }] }],
      navigation: { main: [{ label: "Home", href: "/" }, { label: "About", href: "/about" }, { label: "Practice areas", href: "/services" }, { label: "People", href: "/team" }, { label: "Insights", href: "/blog" }, { label: "Contact", href: "/contact" }] },
      footer: { text: "A fictional firm for local layout review. No legal services are offered." },
      seo: { title: name, robots: "noindex, nofollow" }, hero: {}, modules,
      features: publicFeatures.filter((feature) => modules.some((module) => module.key === feature.module)),
    };
  }
  return {
    schema_version: 1,
    version: 1,
    experience: { id: "legacy", version: 1, variant: "default", settings: {} },
    site: { tenant_key: "local-mock", name: site.name, canonical_domain: hostname, active: true, access: "public" },
    branding: site.branding, theme: site.theme, pages: site.pages,
    navigation: { main: [{ label: "Home", href: "/" }] },
    footer: { text: "Local mock mode · fictional content · submissions are discarded." },
    seo: { title: site.name, robots: "noindex, nofollow" }, hero: {}, modules,
    features: publicFeatures.filter((feature) => modules.some((module) => module.key === feature.module)),
  };
}

export function mockRecords(moduleKey: string, resourceKey: string) {
  if (process.env.CMS_MOCK_EXPERIENCE === "law_firm") return lawMockRecords[`${moduleKey}/${resourceKey}`] ?? [];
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
