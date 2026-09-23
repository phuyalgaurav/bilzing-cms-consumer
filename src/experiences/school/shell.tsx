import Link from "next/link";
import { SiteBrand } from "@/components/site-header";
import type { FooterViewModel } from "@/components/site-page-renderers";
import type { Manifest } from "@/lib/manifest";
import {
  isCurrentLink,
  primaryAction,
  siteNavigationLinks,
  topLevelLinks,
} from "@/lib/site-navigation";

export function SchoolHeader({
  manifest,
  path,
  footer,
}: {
  manifest: Manifest;
  path: string;
  footer: FooterViewModel;
}) {
  const links = siteNavigationLinks(manifest);
  const action = primaryAction(links);
  const primary = topLevelLinks(links)
    .filter((item) => item.href !== "/" && item.href !== action?.href)
    .slice(0, 5);

  return (
    <header className="school-header">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="school-utility">
        <span>{manifest.site.name}</span>
        <div>
          {footer.address ? <span>{footer.address}</span> : null}
          {footer.phone ? (
            <a href={`tel:${footer.phone.replace(/[^+\d]/g, "")}`}>{footer.phone}</a>
          ) : null}
          {footer.email ? <a href={`mailto:${footer.email}`}>{footer.email}</a> : null}
        </div>
      </div>
      <div className="school-header-main">
        <SiteBrand manifest={manifest} />
        <nav className="school-primary-nav" aria-label="Primary navigation">
          {primary.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrentLink(item, path) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        {action ? (
          <Link className="school-header-action" href={action.href}>
            {action.label}<span aria-hidden="true">↗</span>
          </Link>
        ) : null}
        <details className="school-mobile-menu">
          <summary aria-label="Open site navigation">Menu <span aria-hidden="true">☰</span></summary>
          <nav aria-label="Mobile navigation">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrentLink(item, path) ? "page" : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}

export function SchoolFooter({
  manifest,
  model,
}: {
  manifest: Manifest;
  model: FooterViewModel;
}) {
  const action = primaryAction(siteNavigationLinks(manifest));
  const description = /^Local shared-runtime demo for .+$/i.test(model.text.trim()) ? "" : model.text;
  return (
    <footer className="school-footer">
      <div className="school-footer-main">
        <div className="school-footer-identity">
          <p className="school-footer-kicker">Learning · Community · Opportunity</p>
          <SiteBrand manifest={manifest} />
          {description ? <p>{description}</p> : null}
          {action ? <Link className="school-footer-action" href={action.href}>{action.label} <span aria-hidden="true">↗</span></Link> : null}
        </div>
        {model.links.length ? (
          <nav aria-label="School pages">
            <h2>Explore</h2>
            {model.links.map((item) => (
              <Link key={`${item.label}-${item.href}`} href={item.href ?? "/"}>
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
        {model.email || model.phone || model.address ? (
          <address className="school-footer-contact">
            <h2>Visit or contact us</h2>
            {model.address ? <a href={model.mapHref} target="_blank" rel="noreferrer">{model.address} <span aria-hidden="true">↗</span></a> : null}
            {model.phone ? <a href={`tel:${model.phone.replace(/[^+\d]/g, "")}`}>{model.phone}</a> : null}
            {model.email ? <a href={`mailto:${model.email}`}>{model.email}</a> : null}
          </address>
        ) : null}
      </div>
      <div className="school-footer-bottom">
        <span>© {new Date().getFullYear()} {manifest.site.name}</span>
        <Link href="#top">Back to top ↑</Link>
      </div>
    </footer>
  );
}
