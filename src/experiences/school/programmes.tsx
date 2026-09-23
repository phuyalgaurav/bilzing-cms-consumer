import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, manifestFeatures, manifestResource, type ResolvedPublicFeature } from "@/lib/public-features";
import { applicationWindowState, type ApplicationWindowState } from "@/experiences/school/page-kind";
import { schoolProgrammeTitle } from "@/experiences/school/admissions";

type RecordValue = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function programmeType(value: unknown) {
  return text(value).replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function durationLabel(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return "";
  return value % 12 === 0 ? `${value / 12} ${value === 12 ? "year" : "years"}` : `${value} months`;
}

function dateLabel(value: unknown, locale: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value
    ? ""
    : new Intl.DateTimeFormat(locale || "en", { dateStyle: "medium", timeZone: "UTC" }).format(date);
}

function applicationLabel(record: RecordValue, state = applicationWindowState(record.application_start, record.application_end)) {
  const locale = text(record.locale) || "en";
  const start = dateLabel(record.application_start, locale);
  const end = dateLabel(record.application_end, locale);
  if (state === "closed") return end ? `Applications closed ${end}` : "Applications closed";
  if (state === "upcoming") return start ? `Applications open ${start}` : "Applications open soon";
  if (state === "open") return end ? `Applications open until ${end}` : "Applications open";
  return "Application dates not published";
}

function mediaImage(manifest: Manifest, record: RecordValue, alt: string, className: string) {
  const media = resolveMedia(manifest, record, alt);
  if (!media.asset || !media.assetId || !media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 760px) 100vw, 32vw");
  return <SafeCmsImage
    src={media.src}
    alt={media.alt}
    sizes={presentation.sizes}
    className={className}
    placeholderClassName={`${className} school-image-placeholder`}
    objectPosition={presentation.objectPosition}
    mediaId={media.assetId}
    placeholderColor={media.dominantColor}
  />;
}

function requirements(value: unknown) {
  return text(value).split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
}

function competencies(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && Boolean(item.trim())).map((item) => item.trim())
    : [];
}

function stages(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is RecordValue => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];
}

function subjects(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is RecordValue => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];
}

function featuredCaption(record: RecordValue) {
  const featured = record.featured_media;
  return featured && typeof featured === "object" && !Array.isArray(featured)
    ? text((featured as RecordValue).caption)
    : "";
}

function stageHeading(stage: RecordValue, index: number) {
  const title = text(stage.title);
  const year = typeof stage.year_number === "number" ? `Year ${stage.year_number}` : "";
  const semester = typeof stage.semester_number === "number" ? `Semester ${stage.semester_number}` : "";
  const label = [year, semester].filter((part) => part && !title.toLowerCase().includes(part.toLowerCase())).join(" · ");
  return { title: title || label || `Curriculum stage ${index + 1}`, label };
}

export function schoolAdmissionsContactPath(manifest: Manifest) {
  if (!manifestResource(manifest, "contact_management", "inquiries", "create")) return "";
  return manifestFeatures(manifest).find((feature) =>
    feature.module === "contact_management" && feature.create === "inquiries" && feature.enabled !== false,
  )?.path ?? "";
}

export function SchoolAdmissionsContactPrompt({ manifest }: { manifest: Manifest }) {
  const contactPath = schoolAdmissionsContactPath(manifest);
  if (!contactPath) return null;
  const nepali = String(manifest.experience?.settings?.locale ?? "en").toLowerCase().split(/[-_]/, 1)[0] === "ne";
  return <aside className="school-admissions-contact-prompt">
    <div><p className="school-kicker">{nepali ? "प्रवेश सहायता" : "Admissions help"}</p>
      <h2>{nepali ? "भर्ना मिति वा योग्यताबारे सोध्नुहोस्" : "Questions about intake dates or eligibility?"}</h2>
      <p>{nepali ? "विद्यालयले आवेदन अवधि प्रकाशित नगरेसम्म, हालको प्रवेश अवस्थाबारे सोझै विद्यालयसँग पुष्टि गर्नुहोस्।" : "If an application period is not published, contact the school to confirm whether a current intake is accepting applications."}</p>
    </div>
    <Link href={contactPath}>{nepali ? "प्रवेशसम्बन्धी सोधपुछ" : "Ask admissions"} <span aria-hidden="true">↗</span></Link>
  </aside>;
}

