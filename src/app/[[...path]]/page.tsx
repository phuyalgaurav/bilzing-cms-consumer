import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Analytics } from "@/components/analytics";
import { HomeHighlights } from "@/components/home-highlights";
import { SiteAccessForm } from "@/components/site-access-form";
import { PublicFeaturePage } from "@/components/public-feature-page";
import { Breadcrumbs, PageJourney } from "@/components/page-journey";
import { SectionRegistry, sectionUsesFeature } from "@/components/section-registry";
import { SiteBrand, SiteHeader } from "@/components/site-header";
import type { Manifest } from "@/lib/manifest";
import { loadManifest, ManifestRequestError, publicRecords, requestHost } from "@/lib/manifest";
import { resolvePublicFeature } from "@/lib/public-features";
import { siteNavigationLinks } from "@/lib/site-navigation";
import { sampleContentEnabled } from "@/lib/sample-content";

export const dynamic = "force-dynamic";
type PageProps = { params: Promise<{ path?: string[] }>; searchParams: Promise<{ preview?: string }> };
type NavItem = { label?: string; href?: string };

function routePath(path?: string[]) { return path?.length ? `/${path.join("/")}` : "/"; }
function routeLabel(value: string) { return value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function safeLink(item: NavItem) { return typeof item.href === "string" && (item.href.startsWith("/") || item.href.startsWith("https://")); }
async function optionalRecords(manifest: Manifest, moduleKey: string, resourceKey: string) {
  try { return await publicRecords(manifest, moduleKey, resourceKey) as Array<Record<string, unknown>>; }
  catch { return []; }
}

function JsonLd({ records }: { records: Array<Record<string, unknown>> }) {
  return <>{records.map((record, index) => {
    let value = record.json_ld;
    if (typeof value === "string") { try { value = JSON.parse(value); } catch { return null; } }
    if (!value || typeof value !== "object") return null;
    return <script key={String(record.id ?? record.slug ?? index)} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replaceAll("<", "\\u003c") }} />;
  })}</>;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  try {
    const preview = (await searchParams).preview;
    const manifest = await loadManifest(undefined, preview);
    const path = routePath((await params).path);
    const page = manifest.pages.find((item) => item.path === path);
    const feature = page ? null : resolvePublicFeature(manifest, path);
    if (!page && !feature) return {};
    let featureRecord: Record<string, unknown> | undefined;
    if (feature?.identifier && feature.read) {
      const records = await optionalRecords(manifest, feature.module, feature.read);
      featureRecord = records.find((record) => String(record.slug ?? record.id ?? "") === feature.identifier);
    }
    const canonicalPath = page?.path ?? path;
    const canonical = `https://${manifest.site.canonical_domain}${canonicalPath}`;
    const recordTitle = typeof featureRecord?.title === "string" ? featureRecord.title : typeof featureRecord?.name === "string" ? featureRecord.name : "";
    const recordDescription = typeof featureRecord?.excerpt === "string" ? featureRecord.excerpt : typeof featureRecord?.description === "string" ? featureRecord.description : "";
    const title = page?.seo.title ?? page?.title ?? (recordTitle || feature?.title || manifest.seo.title);
    const description = page?.seo.description ?? page?.excerpt ?? (recordDescription || feature?.description || manifest.seo.description);
    return {
      title,
      description,
      alternates: { canonical: page?.seo.canonical_url ?? canonical },
      robots: preview ? { index: false, follow: false, nocache: true } : page?.seo.robots ?? manifest.seo.robots,
      referrer: preview ? "no-referrer" : undefined,
      icons: manifest.seo.favicon_url ? { icon: manifest.seo.favicon_url } : undefined,
      openGraph: { title, description, url: canonical, siteName: manifest.site.name, images: page?.seo.og_image ? [{ url: page.seo.og_image, alt: title }] : undefined },
    };
  } catch { return { title: "Site unavailable", robots: { index: false, follow: false } }; }
}

function AccessRequired({ policy }: { policy?: string }) {
  return <main className="system-state"><section><p className="eyebrow">Access required</p><h1>Private site</h1><p>This site is {policy?.replaceAll("_", " ") ?? "restricted"}. Enter your details to continue.</p><SiteAccessForm memberLogin={policy === "authenticated" || policy === "invite_only"} /></section></main>;
}

