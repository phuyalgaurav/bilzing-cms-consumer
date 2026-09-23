import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, type ResolvedPublicFeature } from "@/lib/public-features";
import { isSchoolMediaRightsCurrent, isSchoolNamedPortrait } from "@/experiences/school/page-kind";
import type { SchoolCommunityImage, SchoolGalleryCard, SchoolStaffPerson, SchoolStoryCard } from "@/experiences/school/community-interactions";
import { SchoolGallery, SchoolNewsArchive, SchoolStaffDirectory } from "@/experiences/school/community-interactions";

type RecordValue = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function recordName(record: RecordValue) {
  return text(record.name) || text(record.title) || "Untitled";
}

function asStringList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) return [item.trim()];
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as RecordValue;
    const label = text(row.label) || text(row.name) || text(row.title);
    return label ? [label] : [];
  });
}

function safeImage(manifest: Manifest, record: RecordValue, fallbackAlt: string): SchoolCommunityImage | undefined {
  const resolved = resolveMedia(manifest, record, fallbackAlt);
  const asset = resolved.asset;
  if (!asset || !resolved.assetId || asset.id !== resolved.assetId || !resolved.src) return undefined;
  if (!isSchoolMediaRightsCurrent(asset.rights_status, asset.rights_expires_at)) return undefined;
  const presentation = mediaPresentation(resolved, "(max-width: 760px) 100vw, 50vw");
  return {
    id: asset.id,
    src: resolved.src,
    alt: resolved.alt,
    caption: resolved.caption,
    credit: resolved.credit,
    sizes: presentation.sizes,
    objectPosition: presentation.objectPosition,
    dominantColor: resolved.dominantColor,
  };
}

function relationId(value: unknown) {
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const row = value as RecordValue;
  return text(row.id) || text(row.slug);
}

function departmentName(person: RecordValue, departments: RecordValue[]) {
  const relation = person.department;
  if (relation && typeof relation === "object" && !Array.isArray(relation)) {
    const row = relation as RecordValue;
    const directName = text(row.name) || text(row.title);
    if (directName) return directName;
  }
  const id = relationId(relation);
  if (!id) return "";
  const match = departments.find((department) => [department.id, department.slug].some((value) => value !== undefined && String(value) === id));
  return match ? recordName(match) : /^\d+$/.test(id) ? "" : id;
}

export function SchoolStaffCollection({ manifest, feature, records, departments = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; records: RecordValue[]; departments?: RecordValue[] }) {
  const people: SchoolStaffPerson[] = records.flatMap((record, index) => {
    const name = recordName(record);
    const identifier = text(record.slug) || text(record.id) || `${name}-${index}`;
    const candidate = safeImage(manifest, record, name);
    const portrait = candidate && isSchoolNamedPortrait(name, candidate.alt) ? candidate : undefined;
    const credentials = asStringList(record.credentials).slice(0, 6);
    return [{
      id: identifier,
      name,
      role: text(record.role),
      department: departmentName(record, departments),
      bio: text(record.bio),
      credentials,
      href: featureDetailHref(manifest, feature.module, feature.read ?? "team-members", record),
      portrait,
    }];
  });
  return <SchoolStaffDirectory people={people} />;
}

function storyTags(record: RecordValue) {
  return asStringList(record.tags).slice(0, 6);
}

function storyCategory(record: RecordValue) {
  return text(record.category) || text(record.notice_category);
}

function storySummary(record: RecordValue) {
  return text(record.excerpt) || text(record.description) || text(record.summary);
}

function storyImage(manifest: Manifest, record: RecordValue) {
  const image = safeImage(manifest, record, recordName(record));
  return image;
}

function storyDate(value: unknown) {
  const raw = text(value);
  const date = new Date(raw);
  if (!raw || Number.isNaN(date.valueOf())) return { dateTime: "", dateLabel: "" };
  return {
    dateTime: date.toISOString(),
    dateLabel: new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date),
  };
}

function currentStory(record: RecordValue, now = Date.now()) {
  if (text(record.status) && text(record.status) !== "published") return false;
  if (text(record.visibility) && text(record.visibility) !== "public") return false;
  const publishedAt = text(record.published_at);
  if (!publishedAt) return true;
  const date = new Date(publishedAt);
  return !Number.isNaN(date.valueOf()) && date.valueOf() <= now;
}

