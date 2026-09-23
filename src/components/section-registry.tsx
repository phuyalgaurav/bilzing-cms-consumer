import Image from "next/image";
import { SampleNotice } from "./sample-notice";
import { sampleRecords, sampleStarterSection } from "@/lib/sample-content";
import Link from "next/link";
import { HeroFrame } from "@/components/hero-frame";
import { PublicForm } from "@/components/public-form";
import { SafeCmsImage } from "@/components/safe-cms-image";
import { CountUp } from "@/components/count-up";
import { SequentialFeatures } from "@/components/sequential-features";
import type { Manifest, Resource, Section } from "@/lib/manifest";
import { findCreateResource, findResource, publicRecords } from "@/lib/manifest";
import { featureDetailHref, manifestFeatures } from "@/lib/public-features";
import { compileHeroSource } from "@/lib/compile-hero.server";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { sectionCreateResourceKey, sectionFeature } from "@/lib/section-features";
import { SchoolAdmissionsContactPrompt, SchoolProgrammesIndex, schoolAdmissionsContactPath } from "@/experiences/school/programmes";
import { schoolAdmissionsJourneyItem, schoolApplicationChoices } from "@/experiences/school/admissions";
import { SchoolNoticesIndex, SchoolPublicationsIndex } from "@/experiences/school/notices-publications";
import { SchoolGalleryCollection, SchoolNewsCollection, SchoolStaffCollection } from "@/experiences/school/community";
import { isSchoolDemoPlaceholder } from "@/experiences/school/page-kind";

export { sectionUsesFeature } from "@/lib/section-features";

type RecordValue = Record<string, unknown>;

function text(value: unknown) { return typeof value === "string" ? value : ""; }
function numeric(value: unknown) { return typeof value === "number" || (typeof value === "string" && value.trim() && !Number.isNaN(Number(value))) ? Number(value) : null; }
function recordTitle(record: RecordValue) { return text(record.title) || text(record.name) || text(record.question) || text(record.author) || text(record.slug) || "Untitled"; }
function recordBody(record: RecordValue) { return text(record.excerpt) || text(record.description) || text(record.comment) || text(record.answer) || text(record.body); }
function items(section: Section) { return Array.isArray(section.props?.items) ? section.props.items.filter((item): item is RecordValue => Boolean(item) && typeof item === "object") : []; }
function safeHref(value: unknown) { const href = text(value); return href.startsWith("/") || href.startsWith("https://") ? href : ""; }
function money(record: RecordValue) {
  const value = numeric(record.price) ?? numeric(record.amount) ?? numeric(record.rate);
  if (value === null) return "";
  const currency = text(record.currency) || "USD";
  try { return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(value); }
  catch { return `${currency} ${value.toLocaleString()}`; }
}
function readableDate(value: unknown) {
  const raw = text(value);
  if (!raw) return "";
  const date = new Date(raw);
  return Number.isNaN(date.valueOf()) ? raw : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}
function metadata(record: RecordValue, resourceKey?: string) {
  const duration = numeric(record.duration);
  const capacity = numeric(record.capacity);
  const pricedResources = new Set(["products", "menu-items", "plans", "rooms", "properties"]);
  const candidates = [resourceKey && pricedResources.has(resourceKey) ? money(record) : "", text(record.role), text(record.category), readableDate(record.date || record.published_at), text(record.location), text(record.address), duration !== null ? `${duration} min` : "", capacity !== null ? `${capacity} places` : ""];
  return candidates.filter(Boolean).slice(0, 3);
}

function CmsImage({ manifest, record, alt, priority = false }: { manifest: Manifest; record: RecordValue; alt: string; priority?: boolean }) {
  const media = resolveMedia(manifest, record, alt);
  if (!media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw");
  return <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} priority={priority || presentation.priority} objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} className={`media-wrap ${presentation.className}`.trim()} placeholderClassName={`media-placeholder ${presentation.className}`.trim()} />;
}

