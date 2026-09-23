import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { SiteAccessForm } from "@/components/site-access-form";
import { PublicFeaturePage } from "@/components/public-feature-page";
import { ContentPageRenderer, FeaturePageRenderer, type FooterViewModel } from "@/components/site-page-renderers";
import type { Manifest } from "@/lib/manifest";
import { loadManifest, ManifestRequestError, publicRecords, requestHost } from "@/lib/manifest";
import { resolvePublicFeature } from "@/lib/public-features";
import { sectionUsesFeature } from "@/lib/section-features";
import { siteNavigationLinks } from "@/lib/site-navigation";
import { pagePurpose } from "@/lib/page-purpose";
import { LawHome, type LawHomeData } from "@/experiences/law_firm/home";
import { manifestResource } from "@/lib/public-features";
import { lawFeatureDescription, lawFeatureTitle } from "@/experiences/law_firm/labels";
import { loadSchoolHomeData } from "@/experiences/school/data";
import { SchoolHome } from "@/experiences/school/home";
import { isSchoolAboutPage } from "@/experiences/school/page-kind";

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
    const featureTitle = feature && manifest.experience?.id === "law_firm" ? lawFeatureTitle(feature) : feature?.title;
    const title = page?.seo.title ?? page?.title ?? (recordTitle || featureTitle || manifest.seo.title);
    const featureDescription = feature && manifest.experience?.id === "law_firm" ? lawFeatureDescription(feature) : feature?.description;
    const description = page?.seo.description ?? page?.excerpt ?? (recordDescription || featureDescription || manifest.seo.description);
    return {
      title,
      description,
      alternates: { canonical: page?.seo.canonical_url ?? canonical },
      robots: manifest.preview ? { index: false, follow: false, nocache: true } : page?.seo.robots ?? manifest.seo.robots,
      referrer: manifest.preview ? "no-referrer" : undefined,
      icons: manifest.seo.favicon_url ? { icon: manifest.seo.favicon_url } : undefined,
      openGraph: { title, description, url: canonical, siteName: manifest.site.name, images: page?.seo.og_image ? [{ url: page.seo.og_image, alt: title }] : undefined },
    };
  } catch { return { title: "Site unavailable", robots: { index: false, follow: false } }; }
}

function AccessRequired({ policy }: { policy?: string }) {
  return <main className="system-state"><section><p className="eyebrow">Access required</p><h1>Private site</h1><p>This site is {policy?.replaceAll("_", " ") ?? "restricted"}. Enter your details to continue.</p><SiteAccessForm memberLogin={policy === "authenticated" || policy === "invite_only"} /></section></main>;
}

async function loadFooterViewModel(manifest: Manifest): Promise<FooterViewModel> {
  const configuredLinks = (manifest.footer.links ?? []).filter(safeLink);
  const footerLinks = configuredLinks.length ? configuredLinks : siteNavigationLinks(manifest).filter((item) => item.href !== "/").slice(0, 3).map((item) => ({ label: item.label, href: item.href }));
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
  return { links: footerLinks, text: manifest.footer.text || profileText, socialLinks, email, phone, address, mapHref };
}

