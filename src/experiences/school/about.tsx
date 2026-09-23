import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, manifestFeatures } from "@/lib/public-features";

type RecordValue = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function paragraphs(value: unknown) {
  return text(value).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

function image(manifest: Manifest, record: RecordValue, alt: string, className: string) {
  const media = resolveMedia(manifest, record, alt);
  // School editorial pages require a real tenant media record, not a pasted URL.
  if (!media.asset || !media.assetId || !media.src) return null;
  const presentation = mediaPresentation(media, "(max-width: 760px) 100vw, 45vw");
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

function list(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) return [item.trim()];
    if (item && typeof item === "object") {
      const record = item as RecordValue;
      const label = text(record.label) || text(record.title) || text(record.name);
      return label ? [label] : [];
    }
    return [];
  });
}

function mapPath(manifest: Manifest) {
  return manifestFeatures(manifest).find((feature) =>
    feature.module === "location_management" && feature.read === "locations" && feature.enabled !== false,
  )?.path ?? "/locations";
}

export function SchoolAboutFeature({
  manifest,
  profile,
  locations,
}: {
  manifest: Manifest;
  profile: RecordValue;
  locations: RecordValue[];
}) {
  const title = text(profile.name) || manifest.site.name;
  const tagline = text(profile.tagline) || text(profile.short_description);
  const story = paragraphs(profile.description || profile.history || profile.body);
  const cover = image(manifest, profile, `${title} campus`, "school-about-feature-image");
  const mission = text(profile.mission);
  const vision = text(profile.vision);
  const values = list(profile.values);
  const campusPath = mapPath(manifest);
  const places = locations.filter((location) => text(location.name) || text(location.address));

  return <article className="school-about-feature">
    <header className="school-about-feature-heading">
      <p className="school-kicker">About the school</p>
      <h1>{title}</h1>
      {tagline ? <p className="school-about-feature-tagline">{tagline}</p> : null}
    </header>
    {cover || story.length ? (
      <section className={`school-about-feature-story ${cover ? "has-image" : ""}`.trim()}>
        {cover ? <figure>{cover}{text(profile.image_caption) ? <figcaption>{text(profile.image_caption)}</figcaption> : null}</figure> : null}
        {story.length ? <div className="school-about-feature-prose">{story.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : null}
      </section>
    ) : null}
    {mission || vision || values.length ? (
      <section className="school-about-principles" aria-label="School purpose and values">
        {mission ? <article><p className="school-kicker">Mission</p><p>{mission}</p></article> : null}
        {vision ? <article><p className="school-kicker">Vision</p><p>{vision}</p></article> : null}
        {values.length ? <article><p className="school-kicker">Values</p><ul>{values.map((value) => <li key={value}>{value}</li>)}</ul></article> : null}
      </section>
    ) : null}
    {places.length ? (
      <section className="school-about-locations" aria-labelledby="school-about-locations-title">
        <div><p className="school-kicker">Find us</p><h2 id="school-about-locations-title">Our campus</h2></div>
        <div className="school-about-location-list">
          {places.map((location, index) => {
            const name = text(location.name) || "School campus";
            const href = featureDetailHref(manifest, "location_management", "locations", location) || campusPath;
            return <article key={text(location.slug) || text(location.id) || index}>
              {image(manifest, location, name, "school-about-location-image")}
              <h3><Link href={href}>{name}</Link></h3>
              {text(location.address) ? <p>{text(location.address)}</p> : null}
            </article>;
          })}
        </div>
      </section>
    ) : null}
  </article>;
}
