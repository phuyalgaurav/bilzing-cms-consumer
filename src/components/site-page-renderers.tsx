import Link from "next/link";
import { Analytics } from "@/components/analytics";
import { HomeHighlights } from "@/components/home-highlights";
import { Breadcrumbs, PageJourney } from "@/components/page-journey";
import { SectionRegistry } from "@/components/section-registry";
import { SiteBrand, SiteHeader } from "@/components/site-header";
import type { Manifest, ManifestPage } from "@/lib/manifest";
import type { PagePurpose } from "@/lib/page-purpose";
import { sampleContentEnabled } from "@/lib/sample-content";
import { experienceId } from "@/lib/experiences";
import { experienceContract } from "@/experiences/registry";
import { LawHeader, LawFooter } from "@/experiences/law_firm/shell";
import { SchoolFooter, SchoolHeader } from "@/experiences/school/shell";
import { schoolAuthoredExcerpt } from "@/experiences/school/page-kind";

type FooterLink = { label?: string; href?: string };
export type FooterViewModel = {
  links: FooterLink[];
  text: string;
  socialLinks: Array<{ href: string; label: string }>;
  email: string;
  phone: string;
  address: string;
  mapHref: string;
};

function JsonLd({ records }: { records: Array<Record<string, unknown>> }) {
  return <>{records.map((record, index) => {
    let value = record.json_ld;
    if (typeof value === "string") { try { value = JSON.parse(value); } catch { return null; } }
    if (!value || typeof value !== "object") return null;
    return <script key={String(record.id ?? record.slug ?? index)} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(value).replaceAll("<", "\\u003c") }} />;
  })}</>;
}

function themeStyles(manifest: Manifest) {
  const theme = { ...manifest.branding, ...manifest.theme };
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
    for (const cssName of ["--card-radius", "--media-radius", "--panel-radius"]) if (!styles[cssName]) styles[cssName] = theme.border_radius;
  }
  return styles as React.CSSProperties;
}

function themeClass(manifest: Manifest, purpose: PagePurpose) {
  const theme = { ...manifest.branding, ...manifest.theme };
  const cardStyle = ["flat", "bordered", "elevated"].includes(theme.card_style) ? theme.card_style : "bordered";
  const navigationStyle = ["solid", "glass"].includes(theme.navigation_style) ? theme.navigation_style : "glass";
  const shadowStyle = ["none", "soft", "strong"].includes(theme.shadow_style) ? theme.shadow_style : "soft";
  const presentationStyle = ["institutional", "catalog", "services", "hospitality", "community"].includes(theme.presentation_style) ? theme.presentation_style : "institutional";
  const safeExperience = experienceId(manifest.experience?.id);
  const contract = experienceContract(safeExperience);
  return `site ${contract.shellClass} site-card-${cardStyle} site-navigation-${navigationStyle} site-shadow-${shadowStyle} site-presentation-${presentationStyle} page-purpose-${purpose}`;
}

function SiteFooter({ manifest, model }: { manifest: Manifest; model: FooterViewModel }) {
  const hasContact = Boolean(model.email || model.phone || model.address);
  return <footer className="site-footer">
    <div className="footer-grid">
      <div className="footer-intro"><SiteBrand manifest={manifest} />{model.text ? <p>{model.text}</p> : null}{model.socialLinks.length ? <nav className="footer-social" aria-label="Social links">{model.socialLinks.map((item) => <a key={`${item.label}-${item.href}`} href={item.href} target="_blank" rel="noreferrer">{item.label}<span aria-hidden="true">↗</span></a>)}</nav> : null}</div>
      {model.links.length ? <nav className="footer-nav" aria-label="Footer navigation"><p>Explore</p>{model.links.map((item) => <Link key={`${item.label}-${item.href}`} href={item.href ?? "/"}>{item.label}</Link>)}</nav> : null}
      {hasContact ? <section className="footer-contact-panel" aria-labelledby="footer-contact-heading"><p id="footer-contact-heading">Get in touch</p><address className="footer-contact">
        {model.email ? <a href={`mailto:${model.email}`}><span>Email</span>{model.email}</a> : null}
        {model.phone ? <a href={`tel:${model.phone.replace(/[^+\d]/g, "")}`}><span>Phone</span>{model.phone}</a> : null}
        {model.address ? <a href={model.mapHref} target="_blank" rel="noreferrer"><span>Visit</span>{model.address}<i aria-hidden="true">↗</i></a> : null}
      </address></section> : null}
    </div>
    <div className="footer-bottom"><p>© {new Date().getFullYear()} {manifest.site.name}. All rights reserved.</p><a href="#top">Back to top <span aria-hidden="true">↑</span></a></div>
  </footer>;
}