export default async function Page({ params, searchParams }: PageProps) {
  let manifest: Manifest;
  const preview = (await searchParams).preview;
  try { manifest = await loadManifest(undefined, preview); }
  catch (cause) {
    if (cause instanceof ManifestRequestError && cause.status === 403) return <AccessRequired policy={cause.access} />;
    if (cause instanceof ManifestRequestError && cause.status === 404) notFound();
    return <main className="system-state"><section><p className="eyebrow">Temporarily unavailable</p><h1>This site could not be loaded.</h1><p>Please try again in a moment. If the problem continues, contact the site team.</p></section></main>;
  }
  const path = routePath((await params).path);
  const host = await requestHost();
  if (!manifest.preview && manifest.site.canonical_domain && host !== manifest.site.canonical_domain) permanentRedirect(`https://${manifest.site.canonical_domain}${path}`);
  const page = manifest.pages.find((item) => item.path === path);
  if (!page) {
    const feature = resolvePublicFeature(manifest, path);
    if (feature) {
      const [schemas, footer, featurePage] = await Promise.all([
        optionalRecords(manifest, "seo_management", "schema"),
        loadFooterViewModel(manifest),
        PublicFeaturePage({ manifest, feature }),
      ]);
      if (!featurePage) notFound();
      const featureTitle = manifest.experience?.id === "law_firm" ? lawFeatureTitle(feature) : feature.title;
      return <FeaturePageRenderer manifest={manifest} path={path} purpose={pagePurpose(path, undefined, feature)} pageTitle={featureTitle} breadcrumbTitle={feature.identifier ? routeLabel(feature.identifier) : featureTitle} schemas={schemas} preview={preview} footer={footer} content={featurePage} />;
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
  const [schemas, footer] = await Promise.all([
    optionalRecords(manifest, "seo_management", "schema"),
    loadFooterViewModel(manifest),
  ]);
  const pageFeature = resolvePublicFeature(manifest, path);
  const readAlreadyPlaced = !pageFeature?.read || pageFeature.showRead === false || page.sections.some((section) => sectionUsesFeature(section, pageFeature.module, pageFeature.read));
  const createAlreadyPlaced = !pageFeature?.create || pageFeature.showCreate === false || page.sections.some((section) => sectionUsesFeature(section, pageFeature.module, undefined, pageFeature.create));
  const featureAlreadyPlaced = readAlreadyPlaced && createAlreadyPlaced;
  const featureContent = pageFeature && !featureAlreadyPlaced
    ? <PublicFeaturePage manifest={manifest} feature={pageFeature} embedded includeRead={!readAlreadyPlaced} includeCreate={!createAlreadyPlaced} />
    : undefined;
  let experienceHome: React.ReactNode;
  if (path === "/" && manifest.experience?.id === "law_firm") {
    const collections = [
      ["service_catalog", "services", "practices"],
      ["team_management", "team-members", "lawyers"],
      ["blog", "posts", "insights"],
    ] as const;
    const [practices, lawyers, insights] = await Promise.all(collections.map(([moduleKey, resourceKey]) =>
      manifestResource(manifest, moduleKey, resourceKey, "read") && !page.sections.some((section) => sectionUsesFeature(section, moduleKey, resourceKey))
        ? optionalRecords(manifest, moduleKey, resourceKey)
        : Promise.resolve([]),
    ));
    const data: LawHomeData = {
      practices, lawyers, insights,
      showPractices: !page.sections.some((section) => sectionUsesFeature(section, "service_catalog", "services")),
      showLawyers: !page.sections.some((section) => sectionUsesFeature(section, "team_management", "team-members")),
      showInsights: !page.sections.some((section) => sectionUsesFeature(section, "blog", "posts")),
    };
    experienceHome = <LawHome manifest={manifest} data={data} />;
  }
  if (path === "/" && manifest.experience?.id === "school") {
    experienceHome = <SchoolHome manifest={manifest} data={await loadSchoolHomeData(manifest, page)} />;
  }
  const contentClassName = manifest.experience?.id === "school" && isSchoolAboutPage(path, page.title)
    ? "school-about-page"
    : manifest.experience?.id === "school" && pageFeature?.module === "blog" && pageFeature.read === "notices"
      ? "school-notices-authored-page"
      : manifest.experience?.id === "school" && pageFeature?.module === "document_management" && pageFeature.read === "publications"
        ? "school-publications-authored-page"
        : manifest.experience?.id === "school"
          ? "school-authored-page"
          : undefined;
  return <ContentPageRenderer manifest={manifest} path={path} purpose={pagePurpose(path, page, pageFeature)} page={page} schemas={schemas} preview={preview} footer={footer} featureContent={featureContent} experienceHome={experienceHome} contentClassName={contentClassName} />;
}
