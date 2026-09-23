import Link from "next/link";
import { SiteBrand } from "@/components/site-header";
import type { Manifest } from "@/lib/manifest";
import { isCurrentLink, primaryAction, siteNavigationLinks, topLevelLinks } from "@/lib/site-navigation";

type FooterModel = {
  links: Array<{ label?: string; href?: string }>;
  socialLinks: Array<{ href: string; label: string }>;
  text: string;
  email: string;
  phone: string;
  address: string;
  mapHref: string;
};

export function LawHeader({ manifest, path, footer }: { manifest: Manifest; path: string; footer: FooterModel }) {
  const links = siteNavigationLinks(manifest);
  const action = primaryAction(links);
  const primary = topLevelLinks(links).filter((item) => item.href !== action?.href && item.href !== "/");
  return <header className="law-header">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="law-header-utility">
      <span>{manifest.site.name}</span>
      {footer.phone ? <a href={`tel:${footer.phone.replace(/[^+\d]/g, "")}`}>{footer.phone}</a> : null}
    </div>
    <div className="law-header-main">
      <SiteBrand manifest={manifest} />
      <nav className="law-header-nav" aria-label="Primary navigation">
        {primary.map((item) => <Link key={item.href} href={item.href} aria-current={isCurrentLink(item, path) ? "page" : undefined}>{item.label}</Link>)}
      </nav>
      {action ? <Link className="law-header-action" href={action.href}>{action.label}<span aria-hidden="true">↗</span></Link> : null}
      <details className="law-header-mobile">
        <summary>Menu <span aria-hidden="true">☰</span></summary>
        <nav aria-label="Mobile navigation">
          <Link href="/">Home</Link>
          {links.filter((item) => item.href !== "/").map((item) => <Link key={item.href} href={item.href} aria-current={isCurrentLink(item, path) ? "page" : undefined}>{item.label}</Link>)}
        </nav>
      </details>
    </div>
  </header>;
}

export function LawFooter({ manifest, model }: { manifest: Manifest; model: FooterModel }) {
  return <footer className="law-footer">
    <div className="law-footer-main">
      <div><p className="law-footer-kicker">{manifest.site.name}</p><SiteBrand manifest={manifest} />{model.text ? <p className="law-footer-statement">{model.text}</p> : null}{model.socialLinks.length ? <nav className="law-footer-social" aria-label="Social links">{model.socialLinks.map((item) => <a key={`${item.label}-${item.href}`} href={item.href} target="_blank" rel="noreferrer">{item.label} ↗</a>)}</nav> : null}</div>
      {model.links.length ? <nav aria-label="Footer navigation"><span>Explore</span>{model.links.map((item) => <Link key={`${item.href}-${item.label}`} href={item.href ?? "/"}>{item.label}</Link>)}</nav> : null}
      {model.email || model.phone || model.address ? <div className="law-footer-contact"><span>Contact</span>{model.email ? <a href={`mailto:${model.email}`}>{model.email}</a> : null}{model.phone ? <a href={`tel:${model.phone.replace(/[^+\d]/g, "")}`}>{model.phone}</a> : null}{model.address ? <a href={model.mapHref} target="_blank" rel="noreferrer">{model.address} ↗</a> : null}</div> : null}
    </div>
    <div className="law-footer-bottom"><span>© {new Date().getFullYear()} {manifest.site.name}</span><a href="#top">Back to top ↑</a></div>
  </footer>;
}
