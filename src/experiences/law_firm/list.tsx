import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { resolveMedia, mediaPresentation } from "@/lib/media";
import { featureDetailHref } from "@/lib/public-features";

type RecordValue = Record<string, unknown>;
function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
function title(record: RecordValue) { return text(record.name) || text(record.title); }
function summary(record: RecordValue) { return text(record.description) || text(record.excerpt) || text(record.bio); }

function LawListImage({ manifest, record }: { manifest: Manifest; record: RecordValue }) {
  const media = resolveMedia(manifest, record, title(record));
  if (!media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 800px) 100vw, 30vw");
  return <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} className="law-list-image" placeholderClassName="law-list-image law-list-placeholder" objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} />;
}

export function LawFeatureList({ manifest, moduleKey, resourceKey, records }: { manifest: Manifest; moduleKey: string; resourceKey: string; records: RecordValue[] }) {
  if (!records.length) return <section className="law-list-empty"><h2>Updates in progress</h2><p>The site team has not published this collection yet.</p></section>;
  if (moduleKey === "service_catalog" && resourceKey === "services") return <section className="law-list law-list-practices" aria-label="Practice areas"><ol>{records.map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resourceKey, record); return <li key={text(record.slug) || index}><span>{String(index + 1).padStart(2, "0")}</span><div><h2>{href ? <Link href={href}>{title(record)}</Link> : title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}</div>{href ? <Link href={href} className="law-list-arrow" aria-label={`Read about ${title(record)}`}>↗</Link> : null}</li>; })}</ol></section>;
  if (moduleKey === "team_management" && resourceKey === "team-members") return <section className="law-list law-list-lawyers" aria-label="Lawyers">{records.map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resourceKey, record); const media = resolveMedia(manifest, record, title(record)); return <article className={media.src ? "" : "law-list-no-image"} key={text(record.slug) || index}><LawListImage manifest={manifest} record={record} /><div><span>{text(record.role) || "Profile"}</span><h2>{href ? <Link href={href}>{title(record)}</Link> : title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}{href ? <Link href={href} className="law-list-profile-link">View profile ↗</Link> : null}</div></article>; })}</section>;
  if (moduleKey === "blog" && resourceKey === "posts") return <section className="law-list law-list-insights" aria-label="Insights">{records.map((record, index) => { const href = featureDetailHref(manifest, moduleKey, resourceKey, record); return <article key={text(record.slug) || index}><div><span>{text(record.notice_category) || "Insight"}</span>{text(record.published_at) ? <time dateTime={text(record.published_at)}>{text(record.published_at).slice(0, 10)}</time> : null}</div><h2>{href ? <Link href={href}>{title(record)}</Link> : title(record)}</h2>{summary(record) ? <p>{summary(record)}</p> : null}{href ? <Link href={href} className="law-list-profile-link">Read insight ↗</Link> : null}</article>; })}</section>;
  return null;
}
