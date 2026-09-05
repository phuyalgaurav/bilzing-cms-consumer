import Link from "next/link";
import type { Manifest } from "@/lib/manifest";
import { resolvePublicFeature } from "@/lib/public-features";
import { primaryAction, siteNavigationLinks, topLevelLinks } from "@/lib/site-navigation";

export function Breadcrumbs({ manifest, path, title }: { manifest: Manifest; path: string; title: string }) {
  if (path === "/") return null;
  const links = siteNavigationLinks(manifest);
  const currentFeature = resolvePublicFeature(manifest, path);
  const parent = currentFeature?.identifier
    ? links.find((item) => item.href === currentFeature.path)
    : links.find((item) => item.href !== path && item.href !== "/" && path.startsWith(`${item.href}/`));
  return <nav className="breadcrumbs" aria-label="Breadcrumb">
    <Link href="/">Home</Link><span aria-hidden="true">/</span>
    {parent ? <><Link href={parent.href}>{parent.label}</Link><span aria-hidden="true">/</span></> : null}
    <span aria-current="page">{title}</span>
  </nav>;
}

export function PageJourney({ manifest, path }: { manifest: Manifest; path: string }) {
  const links = siteNavigationLinks(manifest);
  const action = primaryAction(links);
  const feature = resolvePublicFeature(manifest, path);
  const sameModule = feature
    ? links.filter((item) => item.module === feature.module && item.href !== feature.path)
    : [];
  const broad = topLevelLinks(links).filter((item) => item.href !== "/" && item.href !== path);
  const candidates = [...sameModule, ...broad, ...(action ? [action] : [])];
  const seen = new Set<string>();
  const next = candidates.filter((item) => {
    if (seen.has(item.href) || item.href === path) return false;
    seen.add(item.href);
    return true;
  }).slice(0, path === "/" ? 6 : 3);
  if (!next.length) return null;
  return <aside className="page-journey" aria-labelledby="page-journey-title">
    <div className="page-journey-heading"><p>{path === "/" ? "Find your way" : "Next steps"}</p><h2 id="page-journey-title">{path === "/" ? "Explore this site" : "Continue exploring"}</h2></div>
    <div className="page-journey-grid">{next.map((item, index) => <Link href={item.href} key={item.href}>
      <span>{String(index + 1).padStart(2, "0")}</span>
      <strong>{item.label}</strong>
      {item.description ? <small>{item.description}</small> : null}
      <i aria-hidden="true">↗</i>
    </Link>)}</div>
  </aside>;
}
