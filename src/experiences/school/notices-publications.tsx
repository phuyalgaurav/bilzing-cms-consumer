"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, type ResolvedPublicFeature } from "@/lib/public-features";
import {
  formatSchoolFileSize,
  isCurrentSchoolRecord,
  orderSchoolNotices,
  schoolNoticeAttachments,
  schoolNoticeParagraphs,
  schoolPublicationFile,
  type PublicSchoolMedia,
  type SchoolRecord,
} from "@/experiences/school/notices";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function recordTitle(record: SchoolRecord) {
  return text(record.title) || text(record.name) || "Untitled";
}

function noticeIndexSummary(record: SchoolRecord) {
  const summary = text(record.summary);
  if (summary) return summary;
  const body = text(record.body);
  if (body.length <= 220) return body;
  const excerpt = body.slice(0, 217);
  const lastSpace = excerpt.lastIndexOf(" ");
  return `${excerpt.slice(0, lastSpace > 150 ? lastSpace : excerpt.length).trimEnd()}…`;
}

function noticeHasDistinctSummary(record: SchoolRecord) {
  const summary = text(record.summary).replace(/\s+/g, " ").toLowerCase();
  const body = text(record.body).replace(/\s+/g, " ").toLowerCase();
  return Boolean(summary && summary !== body);
}

function localeCode(record: SchoolRecord) {
  return text(record.locale) || "en";
}

function dateLabel(value: unknown, locale: string) {
  const raw = text(value);
  if (!raw) return "";
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
  const parsed = new Date(dateOnly ? `${raw}T00:00:00.000Z` : raw);
  if (Number.isNaN(parsed.valueOf()) || (dateOnly && parsed.toISOString().slice(0, 10) !== raw)) return "";
  try {
    return new Intl.DateTimeFormat(locale || "en", { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
  } catch {
    return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(parsed);
  }
}

function languageLabel(locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(locale) || locale;
  } catch {
    return locale;
  }
}

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

function useSchoolContentRefresh() {
  const router = useRouter();
  const [today, setToday] = useState("");
  useEffect(() => {
    let timeout = 0;
    let stopped = false;
    const refreshAtNextUtcDay = () => {
      if (stopped) return;
      setToday(todayUtc());
      const now = new Date();
      const nextUtcMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) + 1500;
      timeout = window.setTimeout(() => {
        if (stopped) return;
        router.refresh();
        refreshAtNextUtcDay();
      }, Math.max(1000, nextUtcMidnight - now.getTime()));
    };
    refreshAtNextUtcDay();
    return () => {
      stopped = true;
      window.clearTimeout(timeout);
    };
  }, [router]);
  return today;
}

export function SchoolContentExpiryRefresh() {
  useSchoolContentRefresh();
  return null;
}

function attachmentTitle(media: PublicSchoolMedia) {
  return media.title || (media.kind === "image" ? "Notice image" : "Notice attachment");
}

function attachmentKind(media: PublicSchoolMedia) {
  const mime = text(media.mime_type).toLowerCase();
  if (mime === "application/pdf") return "PDF";
  if (mime.includes("wordprocessingml")) return "DOCX";
  if (mime.includes("msword")) return "DOC";
  if (mime.includes("spreadsheetml")) return "XLSX";
  if (mime.includes("presentationml")) return "PPTX";
  const subtype = mime.split("/")[1]?.split(";")[0];
  return subtype ? subtype.slice(0, 8).toUpperCase() : "FILE";
}

function AttachmentLink({ media, title }: { media: PublicSchoolMedia; title: string }) {
  const size = formatSchoolFileSize(media.bytes);
  return <a className="school-file-link" href={media.url} target="_blank" rel="noopener noreferrer" type={media.mime_type} aria-label={`Open ${title}, ${attachmentKind(media)}${size ? `, ${size}` : ""}; opens in a new tab`}>
    <span className="school-file-icon" aria-hidden="true">{attachmentKind(media)}</span>
    <span><strong>{title}</strong><small>{[media.mime_type, size].filter(Boolean).join(" · ") || "Open published file"}</small></span>
    <span className="school-file-action" aria-hidden="true">Open ↗</span>
  </a>;
}

