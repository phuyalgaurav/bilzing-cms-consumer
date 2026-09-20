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

export function safeHref(value: unknown): value is string {
  return typeof value === "string" && !/[\\\s\u0000-\u001f]/.test(value)
    && ((value.startsWith("/") && !value.startsWith("//")) || value.startsWith("https://"));
}

export function siteNavigationLinks(manifest: Manifest): SiteNavLink[] {
  const features = manifestFeatures(manifest).filter((feature) => featureEnabled(manifest, feature));
  const featureByPath = new Map(features.map((feature) => [feature.path, feature]));
  const pageByPath = new Map(manifest.pages.map((page) => [page.path, page]));
  const knownPaths = new Set([...manifest.pages.map((page) => page.path), ...features.map((feature) => feature.path)]);
  const configured = (manifest.navigation.main ?? []).flatMap((item) => {
    if (!safeHref(item.href)) return [];
    if (item.href.startsWith("/") && !knownPaths.has(item.href.split(/[?#]/)[0])) return [];
    const feature = featureByPath.get(item.href);
    return [{
      label: item.label || feature?.navigationLabel || feature?.title || item.href,
      href: item.href,
      description: item.description || pageByPath.get(item.href.split(/[?#]/)[0])?.excerpt || undefined,
      module: feature?.module,
    }];
  });
  const source: SiteNavLink[] = configured.length
    ? configured
    : manifest.pages.map((page) => ({ label: page.title, href: page.path, description: page.excerpt || undefined }));
  return source.filter((item, index) => source.findIndex((other) => other.href === item.href) === index);
}

export function primaryAction(links: SiteNavLink[]) {
  for (const path of actionPriority) {
    const match = links.find((item) => item.href === path);
    if (match) return match;
  }
  return undefined;
}

export function isCurrentLink(link: SiteNavLink, pathname: string) {
  const href = link.href.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  return href === pathname
    || Boolean(href !== "/" && href.startsWith("/") && pathname.startsWith(`${href}/`));
}

export function topLevelLinks(links: SiteNavLink[]) {
  const internalPaths = new Set(links.filter((item) => item.href.startsWith("/")).map((item) => item.href));
  return links.filter((item) => {
    if (!item.href.startsWith("/") || item.href === "/") return true;
    return ![...internalPaths].some((parent) => parent !== "/" && parent !== item.href && item.href.startsWith(`${parent}/`));
  });
}

export function childLinks(links: SiteNavLink[], parent: SiteNavLink) {
  if (!parent.href.startsWith("/") || parent.href === "/") return [];
  return links.filter((item) => item.href !== parent.href && item.href.startsWith(`${parent.href}/`));
}

export function navigationGroups(links: SiteNavLink[], query = "") {
  const term = query.trim().toLowerCase();
  const matches = (item: SiteNavLink) => [item.label, item.description, item.href].some((value) => value?.toLowerCase().includes(term));
  return topLevelLinks(links).flatMap((parent) => {
    const children = childLinks(links, parent);
    if (!term || matches(parent)) return [{ parent, children }];
    const matchingChildren = children.filter(matches);
    return matchingChildren.length ? [{ parent, children: matchingChildren }] : [];
  });
}