export function SchoolProgrammesIndex({
  manifest,
  records,
  heading = "Programmes and pathways",
  description,
  showContactPrompt = true,
}: {
  manifest: Manifest;
  records: RecordValue[];
  heading?: string;
  description?: string;
  showContactPrompt?: boolean;
}) {
  const programmes = records.filter((record) => schoolProgrammeTitle(record));
  const hasUnconfirmedIntake = programmes.some((record) => applicationWindowState(record.application_start, record.application_end) !== "open");
  return <section className="school-programme-route-index" aria-labelledby="school-programme-index-title">
    <header className="school-programme-route-index-heading">
      <p className="school-kicker">Learning pathways</p>
      <h2 id="school-programme-index-title">{heading}</h2>
      {description ? <p>{description}</p> : null}
    </header>
    {programmes.length ? <div className="school-programme-route-list">
      {programmes.map((record, index) => {
        const title = schoolProgrammeTitle(record);
        const href = featureDetailHref(manifest, "admissions", "programs", record);
        const media = mediaImage(manifest, record, title, "school-programme-route-image");
        const meta = [programmeType(record.programme_type), text(record.award), durationLabel(record.duration_months)].filter(Boolean);
        const state = applicationWindowState(record.application_start, record.application_end);
        return <article key={text(record.slug) || text(record.id) || title}>
          <span className="school-programme-route-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          {media ? href
            ? <Link className="school-programme-route-media" href={href}>{media}</Link>
            : <div className="school-programme-route-media">{media}</div>
            : null}
          <div className="school-programme-route-copy">
            {text(record.programme_type) ? <p className="school-programme-route-type">{programmeType(record.programme_type)}</p> : null}
            <h3>{href ? <Link href={href}>{title}</Link> : title}</h3>
            {text(record.description) ? <p>{text(record.description)}</p> : null}
            {meta.length ? <ul className="school-programme-route-meta">{meta.map((item) => <li key={item}>{item}</li>)}</ul> : null}
            <p className={`school-programme-application-state school-programme-application-${state}`}>
              {applicationLabel(record, state)}
            </p>
          </div>
          {href ? <Link className="school-programme-route-link" href={href}>Programme details <span aria-hidden="true">↗</span></Link> : null}
        </article>;
      })}
    </div> : <p className="school-programme-route-empty" role="status">The school has not published programme details yet.</p>}
    {showContactPrompt && (hasUnconfirmedIntake || !programmes.length) ? <SchoolAdmissionsContactPrompt manifest={manifest} /> : null}
  </section>;
}

