import type { Manifest } from "@/lib/manifest";
import { featureEnabled, manifestFeatures } from "@/lib/public-features";

export type SiteNavLink = {
  label: string;
  href: string;
  description?: string;
  module?: string;
};

const actionPriority = [
  "/checkout",
  "/book",
  "/request-a-quote",
  "/sales-enquiry",
  "/admissions",
  "/contact",
  "/subscriptions",
  "/memberships",
  "/payment",
];

function safeHref(value: unknown): value is string {
  return typeof value === "string" && (value.startsWith("/") || value.startsWith("https://"));
}

export function siteNavigationLinks(manifest: Manifest): SiteNavLink[] {
  const features = manifestFeatures(manifest).filter((feature) => featureEnabled(manifest, feature));
  const featureByPath = new Map(features.map((feature) => [feature.path, feature]));
  const configured = (manifest.navigation.main ?? []).flatMap((item) => {
    if (!safeHref(item.href)) return [];
    const feature = featureByPath.get(item.href);
    return [{
      label: item.label || feature?.navigationLabel || feature?.title || item.href,
      href: item.href,
      description: feature?.description,
      module: feature?.module,
    }];
  });
  const source: SiteNavLink[] = configured.length
    ? configured
    : manifest.pages.map((page) => ({ label: page.title, href: page.path }));
  const seen = new Set(source.map((item) => item.href));
  for (const feature of features) {
    if (feature.showInNavigation === false || seen.has(feature.path)) continue;
    source.push({
      label: feature.navigationLabel || feature.title,
      href: feature.path,
      description: feature.description,
      module: feature.module,
    });
    seen.add(feature.path);
  }
  return source;
}

export function primaryAction(links: SiteNavLink[]) {
  for (const path of actionPriority) {
    const match = links.find((item) => item.href === path);
    if (match) return match;
  }
  return undefined;
}

export function isCurrentLink(link: SiteNavLink, pathname: string) {
  return link.href === pathname
    || Boolean(link.href !== "/" && link.href.startsWith("/") && pathname.startsWith(`${link.href}/`));
}

export function topLevelLinks(links: SiteNavLink[]) {
  const internalPaths = new Set(links.filter((item) => item.href.startsWith("/")).map((item) => item.href));
  return links.filter((item) => {
    if (!item.href.startsWith("/") || item.href === "/") return true;
    const segments = item.href.split("/").filter(Boolean);
    if (segments.length < 2) return true;
    return !internalPaths.has(`/${segments[0]}`);
  });
}

export function childLinks(links: SiteNavLink[], parent: SiteNavLink) {
  if (!parent.href.startsWith("/") || parent.href === "/") return [];
  return links.filter((item) => item.href !== parent.href && item.href.startsWith(`${parent.href}/`));
}
