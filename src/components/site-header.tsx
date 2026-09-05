"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Manifest } from "@/lib/manifest";
import {
  childLinks,
  isCurrentLink,
  safeHref,
  siteNavigationLinks,
  topLevelLinks,
  type SiteNavLink,
} from "@/lib/site-navigation";

export function SiteBrand({ manifest }: { manifest: Manifest }) {
  const logo = manifest.branding.logo_url;
  return <Link href="/" className="brand" aria-label={`${manifest.site.name} home`}>
    {logo?.startsWith("https://") || logo?.startsWith("http://localhost")
      ? <Image src={logo} alt="" width={160} height={48} unoptimized />
      : <><span className="brand-mark" aria-hidden="true">{manifest.site.name.slice(0, 1)}</span><span>{manifest.site.name}</span></>}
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
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const close = () => header.current?.querySelectorAll("details[open]").forEach((item) => item.removeAttribute("open"));
    const outside = (event: PointerEvent) => { if (!header.current?.contains(event.target as Node)) close(); };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const summary = header.current?.querySelector<HTMLDetailsElement>("details[open]")?.querySelector("summary");
      close(); summary?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, []);
  const links = siteNavigationLinks(manifest);
  const action = safeHref(manifest.hero.cta_href) && manifest.hero.cta_label
    ? { href: manifest.hero.cta_href, label: manifest.hero.cta_label } : undefined;
  const topLinks = topLevelLinks(links).filter((item) => item.href !== action?.href);
  // Keep configured links prominent; overflow retains every remaining route.
  const visibleLinks = topLinks.slice(0, 5);
  const browseLinks = topLinks.slice(5);
  const hasBrowseMenu = browseLinks.length > 0;

  return <header ref={header} className="site-header" onClick={(event) => {
    if ((event.target as HTMLElement).closest("a")) header.current?.querySelectorAll("details[open]").forEach((item) => item.removeAttribute("open"));
  }}>
    <div className="nav-shell">
      <SiteBrand manifest={manifest} />
      <nav className="desktop-nav" aria-label="Primary navigation">
        {visibleLinks.map((item) => {
          const children = childLinks(links, item);
          return children.length ? <details key={item.href} className="nav-cluster"><summary className={isCurrentLink(item, path) ? "active" : ""}>{item.label}<span aria-hidden="true">+</span></summary><div className="nav-cluster-panel"><NavLink item={item} path={path} />{children.map((child) => <NavLink key={child.href} item={child} path={path} />)}</div></details> : <NavLink key={item.href} item={item} path={path} />;
        })}
        {hasBrowseMenu ? <details className="nav-explore">
          <summary className={browseLinks.some((item) => isCurrentLink(item, path)) ? "active" : ""}>More<span aria-hidden="true">+</span></summary>
          <div className="nav-explore-panel">
            <div className="nav-explore-heading"><strong>Explore more</strong></div>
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