function NoticeAttachment({ manifest, media }: { manifest: Manifest; media: PublicSchoolMedia }) {
  if (media.kind === "image") {
    const resolved = resolveMedia(manifest, { media }, media.alt || attachmentTitle(media));
    if (resolved.asset && resolved.assetId && resolved.src) {
      const presentation = mediaPresentation(resolved, "(max-width: 760px) 100vw, 50vw");
      return <figure className="school-notice-attachment-image">
        <SafeCmsImage src={resolved.src} alt={resolved.alt || attachmentTitle(media)} sizes={presentation.sizes} className="school-notice-inline-image" placeholderClassName="school-notice-inline-placeholder school-image-placeholder" objectPosition={presentation.objectPosition} mediaId={resolved.assetId} placeholderColor={resolved.dominantColor} />
        {resolved.caption ? <figcaption>{resolved.caption}</figcaption> : media.credit ? <figcaption>{media.credit}</figcaption> : null}
        <a href={media.url} target="_blank" rel="noopener noreferrer">Open original image <span aria-hidden="true">↗</span></a>
      </figure>;
    }
  }
  return <AttachmentLink media={media} title={attachmentTitle(media)} />;
}

function currentRecords(records: SchoolRecord[], today: string) {
  return today ? records.filter((record) => isCurrentSchoolRecord(record, today)) : records;
}