export function SchoolProgrammeDetail({
  manifest,
  feature,
  record,
  hasApplicationForm,
}: {
  manifest: Manifest;
  feature: ResolvedPublicFeature;
  record: RecordValue;
  hasApplicationForm: boolean;
}) {
  const title = schoolProgrammeTitle(record) || feature.title;
  const media = mediaImage(manifest, record, title, "school-programme-detail-image");
  const state = applicationWindowState(record.application_start, record.application_end);
  const requirementsList = requirements(record.requirements);
  const competencyList = competencies(record.competencies);
  const curriculum = stages(record.curriculum_stages);
  const contactPath = schoolAdmissionsContactPath(manifest);
  const metadata = [
    text(record.award) ? { label: "Award", value: text(record.award) } : null,
    durationLabel(record.duration_months) ? { label: "Duration", value: durationLabel(record.duration_months) } : null,
    text(record.programme_type) ? { label: "Programme type", value: programmeType(record.programme_type) } : null,
  ].filter((item): item is { label: string; value: string } => Boolean(item));

  return <article className="school-programme-route-detail">
    <Link className="school-programme-route-back" href={feature.path}>← All programmes</Link>
    <header className="school-programme-route-detail-heading">
      <p className="school-kicker">{programmeType(record.programme_type) || "Programme"}</p>
      <h1>{title}</h1>
      {text(record.description) ? <p>{text(record.description)}</p> : null}
    </header>
    <div className={`school-programme-route-overview ${media ? "has-media" : ""}`.trim()}>
      {media ? <figure>{media}{featuredCaption(record) ? <figcaption>{featuredCaption(record)}</figcaption> : null}</figure> : null}
      <div className="school-programme-route-overview-copy">
        {metadata.length ? <dl>{metadata.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl> : null}
        {requirementsList.length ? <section aria-labelledby="school-programme-requirements-title">
          <h2 id="school-programme-requirements-title">Entry requirements</h2>
          {requirementsList.map((item, index) => <p key={index}>{item}</p>)}
        </section> : null}
        <p className={`school-programme-application-state school-programme-application-${state}`}>
          {applicationLabel(record, state)}
        </p>
        {hasApplicationForm ? <a className="school-programme-apply" href="#school-application">Apply to this programme <span aria-hidden="true">↓</span></a> : null}
        {!hasApplicationForm && contactPath
          ? <Link className="school-programme-apply" href={contactPath}>{state === "closed" ? "Ask about a future intake" : state === "upcoming" ? "Ask about admissions" : state === "unspecified" ? "Ask whether applications are open" : "Ask the admissions office"} <span aria-hidden="true">↗</span></Link>
          : null}
      </div>
    </div>
    {competencyList.length ? <section className="school-programme-route-competencies" aria-labelledby="school-programme-competencies-title">
      <p className="school-kicker">Learning outcomes</p>
      <h2 id="school-programme-competencies-title">What students will develop</h2>
      <ul>{competencyList.map((item) => <li key={item}>{item}</li>)}</ul>
    </section> : null}
    <section className="school-programme-route-curriculum" aria-labelledby="school-programme-curriculum-title">
      <div className="school-programme-route-section-heading">
        <p className="school-kicker">Course structure</p>
        <h2 id="school-programme-curriculum-title">Curriculum</h2>
      </div>
      {curriculum.length ? <div className="school-programme-curriculum-stages">
        {curriculum.map((stage, stageIndex) => {
          const heading = stageHeading(stage, stageIndex);
          const stageSubjects = subjects(stage.subjects);
          return <section className="school-programme-curriculum-stage" key={`${heading.title}-${stageIndex}`}>
            <header><h3>{heading.title}</h3>{heading.label ? <p>{heading.label}</p> : null}</header>
            {stageSubjects.length ? <div className="school-programme-curriculum-scroll" role="region" aria-label={`${heading.title} subjects`} tabIndex={0}>
              <table>
                <thead><tr><th scope="col">Subject</th><th scope="col">Code</th><th scope="col">Theory hours</th><th scope="col">Practical hours</th><th scope="col">Maximum marks</th><th scope="col">Pass marks</th></tr></thead>
                <tbody>{stageSubjects.map((subject, subjectIndex) => <tr key={`${text(subject.code)}-${text(subject.title)}-${subjectIndex}`}>
                  <th scope="row">{text(subject.title) || "Subject"}</th>
                  <td>{text(subject.code) || "—"}</td>
                  <td>{typeof subject.theory_hours === "number" ? subject.theory_hours : "—"}</td>
                  <td>{typeof subject.practical_hours === "number" ? subject.practical_hours : "—"}</td>
                  <td>{subject.maximum_marks !== null && subject.maximum_marks !== undefined ? String(subject.maximum_marks) : "—"}</td>
                  <td>{subject.pass_marks !== null && subject.pass_marks !== undefined ? String(subject.pass_marks) : "—"}</td>
                </tr>)}</tbody>
              </table>
            </div> : <p className="school-programme-curriculum-empty">Subject details have not been published for this stage.</p>}
          </section>;
        })}
      </div> : <p className="school-programme-curriculum-empty" role="status">Detailed curriculum information has not been published for this programme yet.</p>}
    </section>
    {state === "closed" ? <p className="school-programme-closed-note" role="status">Applications for this intake are closed. Contact the school for future intake information.</p> : null}
  </article>;
}
