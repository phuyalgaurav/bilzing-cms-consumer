import Link from "next/link";
import type { Manifest } from "@/lib/manifest";
import { manifestFeatures, featureEnabled } from "@/lib/public-features";
import { PublicFeaturePage } from "./public-feature-page";

export function HomeHighlights({ manifest }: { manifest: Manifest }) {
  const priority = ["products", "services", "menu-items", "gallery-items", "posts", "offers", "faqs"];
  const candidates = manifestFeatures(manifest).filter((feature) =>
    featureEnabled(manifest, feature) && feature.showRead !== false &&
    feature.showInNavigation !== false && feature.read &&
    ["products", "services", "menu-items", "posts", "gallery-items", "offers", "faqs"].includes(feature.read),
  ).sort((a, b) => priority.indexOf(a.read ?? "") - priority.indexOf(b.read ?? "")).slice(0, 3);
  return <div className="home-highlights">{candidates.map((feature) =>
    <section className="home-highlight" key={feature.path}>
      <div className="home-highlight-heading"><div><h2>{feature.title}</h2><p>{feature.description}</p></div><Link href={feature.path}>View all <span aria-hidden="true">→</span></Link></div>
      <PublicFeaturePage manifest={manifest} feature={feature} embedded includeCreate={false} limit={3} />
    </section>,
  )}</div>;
}