function SiteFrame({ manifest, path, purpose, pageTitle, schemas, preview, footer, children }: { manifest: Manifest; path: string; purpose: PagePurpose; pageTitle: string; schemas: Array<Record<string, unknown>>; preview?: string; footer: FooterViewModel; children: React.ReactNode }) {
  const isLawFirm = manifest.experience?.id === "law_firm";
  const isSchool = manifest.experience?.id === "school";
  return <div id="top" className={themeClass(manifest, purpose)} style={themeStyles(manifest)}>
    {!manifest.preview && manifest.modules.some((module) => module.key === "analytics") ? <Analytics pageTitle={pageTitle} /> : null}<JsonLd records={schemas} />
    {preview || manifest.preview ? <div className="preview-bar">Preview mode · unpublished changes are visible · {/* A full navigation lets the route handler clear the preview cookie before redirecting. */}<a href="/api/preview/exit" /* eslint-disable-line @next/next/no-html-link-for-pages */>Exit preview</a></div> : null}
    {isSchool ? <SchoolHeader manifest={manifest} path={path} footer={footer} /> : isLawFirm ? <LawHeader manifest={manifest} path={path} footer={footer} /> : <SiteHeader manifest={manifest} path={path} />}
    {children}
    {isSchool ? <SchoolFooter manifest={manifest} model={footer} /> : isLawFirm ? <LawFooter manifest={manifest} model={footer} /> : <SiteFooter manifest={manifest} model={footer} />}
  </div>;
}

export function FeaturePageRenderer({ manifest, path, purpose, pageTitle, breadcrumbTitle, schemas, preview, footer, content }: { manifest: Manifest; path: string; purpose: PagePurpose; pageTitle: string; breadcrumbTitle: string; schemas: Array<Record<string, unknown>>; preview?: string; footer: FooterViewModel; content: React.ReactNode }) {
  return <SiteFrame manifest={manifest} path={path} purpose={purpose} pageTitle={pageTitle} schemas={schemas} preview={preview} footer={footer}>
    <main id="main-content" tabIndex={-1} className="content"><Breadcrumbs manifest={manifest} path={path} title={breadcrumbTitle} />{content}{manifest.experience?.id === "school" ? null : <PageJourney manifest={manifest} path={path} />}</main>
  </SiteFrame>;
}

export function ContentPageRenderer({ manifest, path, purpose, page, schemas, preview, footer, featureContent, experienceHome, contentClassName }: { manifest: Manifest; path: string; purpose: PagePurpose; page: ManifestPage; schemas: Array<Record<string, unknown>>; preview?: string; footer: FooterViewModel; featureContent?: React.ReactNode; experienceHome?: React.ReactNode; contentClassName?: string }) {
  const startsWithHero = page.sections[0]?.type === "hero" || page.sections[0]?.type === "custom_hero";
  const pageTitle = page.seo.title ?? page.title ?? manifest.seo.title ?? manifest.site.name;
  const pageExcerpt = contentClassName?.startsWith("school-")
    ? schoolAuthoredExcerpt(page.excerpt, page.sections)
    : page.excerpt;
  return <SiteFrame manifest={manifest} path={path} purpose={purpose} pageTitle={pageTitle} schemas={schemas} preview={preview} footer={footer}>
    <main id="main-content" tabIndex={-1} className={`content ${contentClassName ?? ""}`.trim()}>
      <Breadcrumbs manifest={manifest} path={path} title={page.title} />
      {!startsWithHero ? <section className="page-intro"><h1>{page.title}</h1>{pageExcerpt ? <p>{pageExcerpt}</p> : null}</section> : null}
      {!startsWithHero ? experienceHome : null}
      {page.sections.map((section, index) => <div key={section.id}><SectionRegistry manifest={manifest} section={section} />{startsWithHero && index === 0 ? experienceHome : null}{path === "/" && manifest.experience?.id !== "school" && sampleContentEnabled(manifest) && index === 0 && page.sections.every((item) => ["hero", "custom_hero", "contact"].includes(item.type)) ? <HomeHighlights manifest={manifest} /> : null}</div>)}
      {featureContent}
      {manifest.experience?.id === "school" ? null : <PageJourney manifest={manifest} path={path} />}
    </main>
  </SiteFrame>;
}
