import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, featureEnabled, manifestFeatures } from "@/lib/public-features";

type RecordValue = Record<string, unknown>;
export type LawHomeData = {
  practices: RecordValue[];
  lawyers: RecordValue[];
  insights: RecordValue[];
  showPractices: boolean;
  showLawyers: boolean;
  showInsights: boolean;
};

function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }
function title(record: RecordValue) { return text(record.name) || text(record.title); }
function summary(record: RecordValue) { return text(record.description) || text(record.excerpt) || text(record.bio); }
function featurePath(manifest: Manifest, moduleKey: string, resourceKey?: string, createKey?: string) {
  return manifestFeatures(manifest).find((feature) => feature.module === moduleKey && feature.read === resourceKey && feature.create === createKey && feature.enabled !== false && featureEnabled(manifest, feature))?.path;
}

function Portrait({ manifest, lawyer }: { manifest: Manifest; lawyer: RecordValue }) {
  const media = resolveMedia(manifest, lawyer, title(lawyer));
  if (!media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 800px) 100vw, 38vw");
  return <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} className="law-home-portrait" placeholderClassName="law-home-portrait law-home-portrait-placeholder" objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} />;
}

export function LawHome({ manifest, data }: { manifest: Manifest; data: LawHomeData }) {
  const practicesPath = featurePath(manifest, "service_catalog", "services") ?? "";
  const lawyersPath = featurePath(manifest, "team_management", "team-members") ?? "";
  const insightsPath = featurePath(manifest, "blog", "posts") ?? "";
  const contactPath = featurePath(manifest, "contact_management", undefined, "inquiries") ?? "";
  const practices = data.showPractices && practicesPath ? data.practices.slice(0, 5) : [];
  const lawyers = data.showLawyers && lawyersPath ? data.lawyers.slice(0, 2) : [];
  const insights = data.showInsights && insightsPath ? data.insights.slice(0, 3) : [];
  const lawyersHavePortraits = lawyers.some((lawyer) => Boolean(resolveMedia(manifest, lawyer, title(lawyer)).src));
  if (!practices.length && !lawyers.length && !insights.length && !contactPath) return null;

  return <div className="law-home">
    {practices.length ? <section className="law-home-section law-home-practices" aria-labelledby="law-practices-heading">
      <div className="law-home-section-intro"><p className="law-home-eyebrow">01 / Expertise</p><h2 id="law-practices-heading">Practice areas</h2><p>Find the work most relevant to your situation.</p>{practicesPath ? <Link href={practicesPath}>All practice areas <span aria-hidden="true">↗</span></Link> : null}</div>
      <ol>{practices.map((record, index) => { const href = featureDetailHref(manifest, "service_catalog", "services", record) || practicesPath; return <li key={text(record.slug) || index}><Link href={href}><span className="law-home-index">{String(index + 1).padStart(2, "0")}</span><span><strong>{title(record)}</strong>{summary(record) ? <small>{summary(record)}</small> : null}</span><span aria-hidden="true">↗</span></Link></li>; })}</ol>
    </section> : null}
    {lawyers.length ? <section className={`law-home-section law-home-people ${lawyersHavePortraits ? "" : "law-home-people-no-image"}`.trim()} aria-labelledby="law-people-heading">
      <div className="law-home-people-intro"><p className="law-home-eyebrow">02 / People</p><h2 id="law-people-heading">The people behind the work.</h2><p>Meet the practitioners whose approved profiles are available to read.</p>{lawyersPath ? <Link href={lawyersPath}>Meet the team <span aria-hidden="true">↗</span></Link> : null}</div>
      <div className="law-home-people-grid">{lawyers.map((lawyer, index) => { const href = featureDetailHref(manifest, "team_management", "team-members", lawyer) || lawyersPath; const profileSummary = summary(lawyer); const jurisdictions = Array.isArray(lawyer.jurisdictions) ? lawyer.jurisdictions.filter((value): value is string => typeof value === "string").slice(0, 2) : []; return <Link href={href} className="law-home-person" key={text(lawyer.slug) || index}><Portrait manifest={manifest} lawyer={lawyer} /><span>{text(lawyer.role) || "Profile"}</span><strong>{title(lawyer)}</strong>{profileSummary ? <p>{profileSummary}</p> : null}{jurisdictions.length ? <small>{jurisdictions.join(" · ")}</small> : null}<span className="law-home-person-link">View profile ↗</span></Link>; })}</div>
    </section> : null}
    {insights.length ? <section className="law-home-section law-home-insights" aria-labelledby="law-insights-heading"><div className="law-home-section-intro"><p className="law-home-eyebrow">03 / Perspectives</p><h2 id="law-insights-heading">Insights</h2>{insightsPath ? <Link href={insightsPath}>All insights <span aria-hidden="true">↗</span></Link> : null}</div><div className="law-home-insights-list">{insights.map((record, index) => { const href = featureDetailHref(manifest, "blog", "posts", record) || insightsPath; return <article key={text(record.slug) || index}><span>{text(record.notice_category) || "Insight"}</span><h3><Link href={href}>{title(record)}</Link></h3>{summary(record) ? <p>{summary(record)}</p> : null}</article>; })}</div></section> : null}
    {contactPath ? <section className="law-home-contact"><p className="law-home-eyebrow">Start a conversation</p><h2>Tell us what you need help with.</h2><Link href={contactPath}>Send an enquiry <span aria-hidden="true">↗</span></Link></section> : null}
  </div>;
}