function chapterLabel(section: Section) {
  const labels: Record<string, string> = { feature_grid: "Why us", team: "The team", testimonials: "Proof", stats: "At a glance", about_stats: "About us", metrics: "At a glance", logo_cloud: "Trusted by", partners: "Trusted by", clients: "Trusted by", trusted_by: "Trusted by", faq: "Good to know", cta: "Get started" };
  return labels[section.type] ?? "Our approach";
}

function SectionHeading({ section, eyebrow, centered = false }: { section: Section; eyebrow?: string; centered?: boolean }) {
  return <div className={`section-heading ${centered ? "section-heading-centered" : ""}`.trim()}><p className="chapter-label">{eyebrow ?? chapterLabel(section)}</p><h2>{section.title}</h2>{section.body ? <p className="section-lede">{section.body}</p> : null}</div>;
}

function FeatureIcon({ index, label }: { index: number; label: string }) {
  const paths = ["M12 3v18M3 12h18", "M5 12h14M12 5l7 7-7 7", "M12 3l2.8 5.7L21 9.6l-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z", "M4 5h16v14H4zM8 9h8M8 13h5"];
  return <span className="feature-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[index % paths.length]} /></svg><span className="sr-only">{label}</span></span>;
}

async function ConfiguredCards({ manifest, section }: { manifest: Manifest; section: Section }) {
  const featureLike = section.type === "feature_grid";
  const teamLike = section.type === "team";
  const sequential = featureLike && section.props?.presentation === "sequential";
  let cardItems = items(section);
  const locale = manifest.experience?.settings?.locale;
  const hasApplicationStep = manifest.experience?.id === "school"
    && cardItems.some((item) => schoolAdmissionsJourneyItem(item, false, "", locale) !== item);
  if (hasApplicationStep) {
    const programsEnabled = findResource(manifest, "admissions", "programs");
    const applicationsEnabled = findCreateResource(manifest, "admissions", "applications");
    const programRecords = programsEnabled && applicationsEnabled
      ? await publicRecords(manifest, "admissions", "programs").then((value) => value as RecordValue[]).catch(() => [])
      : [];
    const hasOpenIntake = schoolApplicationChoices(programRecords).length > 0;
    const contactPath = schoolAdmissionsContactPath(manifest);
    cardItems = cardItems.map((item) => schoolAdmissionsJourneyItem(item, hasOpenIntake, contactPath, locale));
  }
  if (sequential) return <section className="section configured-section features-section"><SequentialFeatures title={section.title ?? "Why us"} body={section.body} items={cardItems.map((item) => ({ title: recordTitle(item), description: recordBody(item), image: safeHref(item.image) }))} /></section>;
  return <section className={`section configured-section ${featureLike ? "features-section" : ""} ${teamLike ? "team-section" : ""}`.trim()}><SectionHeading section={section} centered={featureLike || teamLike} /><div className="editorial-grid">{cardItems.map((item, index) => { const linkHref = safeHref(item.href); return <article className="editorial-card" key={text(item.id) || text(item.title) || index}>{featureLike ? <FeatureIcon index={index} label={recordTitle(item)} /> : <CmsImage manifest={manifest} record={item} alt={recordTitle(item)} />}<div className="card-copy"><p className="item-index">{featureLike ? "" : String(index + 1).padStart(2, "0")}</p><h3>{recordTitle(item)}</h3>{recordBody(item) ? <p>{recordBody(item)}</p> : null}{linkHref ? <Link className="text-link" href={linkHref}>{text(item.link_label) || "Learn more"} <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</div></section>;
}

function StatsSection({ section }: { section: Section }) {
  return <section className="section stats-section"><SectionHeading section={section} /><div className="stats-grid">{items(section).map((item, index) => <div className="stat-block" key={text(item.id) || text(item.label) || index}><strong><CountUp value={text(item.value) || text(item.number) || "—"} /></strong><span>{text(item.label) || text(item.title)}</span></div>)}</div></section>;
}

function LogoCloud({ section }: { section: Section }) {
  return <section className="section logo-cloud"><SectionHeading section={section} centered /><div className="logo-row">{items(section).map((item, index) => <span className="logo-item" key={text(item.id) || text(item.name) || index}>{text(item.logo) ? <Image src={text(item.logo)} alt={text(item.name) || text(item.title) || "Partner logo"} width={140} height={40} unoptimized /> : text(item.name) || text(item.title) || text(item.label)}</span>)}</div></section>;
}

function HeroSection({ manifest, section }: { manifest: Manifest; section: Section }) {
  const props = section.props ?? {};
  if (section.type === "custom_hero") {
    const source = text(props.source);
    const compiledSource = compileHeroSource(source);
    return <HeroFrame context={{ site: manifest.site, theme: manifest.theme, branding: manifest.branding, hero: manifest.hero, media: manifest.media, media_presets: manifest.media_presets, navigation: manifest.navigation, modules: manifest.modules, pages: manifest.pages, features: manifest.features, experience: manifest.experience }} src={section.bundleUrl} source={source} compiledSource={compiledSource} height={typeof props.height === "number" ? props.height : 520} title={section.title} body={section.body} eyebrow={text(props.eyebrow)} />;
  }
  const href = safeHref(props.cta_href);
  const ctaLabel = text(props.cta_label);
  const secondaryHref = safeHref(props.secondary_href);
  const secondaryLabel = text(props.secondary_label);
  const image = resolveMedia(manifest, props, text(props.image_alt));
  const presentation = mediaPresentation(image, "(max-width: 800px) 100vw, 50vw");
  if (!section.title && !section.body && !image.src && !(href && ctaLabel)) return null;
  return <section className={`hero hero-${section.variant ?? "split"} ${image.src ? "hero-with-image" : "hero-without-image"}`}>
    <div className="hero-copy"><div className="hero-index" aria-hidden="true">01 <span /> {manifest.site.name}</div>{text(props.eyebrow) ? <p className="eyebrow">{text(props.eyebrow)}</p> : null}{section.title ? <h1>{section.title}</h1> : null}{section.body ? <p className="hero-lede">{section.body}</p> : null}{href && ctaLabel || secondaryHref && secondaryLabel ? <div className="hero-actions">{href && ctaLabel ? <Link className="button-primary" href={href} data-bilzing-conversion={text(props.conversion) || "hero-cta"}>{ctaLabel}<span aria-hidden="true">↗</span></Link> : null}{secondaryHref && secondaryLabel ? <Link className="button-secondary" href={secondaryHref}>{secondaryLabel}</Link> : null}</div> : null}</div>
    {image.src ? <div className="hero-visual"><SafeCmsImage src={image.src} alt={image.alt} sizes={presentation.sizes} priority objectPosition={presentation.objectPosition} mediaId={image.assetId} placeholderColor={image.dominantColor} className={`hero-media ${presentation.className}`.trim()} placeholderClassName={`hero-media media-placeholder ${presentation.className}`.trim()} /><span className="hero-visual-caption">{image.caption || image.credit || text(props.image_caption) || "A closer look"}</span></div> : null}
  </section>;
}

function StandaloneImageSection({ manifest, section }: { manifest: Manifest; section: Section }) {
  const media = resolveMedia(manifest, section.props ?? {}, section.title || "");
  if (!media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 900px) 100vw, 1200px");
  return <section className="section media-section">{section.title ? <div className="section-heading"><h2>{section.title}</h2></div> : null}<figure className="media-figure"><SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} priority={presentation.priority} objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} className={`standalone-media ${presentation.className}`.trim()} placeholderClassName={`standalone-media media-placeholder ${presentation.className}`.trim()} />{media.caption || media.credit || section.body ? <figcaption>{media.caption || media.credit || section.body}</figcaption> : null}</figure></section>;
}

function Rating({ value }: { value: number }) {
  return <span className="rating" aria-label={`${value} out of 5 stars`}>{"★★★★★".slice(0, Math.max(0, Math.min(5, Math.round(value))))}</span>;
}

function ResourceCollection({ manifest, records, resource, moduleKey, heading, body, relatedRecords = [] }: { manifest: Manifest; records: RecordValue[]; resource: Resource; moduleKey: string; heading: string; body?: string; relatedRecords?: RecordValue[] }) {
  if (manifest.experience?.id === "school" && (resource.key === "notices" || resource.key === "publications")) {
    const sourceFeature = manifestFeatures(manifest).find((item) => item.module === moduleKey && item.read === resource.key);
    const feature = {
      ...(sourceFeature ?? { path: "/", module: moduleKey, read: resource.key, title: heading, description: body ?? "" }),
      title: heading,
      description: body ?? sourceFeature?.description ?? "",
    };
    return resource.key === "notices"
      ? <SchoolNoticesIndex manifest={manifest} feature={feature} records={records} embedded />
      : <SchoolPublicationsIndex manifest={manifest} feature={feature} records={records} embedded />;
  }
  if (manifest.experience?.id === "school" && resource.key === "programs") {
    return <SchoolProgrammesIndex manifest={manifest} records={records} heading={heading} description={body} showContactPrompt={false} />;
  }
  if (manifest.experience?.id === "school" && resource.key === "team-members") {
    const sourceFeature = manifestFeatures(manifest).find((item) => item.module === moduleKey && item.read === resource.key);
    const feature = { ...(sourceFeature ?? { path: "/team", module: moduleKey, read: resource.key, title: heading, description: body ?? "" }), title: heading, description: body ?? sourceFeature?.description ?? "" };
    return <SchoolStaffCollection manifest={manifest} feature={feature} records={records} departments={relatedRecords} />;
  }
  if (manifest.experience?.id === "school" && moduleKey === "blog" && resource.key === "posts") {
    const sourceFeature = manifestFeatures(manifest).find((item) => item.module === moduleKey && item.read === resource.key);
    const feature = { ...(sourceFeature ?? { path: "/news", module: moduleKey, read: resource.key, title: heading, description: body ?? "" }), title: heading, description: body ?? sourceFeature?.description ?? "" };
    return <SchoolNewsCollection manifest={manifest} feature={feature} records={records} heading={heading} description={body} embedded />;
  }
  if (manifest.experience?.id === "school" && moduleKey === "gallery" && resource.key === "gallery-items") {
    const sourceFeature = manifestFeatures(manifest).find((item) => item.module === moduleKey && item.read === resource.key);
    const feature = { ...(sourceFeature ?? { path: "/gallery", module: moduleKey, read: resource.key, title: heading, description: body ?? "" }), title: heading, description: body ?? sourceFeature?.description ?? "" };
    return <SchoolGalleryCollection manifest={manifest} feature={feature} records={records} albums={relatedRecords} heading={heading} description={body} embedded />;
  }
  if (manifest.experience?.id === "law_firm" && resource.key === "services") {
    return <section className="section law-practices"><div className="section-heading"><p className="chapter-label">Areas of practice</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="law-practice-list">{records.slice(0, 12).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); return <article key={text(record.slug) || text(record.id) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}</div>{href ? <Link className="text-link" href={href}>View practice <span aria-hidden="true">↗</span></Link> : null}</article>; })}</div></section>;
  }
  if (manifest.experience?.id === "law_firm" && resource.key === "team-members") {
    return <section className="section law-people"><div className="section-heading"><p className="chapter-label">The people</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="editorial-grid">{records.slice(0, 12).map((record, index) => <article className="editorial-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><p className="item-index">{text(record.role) || "Counsel"}</p><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}</div></article>)}</div></section>;
  }
  if (manifest.experience?.id === "clinic" && resource.key === "services") {
    return <section className="section clinic-services"><div className="section-heading"><p className="chapter-label">Care, clearly explained</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="clinic-service-list">{records.slice(0, 12).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const details = [text(record.category), text(record.duration) ? `${text(record.duration)} min` : "", text(record.preparation)].filter(Boolean).slice(0, 2); return <article key={text(record.slug) || text(record.id) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{details.length ? <ul className="record-meta">{details.map((item) => <li key={item}>{item}</li>)}</ul> : null}</div>{href ? <Link className="text-link" href={href}>Service details <span aria-hidden="true">↗</span></Link> : null}</article>; })}</div></section>;
  }
  if (manifest.experience?.id === "clinic" && resource.key === "team-members") {
    return <section className="section clinic-clinicians"><div className="section-heading"><p className="chapter-label">Meet your care team</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="editorial-grid">{records.slice(0, 12).map((record, index) => <article className="editorial-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><p className="item-index">{text(record.role) || "Clinician"}</p><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{text(record.languages) ? <p className="record-meta">{text(record.languages)}</p> : null}</div></article>)}</div></section>;
  }
  if (manifest.experience?.id === "hotel" && ["rooms", "room-types"].includes(resource.key)) {
    return <section className="section hotel-rooms"><div className="section-heading"><p className="chapter-label">Stay your way</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="hotel-room-grid">{records.slice(0, 12).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const details = [text(record.room_type) || text(record.category), text(record.capacity) ? `${text(record.capacity)} guests` : "", money(record)].filter(Boolean).slice(0, 3); return <article className="hotel-room-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h3>{recordTitle(record)}</h3>{details.length ? <ul className="record-meta">{details.map((item) => <li key={item}>{item}</li>)}</ul> : null}{recordBody(record) ? <p>{recordBody(record)}</p> : null}{href ? <Link className="text-link" href={href}>Explore the room <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</div></section>;
  }
  if (manifest.experience?.id === "restaurant" && ["menu-items", "menu-sections"].includes(resource.key)) {
    return <section className="section restaurant-menu"><div className="section-heading"><p className="chapter-label">From the menu</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="restaurant-menu-list">{records.slice(0, 24).map((record, index) => <article key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><div className="restaurant-item-heading"><h3>{recordTitle(record)}</h3>{money(record) ? <strong>{money(record)}</strong> : null}</div>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{text(record.dietary_tags) ? <p className="record-meta">{text(record.dietary_tags)}</p> : null}</div></article>)}</div></section>;
  }
  if (manifest.experience?.id === "retail" && ["products", "product-categories"].includes(resource.key)) {
    return <section className="section retail-products"><div className="section-heading"><p className="chapter-label">The collection</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="retail-product-grid">{records.slice(0, 24).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const stock = text(record.operational_status) || text(record.stock_status); return <article className="retail-product-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><div className="retail-product-heading"><h3>{recordTitle(record)}</h3>{money(record) ? <strong>{money(record)}</strong> : null}</div>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{stock ? <p className="record-meta">{stock}</p> : null}{href ? <Link className="text-link" href={href}>View product <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</div></section>;
  }
  if (manifest.experience?.id === "services" && resource.key === "services") {
    return <section className="section service-catalog"><div className="section-heading"><p className="chapter-label">Choose your next step</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="service-catalog-list">{records.slice(0, 18).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const details = [text(record.duration) ? `${text(record.duration)} min` : "", money(record), text(record.category)].filter(Boolean).slice(0, 3); return <article key={text(record.slug) || text(record.id) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{details.length ? <ul className="record-meta">{details.map((item) => <li key={item}>{item}</li>)}</ul> : null}</div>{href ? <Link className="button-secondary" href={href}>See options <span aria-hidden="true">↗</span></Link> : null}</article>; })}</div></section>;
  }
  if (manifest.experience?.id === "real_estate" && resource.key === "properties") {
    return <section className="section property-discovery"><div className="section-heading"><p className="chapter-label">Find your place</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="property-grid">{records.slice(0, 24).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const details = [text(record.listing_type), money(record), text(record.area_sq_m) ? `${text(record.area_sq_m)} m²` : "", text(record.bedrooms) ? `${text(record.bedrooms)} bedrooms` : ""].filter(Boolean).slice(0, 3); return <article className="property-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h3>{recordTitle(record)}</h3>{details.length ? <ul className="record-meta">{details.map((item) => <li key={item}>{item}</li>)}</ul> : null}{text(record.address) ? <p>{text(record.address)}</p> : null}{href ? <Link className="text-link" href={href}>View listing <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</div></section>;
  }
  if (manifest.experience?.id === "portfolio" && resource.key === "projects") {
    return <section className="section portfolio-work"><div className="section-heading"><p className="chapter-label">Selected work</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="portfolio-work-grid">{records.slice(0, 18).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const meta = [text(record.client), text(record.category), text(record.year)].filter(Boolean).slice(0, 2); return <article className="portfolio-work-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h3>{recordTitle(record)}</h3>{meta.length ? <ul className="record-meta">{meta.map((item) => <li key={item}>{item}</li>)}</ul> : null}{recordBody(record) ? <p>{recordBody(record)}</p> : null}{href ? <Link className="text-link" href={href}>Read the project <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</div></section>;
  }
  if (manifest.experience?.id === "general_business" && ["services", "projects", "offers"].includes(resource.key)) {
    return <section className="section business-offers"><div className="section-heading"><p className="chapter-label">What we do</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="business-offer-list">{records.slice(0, 18).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); return <article key={text(record.slug) || text(record.id) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}</div>{href ? <Link className="button-secondary" href={href}>Learn more <span aria-hidden="true">↗</span></Link> : null}</article>; })}</div></section>;
  }
  if (manifest.experience?.id === "dentist" && ["treatments", "services"].includes(resource.key)) {
    return <section className="section dental-treatments"><div className="section-heading"><p className="chapter-label">Treatment, explained</p><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="dental-treatment-list">{records.slice(0, 18).map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url); const details = [money(record), text(record.duration) ? `${text(record.duration)} min` : "", text(record.category)].filter(Boolean).slice(0, 2); return <article key={text(record.slug) || text(record.id) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h3>{recordTitle(record)}</h3>{recordBody(record) ? <p>{recordBody(record)}</p> : null}{details.length ? <ul className="record-meta">{details.map((item) => <li key={item}>{item}</li>)}</ul> : null}</div>{href ? <Link className="button-secondary" href={href}>Learn about treatment <span aria-hidden="true">↗</span></Link> : null}</article>; })}</div></section>;
  }
  if (resource.key === "faqs") return <section className="section faq-section"><div className="section-heading"><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="faq-list">{records.map((record, index) => <details className="faq-item" key={text(record.slug) || index}><summary><span>{String(index + 1).padStart(2, "0")}</span>{recordTitle(record)}</summary><p>{text(record.answer) || recordBody(record)}</p></details>)}</div></section>;
  if (resource.key === "locations") return <section className="section"><div className="section-heading"><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="location-list">{records.map((record, index) => <article className="location" key={text(record.slug) || index}><p className="item-index">{String(index + 1).padStart(2, "0")}</p><div><h3>{recordTitle(record)}</h3><p>{text(record.address)}</p>{text(record.opening_hours) ? <p>{text(record.opening_hours)}</p> : null}</div>{text(record.phone) ? <a href={`tel:${text(record.phone)}`}>{text(record.phone)}</a> : null}</article>)}</div></section>;
  return <section className={`section collection collection-${resource.key}`}><div className="section-heading"><h2>{heading}</h2>{body ? <p className="section-lede">{body}</p> : null}</div><div className="editorial-grid">{records.slice(0, 12).map((record, index) => {
    const href = featureDetailHref(manifest, moduleKey, resource.key, record) || safeHref(record.url);
    const rating = numeric(record.rating);
    const meta = metadata(record, resource.key);
    return <article className="editorial-card" key={text(record.slug) || text(record.id) || index}><CmsImage manifest={manifest} record={record} alt={recordTitle(record)} /><div className="card-copy"><div className="card-kicker"><span>{String(index + 1).padStart(2, "0")}</span>{rating !== null ? <Rating value={rating} /> : null}</div><h3>{recordTitle(record)}</h3>{meta.length ? <ul className="record-meta">{meta.map((item) => <li key={item}>{item}</li>)}</ul> : null}{recordBody(record) ? <p>{recordBody(record)}</p> : null}{href ? <Link className="text-link" href={href}>View details <span aria-hidden="true">↗</span></Link> : null}</div></article>;
  })}</div></section>;
}

