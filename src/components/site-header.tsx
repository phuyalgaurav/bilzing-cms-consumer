import Image from "next/image";
import Link from "next/link";
import type { Manifest } from "@/lib/manifest";
import {
  childLinks,
  isCurrentLink,
  primaryAction,
  siteNavigationLinks,
  topLevelLinks,
  type SiteNavLink,
} from "@/lib/site-navigation";

export function SiteBrand({ manifest }: { manifest: Manifest }) {
  const logo = manifest.branding.logo_url;
  return <Link href="/" className="brand" aria-label={`${manifest.site.name} home`}>
    {logo?.startsWith("https://") || logo?.startsWith("http://localhost")
      ? <Image src={logo} alt="" width={160} height={48} unoptimized />
      : <><span className="brand-mark" aria-hidden="true">{manifest.site.name.slice(0, 1)}</span><span>{manifest.branding.brand_name || manifest.site.name}</span></>}
  </Link>;
}

function NavLink({ item, path, className = "" }: { item: SiteNavLink; path: string; className?: string }) {
  const active = isCurrentLink(item, path);
  return <Link className={`${className} ${active ? "active" : ""}`.trim()} aria-label={item.label} aria-current={active ? "page" : undefined} href={item.href}>
    <span>{item.label}</span>
    {item.description && className.includes("described") ? <small>{item.description}</small> : null}
  </Link>;
}

export function SiteHeader({ manifest, path }: { manifest: Manifest; path: string }) {
  const links = siteNavigationLinks(manifest);
  const action = primaryAction(links);
  const topLinks = topLevelLinks(links).filter((item) => item.href !== action?.href);
  // Keep the persistent header deliberately quiet. Everything else is still
  // available through Browse and is driven from the tenant manifest.
  const visibleLinks = topLinks.slice(0, 1);
  const browseLinks = topLinks;
  const hasBrowseMenu = links.length > visibleLinks.length;

  return <header className="site-header">
    <div className="nav-shell">
      <SiteBrand manifest={manifest} />
      <nav className="desktop-nav" aria-label="Primary navigation">
        {visibleLinks.map((item) => <NavLink key={item.href} item={item} path={path} />)}
        {hasBrowseMenu ? <details className="nav-explore">
          <summary className={browseLinks.some((item) => isCurrentLink(item, path)) ? "active" : ""}>Browse<span aria-hidden="true">+</span></summary>
          <div className="nav-explore-panel">
            <div className="nav-explore-heading"><span>Site navigation</span><strong>Every page currently available</strong></div>
            <div className="nav-explore-grid">{browseLinks.map((item) => <div key={item.href} className="nav-explore-group"><NavLink item={item} path={path} className="described" />{childLinks(links, item).map((child) => <NavLink key={child.href} item={child} path={path} />)}</div>)}</div>
          </div>
        </details> : null}
      </nav>
      {action ? <NavLink item={action} path={path} className="nav-action" /> : null}
      <details className="mobile-menu">
        <summary aria-label="Open navigation"><span>Menu</span><i aria-hidden="true"><b /><b /></i></summary>
        <div className="mobile-menu-panel">
          <div className="mobile-menu-head"><SiteBrand manifest={manifest} /><span>Navigation</span></div>
          <nav aria-label="Mobile navigation">
            {topLevelLinks(links).map((item) => <div className="mobile-nav-group" key={item.href}><NavLink item={item} path={path} />{childLinks(links, item).map((child) => <NavLink key={child.href} item={child} path={path} className="mobile-nav-child" />)}</div>)}
          </nav>
        </div>
      </details>
    </div>
  </header>;
}
