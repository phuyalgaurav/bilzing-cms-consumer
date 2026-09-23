import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, manifestResource } from "@/lib/public-features";
import type { SchoolHomeData, SchoolRecord } from "@/experiences/school/data";
import { SchoolContentExpiryRefresh } from "@/experiences/school/notices-publications";
import { formatSchoolFileSize, schoolPublicationFile } from "@/experiences/school/notices";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function recordTitle(record: SchoolRecord) {
  return text(record.title) || text(record.name);
}

function image(manifest: Manifest, record: SchoolRecord, alt: string, className: string) {
  const media = resolveMedia(manifest, record, alt);
  if (!media.src || !media.assetId) return null;
  const presentation = mediaPresentation(media, "(max-width: 760px) 100vw, 44vw");
  return (
    <SafeCmsImage
      src={media.src}
      alt={media.alt}
      sizes={presentation.sizes}
      className={className}
      placeholderClassName={`${className} school-image-placeholder`}
      priority={presentation.priority}
      objectPosition={presentation.objectPosition}
      mediaId={media.assetId}
      placeholderColor={media.dominantColor}
    />
  );
}

function programmeMeta(record: SchoolRecord) {
  const award = text(record.award);
  const months = typeof record.duration_months === "number" ? record.duration_months : 0;
  const duration = months
    ? months % 12 === 0 ? `${months / 12} years` : `${months} months`
    : "";
  return [award, duration].filter(Boolean).join(" · ");
}

