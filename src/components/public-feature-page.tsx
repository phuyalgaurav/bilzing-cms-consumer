import Link from "next/link";
import { notFound } from "next/navigation";
import { SampleNotice } from "./sample-notice";
import { sampleRecords } from "@/lib/sample-content";
import { PublicForm } from "@/components/public-form";
import { SafeCmsImage } from "@/components/safe-cms-image";
import { ProductCard } from "@/components/ui/product-card-2";
import type { Manifest, Resource } from "@/lib/manifest";
import { publicRecords } from "@/lib/manifest";
import { featureDetailHref, manifestResource, siblingFeatures, type ResolvedPublicFeature } from "@/lib/public-features";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { LawFeatureDetail } from "@/experiences/law_firm/detail";
import { LawFeatureList } from "@/experiences/law_firm/list";
import { LawAbout } from "@/experiences/law_firm/about";
import { lawFeatureDescription, lawFeatureTitle } from "@/experiences/law_firm/labels";
import { SchoolAboutFeature } from "@/experiences/school/about";
import { SchoolPrincipalProfile } from "@/experiences/school/principal";
import { applicationWindowState, isSchoolPrincipalRecord } from "@/experiences/school/page-kind";
import { SchoolProgrammeDetail, SchoolProgrammesIndex } from "@/experiences/school/programmes";
import { schoolApplicationChoices, schoolProgrammeCanAcceptApplication, schoolProgrammeTitle } from "@/experiences/school/admissions";
import { SchoolNoticeDetail, SchoolNoticesIndex, SchoolPublicationDetail, SchoolPublicationsIndex } from "@/experiences/school/notices-publications";
import { isCurrentSchoolRecord, orderSchoolNotices } from "@/experiences/school/notices";
import { SchoolGalleryCollection, SchoolGalleryDetail, SchoolNewsCollection, SchoolNewsDetail, SchoolStaffCollection, SchoolStaffProfile } from "@/experiences/school/community";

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
function currentSchoolContentRecords(resourceKey: string, records: PublicRecord[]) {
  if (resourceKey !== "notices" && resourceKey !== "publications") return records;
  const today = new Date().toISOString().slice(0, 10);
  const current = records.filter((record) => isCurrentSchoolRecord(record, today));
  return resourceKey === "notices" ? orderSchoolNotices(current) : current;
}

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

