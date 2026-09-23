import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { manifestFeatures, manifestResource, type ResolvedPublicFeature } from "@/lib/public-features";
import { isSchoolPrincipalPortrait } from "@/experiences/school/page-kind";

type RecordValue = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function paragraphs(value: unknown) {
  return text(value).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

function credentials(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) return [item.trim()];
    if (item && typeof item === "object") {
      const record = item as RecordValue;
      const label = text(record.name) || text(record.title) || text(record.qualification);
      return label ? [label] : [];
    }
    return [];
  });
}

function contactPath(manifest: Manifest) {
  if (!manifestResource(manifest, "contact_management", "inquiries", "create")) return "";
  return manifestFeatures(manifest).find((feature) =>
    feature.module === "contact_management" && feature.create === "inquiries" && feature.enabled !== false,
  )?.path ?? "";
}

export function SchoolPrincipalProfile({
  manifest,
  feature,
  record,
}: {
  manifest: Manifest;
  feature: ResolvedPublicFeature;
  record: RecordValue;
}) {
  const name = text(record.name) || text(record.title);
  const role = text(record.role);
  const authoredMessage = text(record.message);
  const message = paragraphs(authoredMessage || record.bio || record.description);
  const qualifications = credentials(record.credentials);
  const media = resolveMedia(manifest, record, `${name}, ${role || "school leader"}`);
  const hasPortrait = Boolean(
    media.asset && media.assetId && media.src && isSchoolPrincipalPortrait(name, role, media.asset.alt),
  );
  const presentation = mediaPresentation(media, "(max-width: 760px) 100vw, 40vw");
  const contact = contactPath(manifest);

  return <article className={`school-principal-detail ${hasPortrait ? "has-portrait" : "no-portrait"}`.trim()}>
    <Link className="school-principal-back" href={feature.path}>← Meet the school team</Link>
    <header className="school-principal-detail-heading">
      <p className="school-kicker">School leadership</p>
      <h1>{name}</h1>
      {role ? <p className="school-principal-detail-role">{role}</p> : null}
    </header>
    <div className="school-principal-detail-main">
      {hasPortrait ? <figure className="school-principal-detail-portrait">
        <SafeCmsImage
          src={media.src}
          alt={media.alt}
          sizes={presentation.sizes}
          className="school-principal-detail-image"
          placeholderClassName="school-principal-detail-image school-image-placeholder"
          objectPosition={presentation.objectPosition}
          mediaId={media.assetId}
          placeholderColor={media.dominantColor}
          priority
        />
        {media.credit ? <figcaption>{media.credit}</figcaption> : null}
      </figure> : null}
      {message.length ? <section className="school-principal-detail-message" aria-labelledby="school-principal-message-title">
        <p className="school-kicker">{authoredMessage ? "A message from the principal" : "Leadership profile"}</p>
        <h2 id="school-principal-message-title">{authoredMessage ? `A welcome from ${name}` : `About ${name}`}</h2>
        {message.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
      </section> : <p className="school-principal-detail-empty">The school has not published a leadership message yet.</p>}
    </div>
    {qualifications.length ? <section className="school-principal-credentials" aria-labelledby="school-principal-credentials-title">
      <h2 id="school-principal-credentials-title">Credentials</h2>
      <ul>{qualifications.map((item) => <li key={item}>{item}</li>)}</ul>
    </section> : null}
    {contact ? <Link className="school-principal-contact" href={contact}>Contact the school <span aria-hidden="true">↗</span></Link> : null}
  </article>;
}
