import Link from "next/link";
import { SafeCmsImage } from "@/components/safe-cms-image";
import type { Manifest } from "@/lib/manifest";
import { mediaPresentation, resolveMedia } from "@/lib/media";
import { featureDetailHref, featureEnabled, manifestFeatures } from "@/lib/public-features";

type RecordValue = Record<string, unknown>;
function text(value: unknown) { return typeof value === "string" ? value.trim() : ""; }

export function LawAbout({ manifest, profile, locations }: { manifest: Manifest; profile: RecordValue; locations: RecordValue[] }) {
  const description = text(profile.description);
  const tagline = text(profile.tagline);
  const officesPath = manifestFeatures(manifest).find((feature) => feature.module === "location_management" && feature.read === "locations" && feature.enabled !== false && featureEnabled(manifest, feature))?.path;
  return <article className="law-about">
    <header><p className="law-home-eyebrow">About the firm</p><h1>{text(profile.name) || manifest.site.name}</h1>{tagline ? <p>{tagline}</p> : null}</header>
    <div className="law-about-story"><span>Our story</span>{description ? <div>{description.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <p>The firm has not published its story yet. Browse the practice areas or contact the team for more information.</p>}</div>
    {locations.length && officesPath ? <section className="law-about-offices"><p className="law-home-eyebrow">Locations</p><h2>Our offices</h2><div>{locations.map((location, index) => { const media = resolveMedia(manifest, location, text(location.name)); const presentation = mediaPresentation(media, "(max-width: 760px) 100vw, 40vw"); const href = featureDetailHref(manifest, "location_management", "locations", location) || officesPath; return <article key={text(location.slug) || index}>{media.src ? <SafeCmsImage src={media.src} alt={media.alt} sizes={presentation.sizes} className="law-about-office-image" placeholderClassName="law-about-office-image" objectPosition={presentation.objectPosition} mediaId={media.assetId} placeholderColor={media.dominantColor} /> : null}<h3><Link href={href}>{text(location.name) || "Office"}</Link></h3>{text(location.address) ? <p>{text(location.address)}</p> : null}</article>; })}</div></section> : null}
  </article>;
}