function FeatureList({ manifest, feature, resource, records, embedded = false, relatedRecords = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; resource: Resource; records: PublicRecord[]; embedded?: boolean; relatedRecords?: PublicRecord[] }) {
  if (manifest.experience?.id === "school" && resource.key === "notices") {
    return <SchoolNoticesIndex manifest={manifest} feature={feature} records={records} embedded={embedded} />;
  }
  if (manifest.experience?.id === "school" && resource.key === "publications") {
    return <SchoolPublicationsIndex manifest={manifest} feature={feature} records={records} embedded={embedded} />;
  }
  if (manifest.experience?.id === "school" && resource.key === "programs") {
    return <SchoolProgrammesIndex manifest={manifest} records={records} />;
  }
  if (manifest.experience?.id === "school" && resource.key === "team-members") {
    return <SchoolStaffCollection manifest={manifest} feature={feature} records={records} departments={relatedRecords} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "blog" && resource.key === "posts") {
    return <SchoolNewsCollection manifest={manifest} feature={feature} records={records} heading={feature.title} description={feature.description} embedded={embedded} />;
  }
  if (manifest.experience?.id === "school" && resource.key === "gallery-items") {
    return <SchoolGalleryCollection manifest={manifest} feature={feature} records={records} albums={relatedRecords} heading={feature.title} description={feature.description} embedded={embedded} />;
  }
  if (!records.length) return <section className="feature-empty"><p className="eyebrow">Updates in progress</p><h2>{feature.title} will appear here.</h2><p>The site team is preparing this information. Use the main navigation to continue.</p></section>;
  if (resource.key === "business-profile") return <section className="business-profile">{records.map((record, index) => <article key={recordIdentifier(record) || index}><div><p className="eyebrow">Profile</p><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}</div><Facts record={record} /></article>)}</section>;
  if (resource.key === "faqs") return <section className="feature-faq-list" aria-label={feature.title}>{records.map((record, index) => <details key={recordIdentifier(record) || index}><summary><span>{String(index + 1).padStart(2, "0")}</span>{title(record)}</summary><p>{text(record.answer) || summary(record)}</p></details>)}</section>;
  if (resource.key === "locations") return <section className="feature-location-list">{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); return <article key={recordIdentifier(record) || index}><div><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2><p>{text(record.address)}</p>{text(record.opening_hours) ? <p>{displayValue("opening_hours", record.opening_hours, record)}</p> : null}</div><div className="location-actions">{text(record.phone) ? <a href={`tel:${text(record.phone)}`}>{text(record.phone)}</a> : null}{href ? <Link href={href}>Location details →</Link> : null}</div></article>; })}</section>;
  if (resource.key === "team-members") return <section className={`feature-team-list ${manifest.experience?.id === "law_firm" ? "law-team-list" : ""}`.trim()}>{records.map((record, index) => { const href = featureDetailHref(manifest, feature.module, resource.key, record); const profileFacts = [record.role, ...(Array.isArray(record.credentials) ? record.credentials : []), ...(Array.isArray(record.jurisdictions) ? record.jurisdictions : []), ...(Array.isArray(record.languages) ? record.languages : [])].filter((value): value is string => typeof value === "string" && Boolean(value)); return <article key={recordIdentifier(record) || index}><FeatureImage manifest={manifest} record={record} priority={index < 2} /><div className="feature-team-copy"><p className="item-index">{String(index + 1).padStart(2, "0")}</p><h2>{title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}{profileFacts.length ? <ul className="record-meta">{profileFacts.slice(0, 6).map((fact) => <li key={fact}>{fact}</li>)}</ul> : null}{href ? <Link className="feature-detail-link" href={featureDetailHref(manifest, feature.module, resource.key, record) ?? "#"}>Profile details <span aria-hidden="true">↗</span></Link> : null}</div></article>; })}</section>;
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