async function SiteFooter({ manifest }: { manifest: Manifest }) {
  const configuredLinks = (manifest.footer.links ?? []).filter(safeLink);
  const footerLinks = configuredLinks.length ? configuredLinks : siteNavigationLinks(manifest).filter((item) => item.href !== "/").slice(0, 6).map((item) => ({ label: item.label, href: item.href }));
  const [profiles, socialRecords] = await Promise.all([
    optionalRecords(manifest, "settings", "business-profile"),
    optionalRecords(manifest, "settings", "social-links"),
  ]);
  const profile = profiles[0] ?? {};
  const profileText = typeof profile.tagline === "string" ? profile.tagline : typeof profile.description === "string" ? profile.description : "";
  const socialLinks = socialRecords.flatMap((record) => {
    const href = typeof record.url === "string" && record.url.startsWith("https://") ? record.url : "";
    const label = typeof record.platform === "string" ? record.platform : typeof record.handle === "string" ? record.handle : "";
    return href && label ? [{ href, label }] : [];
  });
  const email = typeof profile.email === "string" ? profile.email : "";
  const phone = typeof profile.phone === "string" ? profile.phone : "";
  const address = [profile.address, profile.city, profile.region, profile.postal_code].filter((value): value is string => typeof value === "string" && Boolean(value.trim())).join(", ");
  const mapHref = address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : "";
  const hasContact = Boolean(email || phone || address);

  return <footer className="site-footer">
    <div className="footer-grid">
      <div className="footer-intro">
        <SiteBrand manifest={manifest} />
        {manifest.footer.text || profileText ? <p>{manifest.footer.text || profileText}</p> : null}
        {socialLinks.length ? <nav className="footer-social" aria-label="Social links">{socialLinks.map((item) => <a key={`${item.label}-${item.href}`} href={item.href} target="_blank" rel="noreferrer">{item.label}<span aria-hidden="true">↗</span></a>)}</nav> : null}
      </div>

      {footerLinks.length ? <nav className="footer-nav" aria-label="Footer navigation"><p>Explore</p>{footerLinks.map((item) => <Link key={`${item.label}-${item.href}`} href={item.href ?? "/"}>{item.label}</Link>)}</nav> : null}

      {hasContact ? <section className="footer-contact-panel" aria-labelledby="footer-contact-heading">
        <p id="footer-contact-heading">Get in touch</p>
        <address className="footer-contact">
          {email ? <a href={`mailto:${email}`}><span>Email</span>{email}</a> : null}
          {phone ? <a href={`tel:${phone.replace(/[^+\d]/g, "")}`}><span>Phone</span>{phone}</a> : null}
          {address ? <a href={mapHref} target="_blank" rel="noreferrer"><span>Visit</span>{address}<i aria-hidden="true">↗</i></a> : null}
        </address>
      </section> : null}
    </div>
    <div className="footer-bottom">
      <p>© {new Date().getFullYear()} {manifest.site.name}. All rights reserved.</p>
      <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
    </div>
  </footer>;
}

function themeStyles(manifest: Manifest) {
  const theme = { ...manifest.branding, ...manifest.theme };
  // Older manifests contain admin layout choices, which are not CSS lengths.
  if (["wide", "full"].includes(theme.content_width)) theme.content_width = "100%";
  if (theme.content_width === "narrow") theme.content_width = "960px";
  const supported: Record<string, string> = {
    primary_color: "--primary-color", secondary_color: "--secondary-color", accent_color: "--accent-color",
    background_color: "--background-color", surface_color: "--surface-color", text_color: "--text-color",
    muted_text_color: "--muted-text-color", border_color: "--border-color",
    border_radius: "--border-radius", card_radius: "--card-radius", media_radius: "--media-radius",
    control_radius: "--control-radius", panel_radius: "--panel-radius", border_width: "--border-width",
    content_width: "--content-width", content_gutter: "--content-gutter", header_height: "--header-height",
    section_spacing: "--section-spacing", page_spacing: "--page-spacing", card_padding: "--card-padding",
    body_size: "--body-size", body_line_height: "--body-line-height", heading_tracking: "--heading-tracking",
    motion_duration: "--motion-duration", motion_distance: "--motion-distance",
    font_family: "--font-family", heading_font_family: "--heading-font-family",
  };
  const styles = Object.fromEntries(Object.entries(supported).flatMap(([key, cssName]) => typeof theme[key] === "string" && theme[key] ? [[cssName, theme[key]]] : [])) as Record<string, string>;
  if (typeof theme.border_radius === "string" && theme.border_radius) {
    for (const cssName of ["--card-radius", "--media-radius", "--panel-radius"]) {
      if (!styles[cssName]) styles[cssName] = theme.border_radius;
    }
  }
  return styles as React.CSSProperties;
}

function themeClass(manifest: Manifest) {
  const theme = { ...manifest.branding, ...manifest.theme };
  const cardStyle = ["flat", "bordered", "elevated"].includes(theme.card_style) ? theme.card_style : "bordered";
  const navigationStyle = ["solid", "glass"].includes(theme.navigation_style) ? theme.navigation_style : "glass";
  const shadowStyle = ["none", "soft", "strong"].includes(theme.shadow_style) ? theme.shadow_style : "soft";
  return `site site-card-${cardStyle} site-navigation-${navigationStyle} site-shadow-${shadowStyle}`;
}

