import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, featureEnabled, manifestFeatures, type ResolvedPublicFeature } from "@/lib/public-features";

type RecordValue = Record<string, unknown>;

function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
function title(record: RecordValue) { return text(record.name) || text(record.title); }
function paragraphText(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && !Array.isArray(value)) return text((value as RecordValue).body);
  return "";
}
function stringList(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())) : [];
}
function contactPath(manifest: Manifest) {
  return manifestFeatures(manifest).find((feature) => feature.module === "contact_management" && feature.create === "inquiries" && feature.enabled !== false && featureEnabled(manifest, feature))?.path;
}

function LawImage({ manifest, record, portrait = false }: { manifest: Manifest; record: RecordValue; portrait?: boolean }) {
  const media = resolveMedia(manifest, record, title(record));
  if (!media.src) return null;
  const presentation = mediaPresentation(media, portrait ? "(max-width: 850px) 100vw, 38vw" : "(max-width: 850px) 100vw, 45vw");
  return <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} className={`law-detail-image ${portrait ? "law-detail-portrait" : ""}`} placeholderClassName="law-detail-image law-detail-placeholder" objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} priority />;
}

function TextParagraphs({ value }: { value: unknown }) {
  const content = paragraphText(value);
  return content ? <div className="law-detail-prose">{content.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : null;
}

function PracticeDetail({ manifest, feature, record, relatedLawyers }: { manifest: Manifest; feature: ResolvedPublicFeature; record: RecordValue; relatedLawyers: RecordValue[] }) {
  const scope = stringList(record.scope);
  const process = stringList(record.process);
  const linkedSlugs = stringList(record.related_practitioners);
  const lawyers = linkedSlugs.flatMap((slug) => { const match = relatedLawyers.find((lawyer) => lawyer.slug === slug); return match ? [match] : []; });
  const contact = contactPath(manifest);
  const hasLead = Boolean(resolveMedia(manifest, record, title(record)).src || paragraphText(record.content ?? record.body));
  return <article className="law-detail law-practice-detail">
    <Link className="law-detail-back" href={feature.path}>← All practice areas</Link>
    <header className="law-detail-heading"><p className="law-home-eyebrow">Practice area</p><h1>{title(record)}</h1>{text(record.description) ? <p>{text(record.description)}</p> : null}</header>
    <div className={`law-detail-content ${hasLead ? "" : "law-detail-content-no-lead"}`.trim()}>{hasLead ? <div><LawImage manifest={manifest} record={record} /><TextParagraphs value={record.content ?? record.body} /></div> : null}<aside className="law-detail-aside">
      {scope.length ? <section><h2>Scope of work</h2><ul>{scope.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></section> : null}
      {process.length ? <section><h2>How we work</h2><ol>{process.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ol></section> : null}
      {contact ? <Link className="law-detail-contact" href={contact}>Start a conversation ↗</Link> : null}
    </aside></div>
    {lawyers.length ? <section className="law-detail-related"><p className="law-home-eyebrow">People</p><h2>Relevant lawyers</h2><div>{lawyers.map((lawyer) => { const href = featureDetailHref(manifest, "team_management", "team-members", lawyer); return href ? <Link key={text(lawyer.slug)} href={href}><strong>{title(lawyer)}</strong>{text(lawyer.role) ? <span>{text(lawyer.role)}</span> : null}<span aria-hidden="true">↗</span></Link> : null; })}</div></section> : null}
  </article>;
}

function LawyerDetail({ manifest, feature, record }: { manifest: Manifest; feature: ResolvedPublicFeature; record: RecordValue }) {
  const groups = [
    ["Credentials", stringList(record.credentials)],
    ["Jurisdictions", stringList(record.jurisdictions)],
    ["Languages", stringList(record.languages)],
  ] as const;
  const contact = contactPath(manifest);
  return <article className="law-detail law-lawyer-detail">
    <Link className="law-detail-back" href={feature.path}>← All lawyers</Link>
    <div className="law-lawyer-header"><div><p className="law-home-eyebrow">People</p><h1>{title(record)}</h1>{text(record.role) ? <p className="law-lawyer-role">{text(record.role)}</p> : null}<TextParagraphs value={record.bio} /></div><LawImage manifest={manifest} record={record} portrait /></div>
    {groups.some(([, values]) => values.length) ? <dl className="law-lawyer-facts">{groups.filter(([, values]) => values.length).map(([label, values]) => <div key={label}><dt>{label}</dt><dd>{values.join(" · ")}</dd></div>)}</dl> : null}
    {contact ? <div className="law-detail-bottom-cta"><p>Need to discuss your matter?</p><Link href={contact}>Send an enquiry ↗</Link></div> : null}
  </article>;
}

function InsightDetail({ feature, record }: { feature: ResolvedPublicFeature; record: RecordValue }) {
  const content = record.content ?? record.body;
  const published = text(record.published_at);
  return <article className="law-detail law-insight-detail">
    <Link className="law-detail-back" href={feature.path}>← All insights</Link>
    <header><p className="law-home-eyebrow">{text(record.notice_category) || "Insight"}{published ? ` · ${published.slice(0, 10)}` : ""}</p><h1>{title(record)}</h1>{text(record.excerpt) ? <p>{text(record.excerpt)}</p> : null}</header>
    <TextParagraphs value={content} />
  </article>;
}

export function LawFeatureDetail({ manifest, feature, record, relatedLawyers = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; record: RecordValue; relatedLawyers?: RecordValue[] }) {
  if (feature.module === "service_catalog" && feature.read === "services") return <PracticeDetail manifest={manifest} feature={feature} record={record} relatedLawyers={relatedLawyers} />;
  if (feature.module === "team_management" && feature.read === "team-members") return <LawyerDetail manifest={manifest} feature={feature} record={record} />;
  if (feature.module === "blog" && feature.read === "posts") return <InsightDetail feature={feature} record={record} />;
  return null;
}