function storyCard(manifest: Manifest, feature: ResolvedPublicFeature, record: RecordValue): SchoolStoryCard {
  const date = storyDate(record.published_at);
  return {
    id: text(record.slug) || text(record.id) || recordName(record),
    title: recordName(record),
    href: featureDetailHref(manifest, feature.module, feature.read ?? "posts", record) || feature.path,
    ...date,
    category: storyCategory(record),
    tags: storyTags(record),
    summary: storySummary(record),
    image: storyImage(manifest, record),
  };
}

export function SchoolNewsCollection({ manifest, feature, records, heading, description, embedded = false }: { manifest: Manifest; feature: ResolvedPublicFeature; records: RecordValue[]; heading: string; description?: string; embedded?: boolean }) {
  const stories = records.filter((record) => currentStory(record)).map((record) => storyCard(manifest, feature, record))
    .sort((a, b) => (b.dateTime || "").localeCompare(a.dateTime || ""));
  return <SchoolNewsArchive stories={stories} heading={heading} description={description ?? ""} embedded={embedded} />;
}

function storyBody(record: RecordValue) {
  if (typeof record.body === "string") return text(record.body);
  const content = record.content;
  if (typeof content === "string") return text(content);
  if (content && typeof content === "object" && !Array.isArray(content)) return text((content as RecordValue).body);
  return "";
}