export default async function Page({ params, searchParams }: PageProps) {
  let manifest: Manifest;
  const preview = (await searchParams).preview;
  try { manifest = await loadManifest(undefined, preview); }
  catch (cause) {
    if (cause instanceof ManifestRequestError && cause.status === 403) return <AccessRequired policy={cause.access} />;
    if (cause instanceof ManifestRequestError && cause.status === 404) notFound();
    return <main className="system-state"><section><p className="eyebrow">CMS unavailable</p><h1>This site could not be loaded.</h1><p>No tenant content has been substituted. Check the CMS and hostname mapping, then try again.</p></section></main>;
  }
  const path = routePath((await params).path);
  const host = await requestHost();
  if (!preview && manifest.site.canonical_domain && host !== manifest.site.canonical_domain) permanentRedirect(`https://${manifest.site.canonical_domain}${path}`);
  const page = manifest.pages.find((item) => item.path === path);
  if (!page) {
    const feature = resolvePublicFeature(manifest, path);
    if (feature) {
      const schemas = await optionalRecords(manifest, "seo_management", "schema");
      const featurePage = await PublicFeaturePage({ manifest, feature });
      if (!featurePage) notFound();
      return <div id="top" className={themeClass(manifest)} style={themeStyles(manifest)}>
        <Analytics pageTitle={feature.title} />
        <JsonLd records={schemas} />
        {preview ? <div className="preview-bar">Preview mode · unpublished changes are visible</div> : null}
        <SiteHeader manifest={manifest} path={path} />
        <main id="main-content" tabIndex={-1} className="content"><Breadcrumbs manifest={manifest} path={path} title={feature.identifier ? routeLabel(feature.identifier) : feature.title} />{featurePage}<PageJourney manifest={manifest} path={path} /></main>
        <SiteFooter manifest={manifest} />
      </div>;
    }
    const redirects = await optionalRecords(manifest, "seo_management", "redirects");
    const match = redirects.find((record) => record.from_path === path);
    const target = typeof match?.to_path === "string" && (match.to_path.startsWith("/") || match.to_path.startsWith("https://")) ? match.to_path : "";
    if (target) {
      if (match?.code === 301 || match?.code === 308) permanentRedirect(target);
      redirect(target);
    }
    notFound();
  }
  const schemas = await optionalRecords(manifest, "seo_management", "schema");
  const startsWithHero = page.sections[0]?.type === "hero" || page.sections[0]?.type === "custom_hero";
  const pageFeature = resolvePublicFeature(manifest, path);
  const readAlreadyPlaced = !pageFeature?.read || pageFeature.showRead === false || page.sections.some((section) => sectionUsesFeature(section, pageFeature.module, pageFeature.read));
  const createAlreadyPlaced = !pageFeature?.create || pageFeature.showCreate === false || page.sections.some((section) => sectionUsesFeature(section, pageFeature.module, undefined, pageFeature.create));
  const featureAlreadyPlaced = readAlreadyPlaced && createAlreadyPlaced;
  return <div id="top" className={themeClass(manifest)} style={themeStyles(manifest)}>
    <Analytics pageTitle={page.seo.title ?? page.title ?? manifest.seo.title ?? manifest.site.name} />
    <JsonLd records={schemas} />
    {preview ? <div className="preview-bar">Preview mode · unpublished changes are visible</div> : null}
    <SiteHeader manifest={manifest} path={path} />
    <main id="main-content" tabIndex={-1} className="content">
      <Breadcrumbs manifest={manifest} path={path} title={page.title} />
      {!startsWithHero ? <section className="page-intro"><h1>{page.title}</h1>{page.excerpt ? <p>{page.excerpt}</p> : null}</section> : null}
      {page.sections.map((section, index) => <div key={section.id}>
        <SectionRegistry manifest={manifest} section={section} />
        {path === "/" && sampleContentEnabled(manifest) && index === 0 && page.sections.every((item) => ["hero", "custom_hero", "contact"].includes(item.type)) ? <HomeHighlights manifest={manifest} /> : null}
      </div>)}
      {pageFeature && !featureAlreadyPlaced ? <PublicFeaturePage manifest={manifest} feature={pageFeature} embedded includeRead={!readAlreadyPlaced} includeCreate={!createAlreadyPlaced} /> : null}
      <PageJourney manifest={manifest} path={path} />
    </main>
    <SiteFooter manifest={manifest} />
  </div>;
}