async function ModuleSection({ manifest, section }: { manifest: Manifest; section: Section }) {
  const configured = sectionFeature(section);
  const moduleKey = section.module ?? configured?.module;
  if (!moduleKey) return manifest.preview ? <section className="section data-error" role="status"><h2>Unsupported section</h2><p>Section type “{section.type}” is not registered.</p></section> : null;
  const readKey = section.resource ?? configured?.read;
  const readResource = findResource(manifest, moduleKey, readKey);
  // A read-only collection must not inherit the module's first public-create
  // resource. In particular, a programme list must not silently append an
  // application form just because Admissions also accepts applications.
  const createKey = sectionCreateResourceKey(section, Boolean(readResource));
  const createResource = createKey ? findCreateResource(manifest, moduleKey, createKey) : null;
  let records: RecordValue[] = [];
  let readError = "";
  if (readResource) {
    try { records = await publicRecords(manifest, moduleKey, readResource.key) as RecordValue[]; }
    catch (cause) { readError = cause instanceof Error ? cause.message : "CMS content could not be loaded."; }
  }
  const moduleName = manifest.modules.find((item) => item.key === moduleKey)?.name ?? moduleKey.replaceAll("_", " ");
  const relatedModuleKey = manifest.experience?.id === "school" && readResource?.key === "team-members" ? "team_management"
    : manifest.experience?.id === "school" && readResource?.key === "gallery-items" ? "gallery"
      : "";
  const relatedResourceKey = readResource?.key === "team-members" ? "departments" : readResource?.key === "gallery-items" ? "albums" : "";
  const relatedResource = relatedModuleKey && relatedResourceKey ? findResource(manifest, relatedModuleKey, relatedResourceKey) : null;
  const relatedRecords = relatedResource
    ? await publicRecords(manifest, relatedModuleKey, relatedResource.key).then((value) => value as RecordValue[]).catch(() => [])
    : [];
  const examples = !readError && !records.length && readResource ? sampleRecords(manifest, readResource.key) : [];
  const loadedRecords = records;
  if (examples.length) records = examples;
  const schoolApplication = manifest.experience?.id === "school" && moduleKey === "admissions" && createResource?.key === "applications";
  const schoolProgramResource = schoolApplication && readResource?.key !== "programs" ? findResource(manifest, "admissions", "programs") : null;
  const schoolProgramRecords = schoolApplication
    ? examples.length ? []
      : readResource?.key === "programs" ? loadedRecords
        : schoolProgramResource ? await publicRecords(manifest, "admissions", "programs").then((value) => value as RecordValue[]).catch(() => [])
          : []
    : [];
  const schoolProgramOptions = schoolApplicationChoices(schoolProgramRecords);
  const canSubmitSchoolApplication = Boolean(schoolApplication && !examples.length && schoolProgramOptions.length);
  const resourceHeading = manifest.experience?.id === "school" && section.type === "admission_form" && readResource?.key === "programs"
    ? "Programmes and pathways"
    : section.title ?? moduleName;
  const resourceDescription = section.type === "admission_form" ? undefined : section.body;
  const showSchoolContentState = manifest.experience?.id === "school" &&
    (readResource?.key === "notices" || readResource?.key === "publications" || readResource?.key === "team-members" || readResource?.key === "posts" || readResource?.key === "gallery-items");
  return <>
    {examples.length ? <SampleNotice /> : null}
    {readError ? <section className="section data-error" role="status"><h2>{section.title ?? moduleName}</h2><p>{manifest.preview ? readError : "This content is temporarily unavailable. Please try again later."}</p></section> : null}
    {readResource && (records.length || showSchoolContentState) ? <ResourceCollection manifest={manifest} records={records} resource={readResource} moduleKey={moduleKey} heading={resourceHeading} body={resourceDescription} relatedRecords={relatedRecords} /> : null}
    {readResource && !records.length && !readError && manifest.experience?.id === "school" && readResource.key === "programs"
      ? <SchoolProgrammesIndex manifest={manifest} records={[]} heading={resourceHeading} description={resourceDescription} showContactPrompt={false} />
      : null}
    {schoolApplication && !canSubmitSchoolApplication && readResource?.key !== "programs" ? <SchoolAdmissionsContactPrompt manifest={manifest} /> : null}
    {createResource && (!schoolApplication || canSubmitSchoolApplication) ? <PublicForm moduleKey={moduleKey} resource={createResource} title={section.title ?? moduleName} description={section.body} submitLabel={text(section.props?.submit_label) || "Submit"} options={schoolApplication ? { program: schoolProgramOptions } : undefined} locale={String(manifest.experience?.settings?.locale ?? "en")} workflow={manifest.experience?.id === "law_firm" && moduleKey === "contact_management" && createResource.key === "inquiries" ? "legal_inquiry" : undefined} /> : null}
    {!readResource && !createResource && !readError && manifest.preview ? <section className="section data-error" role="status"><h2>{section.title ?? moduleName}</h2><p>This public feature is not enabled for the site.</p></section> : null}
  </>;
}

