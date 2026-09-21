import Link from "next/link";
import { SampleNotice } from "./sample-notice";
import { sampleRecords } from "@/lib/sample-content";
import { PublicForm } from "@/components/public-form";
import { SafeCmsImage } from "@/components/safe-cms-image";
import { ProductCard } from "@/components/ui/product-card-2";
import type { Manifest, Resource } from "@/lib/manifest";
import { publicRecords } from "@/lib/manifest";
import { featureDetailHref, manifestResource, siblingFeatures, type ResolvedPublicFeature } from "@/lib/public-features";
import { mediaPresentation, resolveMedia } from "@/lib/media";

type PublicRecord = Record<string, unknown>;
type SelectOption = { value: string; label: string; payload?: unknown };

const hiddenKeys = new Set(["id", "slug", "title", "name", "description", "excerpt", "body", "content", "image", "image_url", "cover_image", "media", "media_id", "featured_image", "featured_media", "featured_media_id", "thumbnail", "photo", "url", "src", "alt_text", "status", "visibility", "published_at", "created_at", "updated_at", "sort_order", "operational_status"]);
const pricedResources = new Set(["products", "menu-items", "plans", "rooms", "properties"]);

function text(value: unknown) { return typeof value === "string" ? value : ""; }
function title(record: PublicRecord) { return text(record.title) || text(record.name) || text(record.question) || text(record.author) || "Untitled"; }
function summary(record: PublicRecord) { return text(record.excerpt) || text(record.description) || text(record.comment) || text(record.answer) || text(record.body); }
function detailBody(record: PublicRecord) {
  const content = record.content;
  return text(record.body) || (typeof content === "object" && content !== null ? text((content as PublicRecord).body) : "");
}
function numberValue(value: unknown) { return typeof value === "number" ? value : typeof value === "string" && value.trim() && !Number.isNaN(Number(value)) ? Number(value) : undefined; }
function money(value: unknown, currency = "USD") {
  const amount = numberValue(value);
  if (amount === undefined) return "";
  try { return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${amount.toLocaleString()}`; }
}
function humanize(key: string) { return key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function displayValue(key: string, value: unknown, record: PublicRecord) {
  if (value === null || value === undefined || value === "") return "";
  if (["price", "amount", "rate", "discount"].includes(key)) return money(value, text(record.currency) || "USD");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map((item) => typeof item === "object" && item !== null ? text(item.label) || text(item.name) || text(item.title) : String(item ?? "")).filter(Boolean).join(", ");
  if (typeof value === "object") return Object.entries(value as Record<string, unknown>).filter(([, item]) => ["string", "number", "boolean"].includes(typeof item)).map(([name, item]) => `${humanize(name)}: ${String(item)}`).join(" · ");
  return String(value);
}
function recordIdentifier(record: PublicRecord) { return String(record.slug ?? record.id ?? ""); }
function dateLabel(value: unknown) {
  const raw = text(value);
  if (!raw) return "";
  const date = new Date(raw);
  return Number.isNaN(date.valueOf()) ? raw : new Intl.DateTimeFormat("en", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}
function timeLabel(value: unknown) { const valueText = text(value); return valueText ? valueText.slice(0, 5) : ""; }

function FeatureNavigation({ manifest, feature }: { manifest: Manifest; feature: ResolvedPublicFeature }) {
  const siblings = siblingFeatures(manifest, feature.module).filter((item) => item.path === feature.path || item.showInNavigation === true);
  if (siblings.length < 2) return null;
  return <nav className={`feature-navigation ${feature.identifier ? "feature-navigation-detail" : ""}`.trim()} aria-label={`${feature.title} sections`}>{siblings.map((item) => <Link href={item.path} aria-current={item.path === feature.path ? "page" : undefined} key={item.path}>{item.title}</Link>)}</nav>;
}

function FeatureImage({ manifest, record, sizes = "(max-width: 760px) 100vw, 33vw", priority = false }: { manifest: Manifest; record: PublicRecord; sizes?: string; priority?: boolean }) {
  const media = resolveMedia(manifest, record, title(record));
  if (!media.src) return null;
  const presentation = mediaPresentation(media, sizes);
  return <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} priority={priority || presentation.priority} objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} className={`feature-image ${presentation.className}`.trim()} placeholderClassName={`feature-image-placeholder ${presentation.className}`.trim()} />;
}

function Facts({ record, limit, includePricing = true }: { record: PublicRecord; limit?: number; includePricing?: boolean }) {
  const facts = Object.entries(record).filter(([key, value]) => !hiddenKeys.has(key) && (includePricing || !["price", "amount", "rate", "discount", "currency", "interval"].includes(key)) && displayValue(key, value, record)).slice(0, limit);
  if (!facts.length) return null;
  return <dl className="feature-facts">{facts.map(([key, value]) => <div key={key}><dt>{humanize(key)}</dt><dd>{displayValue(key, value, record)}</dd></div>)}</dl>;
}

function FeatureList({ manifest, feature, resource, records }: { manifest: Manifest; feature: ResolvedPublicFeature; resource: Resource; records: PublicRecord[] }) {
  if (!records.length) return <section className="feature-empty"><p className="eyebrow">Updates in progress</p><h2>{feature.title} will appear here.</h2><p>The site team is preparing this information. Use the main navigation to continue.</p></section>;
  if (resource.key === "business-profile") return <section className="business-profile">{records.map((record, index) => <article key={recordIdentifier(record) || index}><div><p className="eyebrow">Profile</p><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}</div><Facts record={record} /></article>)}</section>;
  if (resource.key === "faqs") return <section className="feature-faq-list" aria-label={feature.title}>{records.map((record, index) => <details key={recordIdentifier(record) || index}><summary><span>{String(index + 1).padStart(2, "0")}</span>{title(record)}</summary><p>{text(record.answer) || summary(record)}</p></details>)}</section>;
  if (resource.key === "locations") return <section className="feature-location-list">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article key={recordIdentifier(record) || index}><div><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2><p>{text(record.address)}</p>{text(record.opening_hours) ? <p>{displayValue("opening_hours", record.opening_hours, record)}</p> : null}</div><div className="location-actions">{text(record.phone) ? <a href={`tel:${text(record.phone)}`}>{text(record.phone)}</a> : null}{href ? <Link href={href}>Location details →</Link> : null}</div></article>; })}</section>;
  if (resource.key === "reviews") return <section className="review-wall">{records.map((record, index) => { const rating = Math.max(0, Math.min(5, Number(record.rating) || 0)); return <blockquote key={recordIdentifier(record) || index}><div className="review-stars" aria-label={`${rating} out of 5 stars`}>{"★★★★★".slice(0, Math.round(rating))}</div><p>“{summary(record)}”</p><footer>{title(record)}</footer></blockquote>; })}</section>;
  if (resource.key === "availability" || resource.key === "events") return <section className="schedule-list">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article key={recordIdentifier(record) || index}><time dateTime={text(record.date)}><span>{dateLabel(record.date) || `Option ${index + 1}`}</span><strong>{timeLabel(record.start_time)}{timeLabel(record.end_time) ? ` — ${timeLabel(record.end_time)}` : ""}</strong></time><div><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}<p className="schedule-meta">{text(record.location)}{record.capacity ? `${text(record.location) ? " · " : ""}${String(record.capacity)} places` : ""}</p></div>{href ? <Link href={href}>View details →</Link> : null}</article>; })}</section>;
  if (resource.key === "plans") return <section className="plan-grid">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article key={recordIdentifier(record) || index}><p className="item-index">Plan {String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2><p className="plan-price">{money(record.price, text(record.currency) || "USD")}<small>{text(record.interval) ? ` / ${text(record.interval)}` : ""}</small></p>{summary(record) ? <p>{summary(record)}</p> : null}<Facts record={record} limit={4} />{href ? <Link href={href}>Plan details →</Link> : null}</article>; })}</section>;
  if (resource.key === "products") return <section className="product-card-grid">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); const originalPrice = numberValue(record.original_price ?? record.regular_price); const discount = text(record.offer_text) || text(record.offer) || (numberValue(record.discount) ? `${record.discount} off` : ""); return <ProductCard key={recordIdentifier(record) || index} imageUrl={resolveMedia(manifest, record, title(record)).src} name={title(record)} tagline={summary(record)} price={numberValue(record.price ?? record.amount ?? record.rate)} currency={text(record.currency) || "USD"} originalPrice={originalPrice} isCouponPrice={record.coupon_price === true} offerText={discount} action={href ? <Link href={href} aria-label={`View ${title(record)}`}>View details</Link> : null} />; })}</section>;
  if (resource.key === "menu-items") return <section className="menu-list">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article key={recordIdentifier(record) || index}><div><p className="item-index">{text(record.category) || text(record.section) || String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}{href ? <Link className="text-link" href={href} aria-label={`View ${title(record)}`}>View item →</Link> : null}</div><strong>{money(record.price, text(record.currency) || "USD")}</strong></article>; })}</section>;
  if (resource.key === "payment-methods" || resource.key === "delivery-zones") return <section className="info-panels">{records.map((record, index) => <article key={recordIdentifier(record) || index}><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}<Facts record={record} /></article>)}</section>;
  if (resource.key === "gallery-items") return <section className="gallery-grid">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article style={{ "--item-index": index } as React.CSSProperties} key={recordIdentifier(record) || index}><FeatureImage manifest={manifest} record={record} priority={index < 2} /><div><h2>{title(record)}</h2>{href ? <Link href={href} aria-label={`View ${title(record)}`}>View →</Link> : null}</div></article>; })}</section>;
  return <section className={`feature-grid feature-grid-${resource.key}`}>{records.map((record, index) => {
    const href = featureDetailHref(manifest, feature.module, resource.key, record);
    const price = pricedResources.has(resource.key) ? money(record.price ?? record.amount ?? record.rate, text(record.currency) || "USD") : "";
    return <article className="feature-card" style={{ "--item-index": index } as React.CSSProperties} key={recordIdentifier(record) || index}><FeatureImage manifest={manifest} record={record} priority={index < 2} /><div className="feature-card-copy"><div className="feature-card-top"><span>{String(index + 1).padStart(2, "0")}</span>{price ? <strong>{price}</strong> : null}</div><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}<Facts record={record} limit={3} includePricing={pricedResources.has(resource.key)} />{href ? <Link className="feature-detail-link" href={href}>View details <span aria-hidden="true">↗</span></Link> : null}</div></article>;
  })}</section>;
}

function FeatureDetail({ manifest, feature, record }: { manifest: Manifest; feature: ResolvedPublicFeature; record: PublicRecord }) {
  const body = detailBody(record);
  return <article className="feature-detail"><div className="feature-detail-grid"><div><Link className="feature-back" href={feature.path}>← Back to {feature.title.toLowerCase()}</Link><p className="eyebrow">{feature.title}</p><h1>{title(record)}</h1>{summary(record) ? <div className="feature-detail-body feature-detail-summary">{summary(record).split("\n").filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}{body ? <div className="feature-detail-body">{body.split("\n").filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}<Facts record={record} includePricing={pricedResources.has(feature.read ?? "")} /></div><FeatureImage manifest={manifest} record={record} sizes="(max-width: 900px) 100vw, 45vw" priority /></div></article>;
}

function detailDefaults(feature: ResolvedPublicFeature, record: PublicRecord) {
  const value = record.id ?? record.slug;
  if (value === undefined || value === null) return {};
  return Object.fromEntries(Object.entries(feature.relatedOptions ?? {}).flatMap(([field, source]) => source.module === feature.module && source.resource === feature.read ? [[field, String(value)]] : []));
}

async function optionSets(manifest: Manifest, feature: ResolvedPublicFeature) {
  const entries = Object.entries(feature.relatedOptions ?? {});
  const results = await Promise.all(entries.map(async ([field, source]) => {
    const resource = manifestResource(manifest, source.module, source.resource, "read");
    if (!resource) return [field, []] as const;
    try {
      const records = await publicRecords(manifest, source.module, source.resource) as PublicRecord[];
      return [field, records.map((record) => ({
        value: String(record.id ?? record.slug ?? ""),
        label: title(record),
        payload: field === "items" ? { id: record.id ?? record.slug, name: title(record), price: record.price ?? 0, quantity: 1 } : undefined,
      })).filter((option) => option.value)] as const;
    } catch { return [field, []] as const; }
  }));
  return Object.fromEntries(results) as Record<string, SelectOption[]>;
}

export async function PublicFeaturePage({ manifest, feature, embedded = false, includeRead = true, includeCreate = true, limit }: { manifest: Manifest; feature: ResolvedPublicFeature; embedded?: boolean; includeRead?: boolean; includeCreate?: boolean; limit?: number }) {
  const readResource = includeRead && feature.showRead !== false && feature.read ? manifestResource(manifest, feature.module, feature.read, "read") : null;
  const createResource = includeCreate && feature.showCreate !== false && feature.create ? manifestResource(manifest, feature.module, feature.create, "create") : null;
  const recordsPromise = readResource
    ? publicRecords(manifest, feature.module, readResource.key).then((value) => ({ records: value as PublicRecord[], error: "" })).catch((cause: unknown) => ({ records: [] as PublicRecord[], error: cause instanceof Error ? cause.message : "Published content could not be loaded." }))
    : Promise.resolve({ records: [] as PublicRecord[], error: "" });
  const optionsPromise = createResource ? optionSets(manifest, feature) : Promise.resolve({} as Record<string, SelectOption[]>);
  const [{ records: publishedRecords, error: readError }, options] = await Promise.all([recordsPromise, optionsPromise]);
  const examples = !readError && !publishedRecords.length && readResource ? sampleRecords(manifest, readResource.key) : [];
  const records = publishedRecords.length ? publishedRecords : examples;
  if (feature.identifier) {
    const record = records.find((item) => recordIdentifier(item) === feature.identifier);
    if (!record) return null;
    return <>
      {examples.length ? <SampleNotice /> : null}
      <FeatureNavigation manifest={manifest} feature={feature} />
      <FeatureDetail manifest={manifest} feature={feature} record={record} />
      {createResource && !examples.length ? <PublicForm moduleKey={feature.module} resource={createResource} title={feature.submitLabel ?? feature.title} description={feature.description} submitLabel={feature.submitLabel} options={options} defaults={detailDefaults(feature, record)} /> : null}
    </>;
  }
  return <>
    {readResource && !embedded ? <header className="feature-intro"><p className="eyebrow">{manifest.site.name}</p><h1>{feature.title}</h1><p>{feature.description}</p></header> : null}
    <FeatureNavigation manifest={manifest} feature={feature} />
    {examples.length ? <SampleNotice /> : null}
    {readError ? <section className="section data-error" role="status"><h2>Content unavailable</h2><p>{manifest.preview ? readError : "This content is temporarily unavailable. Please try again later."}</p></section> : null}
    {readResource && !readError && (records.length || (!createResource && !embedded)) ? <FeatureList manifest={manifest} feature={feature} resource={readResource} records={limit ? records.slice(0, limit) : records} /> : null}
    {createResource ? <PublicForm moduleKey={feature.module} resource={createResource} title={feature.submitLabel ?? feature.title} description={feature.description} submitLabel={feature.submitLabel} options={options} headingLevel={embedded || readResource ? "h2" : "h1"} /> : null}
  </>;
}