function dateLabel(value: unknown) {
  if (typeof value !== "string" || !value) return "";
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? ""
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function ProgrammeSection({ manifest, data }: { manifest: Manifest; data: SchoolHomeData }) {
  const programmes = data.programmes.filter((record) => recordTitle(record));
  if (!programmes.length) return null;
  return (
    <section className="school-home-programmes" aria-labelledby="school-programmes-title">
      <div className="school-home-section-head school-home-programmes-head">
        <div>
          <p className="school-kicker">Study options</p>
          <h2 id="school-programmes-title">Programmes and pathways</h2>
        </div>
        {data.paths.programmes && manifestResource(manifest, "admissions", "programs", "read") ? (
          <Link className="school-text-link" href={data.paths.programmes}>Explore all programmes <span aria-hidden="true">↗</span></Link>
        ) : null}
      </div>
      <div className="school-programme-grid">
        {programmes.map((record, index) => {
          const title = recordTitle(record);
          const href = featureDetailHref(manifest, "admissions", "programs", record);
          const media = resolveMedia(manifest, record, title);
          const detail = programmeMeta(record);
          return (
            <article className={`school-home-programme-card school-home-programme-card-${index + 1}`} key={text(record.slug) || title}>
              {media.src ? image(manifest, record, title, "school-home-programme-image") : <span className="school-programme-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
              <div className="school-home-programme-copy">
                {text(record.programme_type) ? <p className="school-home-programme-type">{text(record.programme_type).replaceAll("_", " ")}</p> : null}
                <h3>{href ? <Link href={href}>{title}</Link> : title}</h3>
                {detail ? <p className="school-home-programme-meta">{detail}</p> : null}
                {text(record.description) ? <p>{text(record.description)}</p> : null}
                {href ? <Link className="school-home-programme-link" href={href}>Programme details <span aria-hidden="true">→</span></Link> : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function PrincipalSection({ manifest, data }: { manifest: Manifest; data: SchoolHomeData }) {
  const record = data.principal;
  if (!record) return null;
  const title = recordTitle(record);
  const href = featureDetailHref(manifest, "team_management", "team-members", record);
  const authoredMessage = text(record.message);
  const message = authoredMessage || text(record.bio);
  const role = text(record.role);
  const portrait = resolveMedia(manifest, record, title ? `${title}, ${role || "school leader"}` : "School principal");
  if (!title || !message || !portrait.src || !portrait.assetId) return null;
  return (
    <section className="school-principal" aria-labelledby="school-principal-title">
      <div className="school-principal-image-wrap">
        {image(manifest, record, title ? `${title}, ${role || "school leader"}` : "School principal", "school-principal-image")}
      </div>
      <div className="school-principal-copy">
        <p className="school-kicker">From the school leadership</p>
        <h2 id="school-principal-title">{authoredMessage ? `A message from ${title || "our principal"}` : `${title || "School leadership"}, ${role || "school leader"}`}</h2>
        {message ? <p className="school-principal-message">{message}</p> : null}
        <p className="school-principal-name">{title}{role ? <span> · {role}</span> : null}</p>
        {href ? <Link className="school-text-link" href={href}>Meet the school team <span aria-hidden="true">↗</span></Link> : null}
      </div>
    </section>
  );
}

function NoticeSection({ manifest, data }: { manifest: Manifest; data: SchoolHomeData }) {
  const notices = data.notices.filter((record) => recordTitle(record));
  const publications = data.publications.filter((record) => recordTitle(record));
  if (!notices.length && !publications.length) return null;
  return (
    <section className="school-notice-publication" aria-labelledby="school-notices-title">
      <SchoolContentExpiryRefresh />
      {notices.length ? (
        <div className="school-notices-list">
          <div className="school-home-section-head">
            <div><p className="school-kicker">Stay informed</p><h2 id="school-notices-title">Notices</h2></div>
            {manifestResource(manifest, "blog", "notices", "read") ? <Link className="school-text-link" href={data.paths.notices}>All notices <span aria-hidden="true">↗</span></Link> : null}
          </div>
          <ol>
            {notices.map((record) => {
              const title = recordTitle(record);
              const href = featureDetailHref(manifest, "blog", "notices", record);
              const published = dateLabel(record.published_at);
              return (
                <li key={text(record.slug) || title}>
                  <span className="school-notice-date">{published || text(record.category) || "Notice"}</span>
                  <div><h3>{href ? <Link href={href}>{title}</Link> : title}</h3>{text(record.summary) ? <p>{text(record.summary)}</p> : null}</div>
                  {href ? <Link className="school-notice-arrow" href={href} aria-label={`Read ${title}`}>↗</Link> : null}
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
      {publications.length ? (
        <div className="school-publications">
          <div className="school-home-section-head">
            <div><p className="school-kicker">Useful documents</p><h2>Publications</h2></div>
            {manifestResource(manifest, "document_management", "publications", "read") ? <Link className="school-text-link" href={data.paths.publications}>All publications <span aria-hidden="true">↗</span></Link> : null}
          </div>
          <ul>
            {publications.map((record) => {
              const title = recordTitle(record);
              const media = schoolPublicationFile(record);
              const href = media?.url ?? "";
              const kind = media?.mime_type === "application/pdf" ? "PDF" : media?.mime_type?.split("/")[1]?.split(";")[0]?.slice(0, 8).toUpperCase() || "FILE";
              const size = formatSchoolFileSize(media?.bytes);
              return (
                <li key={text(record.slug) || title}>
                  <span className="school-publication-icon" aria-hidden="true">{kind}</span>
                  <div><strong>{title}</strong>{text(record.description) ? <small>{text(record.description)}</small> : null}{size ? <small>{size}</small> : null}</div>
                  {href ? <a href={href} target="_blank" rel="noopener noreferrer" type={media?.mime_type} aria-label={`Open ${title}${size ? `, ${size}` : ""}; opens in a new tab`}>Read ↗</a> : <span className="school-file-unavailable">File unavailable</span>}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

function GallerySection({ manifest, data }: { manifest: Manifest; data: SchoolHomeData }) {
  const records = data.gallery.filter((record) => {
    const media = resolveMedia(manifest, record, recordTitle(record));
    return Boolean(media.src && media.assetId);
  });
  if (!records.length) return null;
  return (
    <section className="school-gallery" aria-labelledby="school-gallery-title">
      <div className="school-home-section-head">
        <div><p className="school-kicker">Campus and community</p><h2 id="school-gallery-title">Life at school</h2></div>
        {manifestResource(manifest, "gallery", "gallery-items", "read") ? <Link className="school-text-link" href={data.paths.gallery}>View the gallery <span aria-hidden="true">↗</span></Link> : null}
      </div>
      <div className="school-gallery-grid" data-image-count={records.length}>
        {records.map((record, index) => {
          const title = recordTitle(record) || "School life";
          const media = resolveMedia(manifest, record, title);
          return (
            <figure className={`school-gallery-item school-gallery-item-${index + 1}`} key={text(record.slug) || title || index}>
              {image(manifest, record, media.alt || title, "school-gallery-image")}
              {title !== "School life" ? <figcaption>{title}</figcaption> : null}
            </figure>
          );
        })}
      </div>
    </section>
  );
}

export function SchoolHome({ manifest, data }: { manifest: Manifest; data: SchoolHomeData }) {
  const canReadProgrammes = Boolean(manifestResource(manifest, "admissions", "programs", "read"));
  return (
    <div className="school-home">
      {data.show.programmes && canReadProgrammes ? <ProgrammeSection manifest={manifest} data={data} /> : null}
      {data.show.principal && data.principal ? <PrincipalSection manifest={manifest} data={data} /> : null}
      {data.show.notices || data.show.publications ? <NoticeSection manifest={manifest} data={data} /> : null}
      {data.show.gallery ? <GallerySection manifest={manifest} data={data} /> : null}
      {data.show.admissions && data.paths.admissions ? (
        <section className="school-admissions-band" aria-labelledby="school-admissions-title">
          <div><p className="school-kicker">Admissions</p><h2 id="school-admissions-title">Find the right next step.</h2><p>Review the programmes, requirements and application information published by the school.</p></div>
          <Link href={data.paths.admissions}>Explore admissions <span aria-hidden="true">↗</span></Link>
        </section>
      ) : data.show.contact && data.paths.contact ? (
        <section className="school-admissions-band school-contact-band" aria-labelledby="school-contact-title">
          <div><p className="school-kicker">Questions?</p><h2 id="school-contact-title">Talk with the school.</h2><p>Use the published contact options to ask about programmes and next steps.</p></div>
          <Link href={data.paths.contact}>Contact the school <span aria-hidden="true">↗</span></Link>
        </section>
      ) : null}
    </div>
  );
}