export async function SectionRegistry({ manifest, section }: { manifest: Manifest; section: Section }) {
  const sample = sampleStarterSection(manifest, section);
  if (sample) section = sample;
  const renderedBody = manifest.experience?.id === "school" && isSchoolDemoPlaceholder(section.body) ? "" : section.body;
  let content: React.ReactNode;
  if (section.type === "hero" || section.type === "custom_hero") content = <HeroSection manifest={manifest} section={section} />;
  else if (["rich_text", "about"].includes(section.type)) content = <section className="section prose">{text(section.props?.eyebrow) ? <p className="eyebrow">{text(section.props?.eyebrow)}</p> : null}{section.title ? <h2>{section.title}</h2> : null}{renderedBody?.split("\n").filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</section>;
  else if (["feature_grid", "testimonials", "team", "grid", "columns", "stack"].includes(section.type)) content = <ConfiguredCards manifest={manifest} section={section} />;
  else if (["stats", "about_stats", "metrics"].includes(section.type)) content = <StatsSection section={section} />;
  else if (["logo_cloud", "partners", "clients", "trusted_by"].includes(section.type)) content = <LogoCloud section={section} />;
  else if (section.type === "faq" && items(section).length) content = <section className="section faq-section"><SectionHeading section={section} /><div className="faq-list">{items(section).map((item, index) => <details className="faq-item" key={text(item.id) || index}><summary><span>{String(index + 1).padStart(2, "0")}</span>{text(item.question) || recordTitle(item)}</summary><p>{text(item.answer) || text(item.body)}</p></details>)}</div></section>;
  else if (section.type === "image") content = <StandaloneImageSection manifest={manifest} section={section} />;
  else if (section.type === "cta") { const href = safeHref(section.props?.href); const label = text(section.props?.label); content = <section className="section cta">{text(section.props?.eyebrow) ? <p className="eyebrow">{text(section.props?.eyebrow)}</p> : null}<h2>{section.title}</h2><p>{section.body}</p>{href && label ? <Link className="button-primary" href={href} data-bilzing-conversion={text(section.props?.conversion) || "cta"}>{label}<span aria-hidden="true">↗</span></Link> : null}</section>; }
  else if (section.type === "spacer") content = <div aria-hidden="true" style={{ height: typeof section.props?.height === "number" ? section.props.height : 32 }} />;
  else content = <ModuleSection manifest={manifest} section={section} />;
  return <div className="section-anchor" id={section.id}>{sample ? <SampleNotice /> : null}{content}</div>;
}