export function SchoolNoticesIndex({ manifest, feature, records, embedded = false }: { manifest: Manifest; feature: ResolvedPublicFeature; records: SchoolRecord[]; embedded?: boolean }) {
  const today = useSchoolContentRefresh();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [locale, setLocale] = useState("all");
  const availableRecords = useMemo(() => orderSchoolNotices(currentRecords(records, today)), [records, today]);
  const categories = useMemo(() => [...new Set(availableRecords.map((record) => text(record.category)).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [availableRecords]);
  const locales = useMemo(() => [...new Set(availableRecords.map(localeCode))].sort(), [availableRecords]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return availableRecords.filter((record) => {
      if (category !== "all" && text(record.category) !== category) return false;
      if (locale !== "all" && localeCode(record) !== locale) return false;
      if (!needle) return true;
      return [recordTitle(record), record.category, record.summary, record.body]
        .some((value) => text(value).toLocaleLowerCase().includes(needle));
    });
  }, [availableRecords, category, locale, query]);

  const PageHeading = embedded ? "h2" : "h1";
  const ItemHeading = embedded ? "h3" : "h2";
  return <section className={`school-notices-page ${embedded ? "school-notices-page-embedded" : ""}`.trim()} aria-labelledby="school-notices-page-title">
    <header className="school-notices-page-heading">
      <p className="school-kicker">Stay informed</p>
      <PageHeading id="school-notices-page-title">{feature.title}</PageHeading>
      <p>{feature.description}</p>
    </header>
    {availableRecords.length ? <>
      <div className="school-notice-filters" role="search" aria-label="Filter school notices">
        <label>Search notices<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, topic or keyword" /></label>
        <label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label>Language<select value={locale} onChange={(event) => setLocale(event.target.value)}><option value="all">All languages</option>{locales.map((item) => <option key={item} value={item}>{languageLabel(item)}</option>)}</select></label>
        {(query || category !== "all" || locale !== "all") ? <button type="button" className="school-notice-filter-reset" onClick={() => { setQuery(""); setCategory("all"); setLocale("all"); }}>Clear filters</button> : null}
      </div>
      <p className="school-notice-result-count" role="status" aria-live="polite">{filtered.length} {filtered.length === 1 ? "notice" : "notices"}</p>
      {filtered.length ? <ol className="school-notice-archive">
        {filtered.map((record, index) => {
          const heading = recordTitle(record);
          const href = featureDetailHref(manifest, feature.module, "notices", record);
          const published = dateLabel(record.published_at, localeCode(record));
          const expiry = dateLabel(record.expires_at, localeCode(record));
          const attachments = schoolNoticeAttachments(record);
          const excerpt = noticeIndexSummary(record);
          return <li key={text(record.slug) || text(record.id) || heading}>
            <div className="school-notice-archive-date">{published ? <time dateTime={text(record.published_at)}>{published}</time> : <span>Notice</span>}{record.is_pinned === true ? <span className="school-notice-pinned">Pinned</span> : null}</div>
            <div className="school-notice-archive-copy">
              <div className="school-notice-archive-meta">{text(record.category) ? <span>{text(record.category)}</span> : null}<span lang={localeCode(record)}>{languageLabel(localeCode(record))}</span>{expiry ? <span>Available through <time dateTime={text(record.expires_at)}>{expiry}</time></span> : null}</div>
              <ItemHeading>{href ? <Link href={href}>{heading}</Link> : heading}</ItemHeading>
              {excerpt ? <p>{excerpt}</p> : null}
              {attachments.length ? <p className="school-notice-attachment-count">{attachments.length} {attachments.length === 1 ? "attachment" : "attachments"}</p> : null}
            </div>
            {href ? <Link className="school-notice-read-link" href={href} aria-label={`Read ${heading}`}>Read notice <span aria-hidden="true">↗</span></Link> : null}
          </li>;
        })}
      </ol> : <p className="school-notice-filter-empty" role="status">No notices match these filters. Clear filters to see all current notices.</p>}
    </> : <p className="school-notice-filter-empty" role="status">There are no current notices. Please check back for school updates.</p>}
  </section>;
}

export function SchoolNoticeDetail({ manifest, feature, record }: { manifest: Manifest; feature: ResolvedPublicFeature; record: SchoolRecord }) {
  const today = useSchoolContentRefresh();
  const heading = recordTitle(record);
  const attachments = schoolNoticeAttachments(record);
  if (today && !isCurrentSchoolRecord(record, today)) return <section className="school-notice-expired" role="status"><p className="school-kicker">Notice no longer available</p><h1>{heading}</h1><p>This notice is no longer current. Return to the notices list for the latest school information.</p><Link href={feature.path}>Browse current notices</Link></section>;
  return <article className="school-notice-detail">
    <Link className="school-notice-back" href={feature.path}>← All notices</Link>
    <header>
      <p className="school-kicker">{text(record.category) || feature.title}</p>
      <h1>{heading}</h1>
      <div className="school-notice-detail-meta">{text(record.published_at) ? <time dateTime={text(record.published_at)}>{dateLabel(record.published_at, localeCode(record))}</time> : null}<span lang={localeCode(record)}>{languageLabel(localeCode(record))}</span>{record.is_pinned === true ? <span className="school-notice-pinned">Pinned notice</span> : null}</div>
      {noticeHasDistinctSummary(record) ? <p className="school-notice-detail-summary">{text(record.summary)}</p> : null}
    </header>
    <div className="school-notice-detail-body">{schoolNoticeParagraphs(record.body).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 32)}`} lang={localeCode(record)}>{paragraph}</p>)}</div>
    {attachments.length ? <section className="school-notice-attachments" aria-labelledby="school-notice-attachments-title"><h2 id="school-notice-attachments-title">Related files and images</h2><div>{attachments.map((media) => <NoticeAttachment key={media.id} manifest={manifest} media={media} />)}</div></section> : null}
    {!text(record.body) && !attachments.length ? <p className="school-notice-detail-empty" role="status">The school has not added further details or attachments to this notice.</p> : null}
    <footer><Link href={feature.path}>← Back to current notices</Link></footer>
  </article>;
}

export function SchoolPublicationsIndex({ manifest, feature, records, embedded = false }: { manifest: Manifest; feature: ResolvedPublicFeature; records: SchoolRecord[]; embedded?: boolean }) {
  const today = useSchoolContentRefresh();
  const available = currentRecords(records, today);
  const PageHeading = embedded ? "h2" : "h1";
  const ItemHeading = embedded ? "h3" : "h2";
  return <section className={`school-publications-page ${embedded ? "school-publications-page-embedded" : ""}`.trim()} aria-labelledby="school-publications-page-title">
    <header className="school-publications-page-heading"><p className="school-kicker">School library</p><PageHeading id="school-publications-page-title">{feature.title}</PageHeading><p>{feature.description}</p></header>
    {available.length ? <ol className="school-publication-archive">
      {available.map((record, index) => {
        const heading = recordTitle(record);
        const href = featureDetailHref(manifest, feature.module, "publications", record);
        const file = schoolPublicationFile(record);
        const published = dateLabel(record.published_at, localeCode(record));
        const expires = dateLabel(record.expires_at, localeCode(record));
        return <li key={text(record.slug) || text(record.id) || heading}>
          <span className="school-publication-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div className="school-publication-copy"><p className="school-publication-category">{text(record.category) || "Publication"}</p><ItemHeading>{href ? <Link href={href}>{heading}</Link> : heading}</ItemHeading>{text(record.description) ? <p>{text(record.description)}</p> : null}<div className="school-publication-meta">{published ? <time dateTime={text(record.published_at)}>{published}</time> : null}<span lang={localeCode(record)}>{languageLabel(localeCode(record))}</span>{expires ? <span>Available through <time dateTime={text(record.expires_at)}>{expires}</time></span> : null}</div></div>
          {file ? <AttachmentLink media={file} title={file.title || `Open ${heading}`} /> : <span className="school-file-unavailable" role="status">File unavailable</span>}
          {href ? <Link className="school-publication-detail-link" href={href}>Details <span aria-hidden="true">↗</span></Link> : null}
        </li>;
      })}
    </ol> : <p className="school-publication-empty" role="status">No current publications are available. Please check back for new school resources.</p>}
  </section>;
}

export function SchoolPublicationDetail({ feature, record }: { feature: ResolvedPublicFeature; record: SchoolRecord }) {
  const today = useSchoolContentRefresh();
  const heading = recordTitle(record);
  const file = schoolPublicationFile(record);
  if (today && !isCurrentSchoolRecord(record, today)) return <section className="school-publication-expired" role="status"><p className="school-kicker">Publication no longer available</p><h1>{heading}</h1><p>This file is no longer published. Return to the publications list for current resources.</p><Link href={feature.path}>Browse current publications</Link></section>;
  const published = dateLabel(record.published_at, localeCode(record));
  const expires = dateLabel(record.expires_at, localeCode(record));
  return <article className="school-publication-detail">
    <Link className="school-notice-back" href={feature.path}>← All publications</Link>
    <header><p className="school-kicker">{text(record.category) || "School publication"}</p><h1>{heading}</h1><div className="school-publication-meta">{published ? <time dateTime={text(record.published_at)}>{published}</time> : null}<span lang={localeCode(record)}>{languageLabel(localeCode(record))}</span>{expires ? <span>Available through <time dateTime={text(record.expires_at)}>{expires}</time></span> : null}</div></header>
    {text(record.description) ? <div className="school-publication-description">{schoolNoticeParagraphs(record.description).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 32)}`} lang={localeCode(record)}>{paragraph}</p>)}</div> : <p className="school-publication-summary-missing">The school has not provided a description for this publication.</p>}
    {file ? <section className="school-publication-file" aria-labelledby="school-publication-file-title"><h2 id="school-publication-file-title">Published file</h2><AttachmentLink media={file} title={file.title || heading} /></section> : <p className="school-file-unavailable" role="status">The publication file is currently unavailable. Contact the school for an accessible copy.</p>}
    <footer><Link href={feature.path}>← Back to publications</Link></footer>
  </article>;
}