function paragraphs(value: string) {
  return value.split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

function normalizedCopy(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function SchoolNewsDetail({ feature, record, manifest }: { feature: ResolvedPublicFeature; record: RecordValue; manifest: Manifest }) {
  const title = recordName(record);
  const excerpt = storySummary(record);
  const body = storyBody(record);
  const distinctBody = normalizedCopy(body) === normalizedCopy(excerpt) ? "" : body;
  const date = storyDate(record.published_at);
  const image = storyImage(manifest, record);
  const tags = storyTags(record);
  return <article className="school-news-detail">
    <Link className="school-news-back" href={feature.path}>← Back to school news</Link>
    <header><p className="school-kicker">{storyCategory(record) || "School news"}</p><h1>{title}</h1>{date.dateTime && date.dateLabel ? <time dateTime={date.dateTime}>{date.dateLabel}</time> : null}{excerpt && normalizedCopy(excerpt) !== normalizedCopy(body) ? <p className="school-news-detail-summary">{excerpt}</p> : null}{tags.length ? <ul className="school-news-tags" aria-label="Topics">{tags.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}</ul> : null}</header>
    {image ? <figure className="school-news-detail-figure"><SafeCmsImage src={image.src} alt={image.alt} sizes="(max-width: 800px) 100vw, 1120px" priority objectPosition={image.objectPosition} mediaId={image.id} placeholderColor={image.dominantColor} className="school-news-detail-image" placeholderClassName="school-news-detail-image school-image-placeholder" />{image.caption || image.credit ? <figcaption>{image.caption || image.credit}</figcaption> : null}</figure> : null}
    {distinctBody ? <div className="school-news-detail-body">{paragraphs(distinctBody).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</div> : !excerpt ? <p className="school-content-empty-inline">The school has not added the full story yet.</p> : null}
  </article>;
}

export function SchoolStaffProfile({ manifest, feature, record, departments = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; record: RecordValue; departments?: RecordValue[] }) {
  const name = recordName(record);
  const role = text(record.role);
  const image = safeImage(manifest, record, name);
  const portrait = image && isSchoolNamedPortrait(name, image.alt) ? image : undefined;
  const credentials = asStringList(record.credentials).slice(0, 8);
  const department = departmentName(record, departments);
  return <article className={`school-staff-profile ${portrait ? "has-portrait" : "no-portrait"}`.trim()}>
    <Link className="school-staff-profile-back" href={feature.path}>← Back to school staff</Link>
    <div className="school-staff-profile-grid">
      {portrait ? <figure><SafeCmsImage src={portrait.src} alt={portrait.alt} sizes="(max-width: 760px) 100vw, 40vw" priority objectPosition={portrait.objectPosition} mediaId={portrait.id} placeholderColor={portrait.dominantColor} className="school-staff-profile-image" placeholderClassName="school-staff-profile-image school-image-placeholder" />{portrait.caption || portrait.credit ? <figcaption>{portrait.caption || portrait.credit}</figcaption> : null}</figure> : <div className="school-staff-profile-monogram" aria-hidden="true">{name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => Array.from(part)[0]?.toLocaleUpperCase() ?? "").join("")}</div>}
      <div className="school-staff-profile-copy"><p className="school-kicker">{[role || "School staff", department].filter(Boolean).join(" · ")}</p><h1>{name}</h1>{text(record.bio) ? <div className="school-staff-profile-bio">{paragraphs(text(record.bio)).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p className="school-content-empty-inline">The school has not added a profile description yet.</p>}{credentials.length ? <section aria-labelledby="school-staff-credentials-title"><h2 id="school-staff-credentials-title">Qualifications and experience</h2><ul>{credentials.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></section> : null}</div>
    </div>
  </article>;
}

export function SchoolGalleryCollection({ manifest, feature, records, albums = [], heading, description, embedded = false }: { manifest: Manifest; feature: ResolvedPublicFeature; records: RecordValue[]; albums?: RecordValue[]; heading: string; description?: string; embedded?: boolean }) {
  const albumNames = new Map(albums.map((album) => [String(album.id ?? album.slug ?? ""), recordName(album)]));
  const images: SchoolGalleryCard[] = records.flatMap((record) => {
    if (text(record.media_type) && text(record.media_type) !== "image") return [];
    const image = safeImage(manifest, record, text(record.alt_text) || recordName(record));
    if (!image) return [];
    const rawAlbum = record.album;
    const relation = rawAlbum && typeof rawAlbum === "object" && !Array.isArray(rawAlbum) ? rawAlbum as RecordValue : undefined;
    const albumId = relation ? String(relation.id ?? relation.slug ?? "") : String(rawAlbum ?? "");
    const album = (relation && recordName(relation) !== "Untitled" ? recordName(relation) : "") || albumNames.get(albumId) || (albumId && !/^\d+$/.test(albumId) ? albumId : "");
    return [{
      id: text(record.slug) || text(record.id) || image.id,
      title: recordName(record),
      href: featureDetailHref(manifest, feature.module, feature.read ?? "gallery-items", record),
      album,
      image,
    }];
  });
  return <SchoolGallery images={images} heading={heading} description={description ?? ""} embedded={embedded} />;
}

export function SchoolGalleryDetail({ manifest, feature, record, albums = [] }: { manifest: Manifest; feature: ResolvedPublicFeature; record: RecordValue; albums?: RecordValue[] }) {
  const image = safeImage(manifest, record, text(record.alt_text) || recordName(record));
  const albumRelation = record.album && typeof record.album === "object" && !Array.isArray(record.album) ? record.album as RecordValue : undefined;
  const albumId = albumRelation ? String(albumRelation.id ?? albumRelation.slug ?? "") : String(record.album ?? "");
  const matchedAlbum = albums.find((row) => String(row.id ?? row.slug ?? "") === albumId);
  const album = (albumRelation && recordName(albumRelation) !== "Untitled" ? recordName(albumRelation) : "") || (matchedAlbum ? recordName(matchedAlbum) : "") || text(record.album_name);
  if (!image || (text(record.media_type) && text(record.media_type) !== "image")) {
    return <section className="school-content-empty" role="status"><p className="school-kicker">School gallery</p><h1>{recordName(record)}</h1><p>This media item does not have a supported, published image.</p><Link href={feature.path}>Browse the school gallery</Link></section>;
  }
  return <article className="school-gallery-detail">
    <Link className="school-gallery-back" href={feature.path}>← Back to the gallery</Link>
    <header><p className="school-kicker">{album || "Campus and community"}</p><h1>{recordName(record)}</h1>{text(record.description) ? <p>{text(record.description)}</p> : null}</header>
    <figure><SafeCmsImage src={image.src} alt={image.alt} sizes="(max-width: 900px) 100vw, 1120px" priority objectPosition={image.objectPosition} mediaId={image.id} placeholderColor={image.dominantColor} className="school-gallery-detail-image" placeholderClassName="school-gallery-detail-image school-image-placeholder" />{image.caption || image.credit ? <figcaption>{image.caption || image.credit}</figcaption> : null}</figure>
  </article>;
}