function FeatureDetail({ manifest, feature, record, relatedRecords = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; record: PublicRecord; relatedRecords?: PublicRecord[] }) {
  if (manifest.experience?.id === "school" && feature.module === "blog" && feature.read === "notices") {
    return <SchoolNoticeDetail manifest={manifest} feature={feature} record={record} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "document_management" && feature.read === "publications") {
    return <SchoolPublicationDetail feature={feature} record={record} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "team_management" && feature.read === "team-members") {
    return <SchoolStaffProfile manifest={manifest} feature={feature} record={record} departments={relatedRecords} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "blog" && feature.read === "posts") {
    return <SchoolNewsDetail manifest={manifest} feature={feature} record={record} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "gallery" && feature.read === "gallery-items") {
    return <SchoolGalleryDetail manifest={manifest} feature={feature} record={record} albums={relatedRecords} />;
  }
  const body = detailBody(record);
  return <article className="feature-detail"><div className="feature-detail-grid"><div><Link className="feature-back" href={feature.path}>← Back to {feature.title.toLowerCase()}</Link><p className="eyebrow">{feature.title}</p><h1>{title(record)}</h1>{summary(record) ? <div className="feature-detail-body feature-detail-summary">{summary(record).split("\n").filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}{body ? <div className="feature-detail-body">{body.split("\n").filter(Boolean).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div> : null}<Facts record={record} includePricing={pricedResources.has(feature.read ?? "")} /></div><FeatureImage manifest={manifest} record={record} sizes="(max-width: 900px) 100vw, 45vw" priority /></div></article>;
}

function detailDefaults(feature: ResolvedPublicFeature, record: PublicRecord) {
  const value = record.id ?? record.slug;
  if (value === undefined || value === null) return {};
  return Object.fromEntries(Object.entries(feature.relatedOptions ?? {}).flatMap(([field, source]) => {
    if (source.module !== feature.module || source.resource !== feature.read) return [];
    const optionValue = feature.module === "admissions" && field === "program" ? schoolProgrammeTitle(record) : String(value);
    return optionValue ? [[field, optionValue]] : [];
  }));
}

async function optionSets(manifest: Manifest, feature: ResolvedPublicFeature) {
  const entries = Object.entries(feature.relatedOptions ?? {});
  const results = await Promise.all(entries.map(async ([field, source]) => {
    const resource = manifestResource(manifest, source.module, source.resource, "read");
    if (!resource) return [field, []] as const;
    try {
      const records = await publicRecords(manifest, source.module, source.resource) as PublicRecord[];
      return [field, records.map((record) => ({
        value: manifest.experience?.id === "school" && feature.module === "admissions" && field === "program"
          ? schoolProgrammeTitle(record)
          : String(record.id ?? record.slug ?? ""),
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
  const relatedResource = manifest.experience?.id === "school"
    ? feature.read === "team-members" ? manifestResource(manifest, "team_management", "departments", "read")
      : feature.read === "gallery-items" ? manifestResource(manifest, "gallery", "albums", "read")
        : null
    : null;
  const relatedRecordsPromise = relatedResource
    ? publicRecords(manifest, feature.read === "team-members" ? "team_management" : "gallery", relatedResource.key).then((value) => value as PublicRecord[]).catch(() => [] as PublicRecord[])
    : Promise.resolve([] as PublicRecord[]);
  const [{ records: publishedRecords, error: readError }, options, relatedRecords] = await Promise.all([recordsPromise, optionsPromise, relatedRecordsPromise]);
  const examples = !readError && !publishedRecords.length && readResource ? sampleRecords(manifest, readResource.key) : [];
  const records = publishedRecords.length
    ? currentSchoolContentRecords(readResource?.key ?? "", publishedRecords)
    : examples;
  const isSchoolAdmissions = manifest.experience?.id === "school" && feature.module === "admissions" && feature.create === "applications";
  const acceptingProgrammeChoices = schoolApplicationChoices(records);
  const acceptingProgrammeNames = new Set(acceptingProgrammeChoices.map((choice) => choice.value));
  const schoolApplicationOptions = isSchoolAdmissions
    ? { ...options, program: (options.program ?? []).filter((option) => acceptingProgrammeNames.has(option.value)) }
    : options;
  const canSubmitSchoolApplication = Boolean(isSchoolAdmissions && !examples.length && !readError && schoolApplicationOptions.program?.length);
  const showSchoolResourceState = manifest.experience?.id === "school" &&
    (readResource?.key === "notices" || readResource?.key === "publications" || readResource?.key === "programs" || readResource?.key === "team-members" || readResource?.key === "posts" || readResource?.key === "gallery-items");
  const schoolCollectionOwnsHeading = manifest.experience?.id === "school" &&
    (readResource?.key === "notices" || readResource?.key === "publications");
  if (feature.identifier) {
    const record = records.find((item) => recordIdentifier(item) === feature.identifier);
    if (!record) notFound();
    const schoolPrincipal = manifest.experience?.id === "school" && feature.module === "team_management" && feature.read === "team-members" && isSchoolPrincipalRecord(record);
    const schoolProgramme = manifest.experience?.id === "school" && feature.module === "admissions" && feature.read === "programs";
    const programmeWindow = schoolProgramme ? applicationWindowState(record.application_start, record.application_end) : undefined;
    const selectedProgrammeIsAccepting = schoolProgrammeCanAcceptApplication(record, acceptingProgrammeChoices);
    const showProgrammeApplication = Boolean(createResource && canSubmitSchoolApplication && programmeWindow === "open" && selectedProgrammeIsAccepting);
    const lawDetail = manifest.experience?.id === "law_firm" && (
      (feature.module === "service_catalog" && feature.read === "services") ||
      (feature.module === "team_management" && feature.read === "team-members") ||
      (feature.module === "blog" && feature.read === "posts")
    );
    const relatedLawyers = lawDetail && feature.read === "services" && manifestResource(manifest, "team_management", "team-members", "read")
      ? await publicRecords(manifest, "team_management", "team-members").catch(() => []) as PublicRecord[]
      : [];
    return <>
      {examples.length ? <SampleNotice /> : null}
      <FeatureNavigation manifest={manifest} feature={feature} />
      {schoolPrincipal ? <SchoolPrincipalProfile manifest={manifest} feature={feature} record={record} /> : schoolProgramme ? <SchoolProgrammeDetail manifest={manifest} feature={feature} record={record} hasApplicationForm={showProgrammeApplication} /> : lawDetail ? <LawFeatureDetail manifest={manifest} feature={feature} record={record} relatedLawyers={relatedLawyers} /> : <FeatureDetail manifest={manifest} feature={feature} record={record} relatedRecords={relatedRecords} />}
      {createResource && !examples.length && (!schoolProgramme || showProgrammeApplication)
        ? schoolProgramme
          ? <div id="school-application" className="school-programme-application-form"><PublicForm moduleKey={feature.module} resource={createResource} title={feature.submitLabel ?? feature.title} description={feature.description} submitLabel={feature.submitLabel} options={schoolApplicationOptions} defaults={detailDefaults(feature, record)} locale={String(manifest.experience?.settings?.locale ?? "en")} /></div>
          : <PublicForm moduleKey={feature.module} resource={createResource} title={feature.submitLabel ?? feature.title} description={feature.description} submitLabel={feature.submitLabel} options={options} defaults={detailDefaults(feature, record)} locale={String(manifest.experience?.settings?.locale ?? "en")} workflow={manifest.experience?.id === "law_firm" && feature.module === "contact_management" && createResource.key === "inquiries" ? "legal_inquiry" : undefined} />
        : null}
    </>;
  }
  if (manifest.experience?.id === "law_firm" && feature.module === "settings" && feature.read === "business-profile" && !embedded && !readError) {
    const locations = manifestResource(manifest, "location_management", "locations", "read")
      ? await publicRecords(manifest, "location_management", "locations").catch(() => []) as PublicRecord[]
      : [];
    return <LawAbout manifest={manifest} profile={records[0] ?? {}} locations={locations} />;
  }
  if (manifest.experience?.id === "school" && feature.module === "settings" && feature.read === "business-profile" && !embedded && !readError) {
    const locations = manifestResource(manifest, "location_management", "locations", "read")
      ? await publicRecords(manifest, "location_management", "locations").catch(() => []) as PublicRecord[]
      : [];
    return <SchoolAboutFeature manifest={manifest} profile={records[0] ?? {}} locations={locations} />;
  }
  return <>
    {readResource && !embedded && !schoolCollectionOwnsHeading ? <header className="feature-intro"><p className="eyebrow">{manifest.site.name}</p><h1>{manifest.experience?.id === "law_firm" ? lawFeatureTitle(feature) : feature.title}</h1><p>{manifest.experience?.id === "law_firm" ? lawFeatureDescription(feature) : feature.description}</p></header> : null}
    <FeatureNavigation manifest={manifest} feature={feature} />
    {examples.length ? <SampleNotice /> : null}
    {readError ? <section className="section data-error" role="status"><h2>Content unavailable</h2><p>{manifest.preview ? readError : "This content is temporarily unavailable. Please try again later."}</p></section> : null}
    {readResource && !readError && (records.length || showSchoolResourceState || (!createResource && !embedded)) ? (
      manifest.experience?.id === "law_firm" && (
        (feature.module === "service_catalog" && readResource.key === "services") ||
        (feature.module === "team_management" && readResource.key === "team-members") ||
        (feature.module === "blog" && readResource.key === "posts")
      )
        ? <LawFeatureList manifest={manifest} moduleKey={feature.module} resourceKey={readResource.key} records={limit ? records.slice(0, limit) : records} />
        : <FeatureList manifest={manifest} feature={feature} resource={readResource} records={limit ? records.slice(0, limit) : records} embedded={embedded} relatedRecords={relatedRecords} />
    ) : null}
    {createResource && (!isSchoolAdmissions || canSubmitSchoolApplication) ? <PublicForm moduleKey={feature.module} resource={createResource} title={feature.submitLabel ?? feature.title} description={feature.description} submitLabel={feature.submitLabel} options={schoolApplicationOptions} headingLevel={embedded || readResource ? "h2" : "h1"} locale={String(manifest.experience?.settings?.locale ?? "en")} workflow={manifest.experience?.id === "law_firm" && feature.module === "contact_management" && createResource.key === "inquiries" ? "legal_inquiry" : undefined} /> : null}
  </>;
}
