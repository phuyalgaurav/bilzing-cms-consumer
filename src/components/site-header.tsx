"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Manifest } from "@/lib/manifest";
import { isCurrentLink, navigationGroups, primaryAction, safeHref, siteNavigationLinks, topLevelLinks, type SiteNavLink } from "@/lib/site-navigation";

export function SiteBrand({ manifest }: { manifest: Manifest }) {
  const logo = manifest.branding.logo_url;
  const [logoFailed, setLogoFailed] = useState(false);
  const hasSafeLogo = !logoFailed && Boolean((logo?.startsWith("/") && !logo.startsWith("//")) || logo?.startsWith("https://") || logo?.startsWith("http://localhost"));
  return <Link href="/" className="brand" aria-label={`${manifest.site.name} home`}>
    {hasSafeLogo
      ? <Image src={logo ?? ""} alt="" width={160} height={48} unoptimized onError={() => setLogoFailed(true)} />
      : <span className="brand-name brand-name-fallback">{manifest.site.name}</span>}
  </Link>;
}

function NavLink({ item, path, className = "", onNavigate }: { item: SiteNavLink; path: string; className?: string; onNavigate?: () => void }) {
  const active = isCurrentLink(item, path);
  return <Link className={`${className} ${active ? "active" : ""}`.trim()} aria-current={active ? "page" : undefined} href={item.href} onClick={onNavigate}>
    <span>{item.label}</span>
  </Link>;
}

export function SiteHeader({ manifest, path }: { manifest: Manifest; path: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const links = siteNavigationLinks(manifest);
  const authoredAction = safeHref(manifest.hero.cta_href) && manifest.hero.cta_label
    ? { href: manifest.hero.cta_href, label: manifest.hero.cta_label } : undefined;
  const action = authoredAction ?? primaryAction(links);
  const directoryLinks = action && !links.some((item) => item.href === action.href) ? [...links, action] : links;
  const primary = topLevelLinks(links).filter((item) => item.href !== action?.href).slice(0, 5);
  const groups = navigationGroups(directoryLinks, query);
  const count = groups.reduce((total, group) => total + 1 + group.children.length, 0);
  const directoryIsDesktopUtility = manifest.navigation_options?.directory_enabled === true;

  function closeDirectory() { dialog.current?.close(); }
  function openDirectory() {
    setQuery("");
    dialog.current?.showModal();
    setOpen(true);
    search.current?.focus();
  }

  return <header className={`site-header ${scrolled ? "site-header-scrolled" : ""}`.trim()}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <div className="nav-shell">
      <SiteBrand manifest={manifest} />
      <nav className="desktop-nav" aria-label="Primary navigation">
        {primary.map((item) => <NavLink item={item} path={path} key={item.href} />)}
      </nav>
      <div className="header-actions">
        {action ? <NavLink item={action} path={path} className="nav-action" /> : null}
        {directoryLinks.length ? <button ref={trigger} type="button" className={`directory-trigger ${directoryIsDesktopUtility ? "" : "directory-trigger-mobile-only"}`.trim()} aria-haspopup="dialog" aria-controls={dialogId} aria-expanded={open} onClick={openDirectory}>
          <span className="directory-label-desktop">All pages</span><span className="directory-label-mobile">Menu</span><span aria-hidden="true">☰</span>
        </button> : null}
      </div>
    </div>
    <dialog ref={dialog} id={dialogId} className="site-directory" aria-labelledby={`${dialogId}-title`} onClose={() => { setOpen(false); trigger.current?.focus(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeDirectory(); }}
      onKeyDown={(event) => { if (event.key === "Escape") closeDirectory(); }}>
      <div className="directory-content">
        <div className="directory-heading">
          <div><p>{manifest.site.name}</p><h2 id={`${dialogId}-title`}>Explore the site</h2></div>
          <button type="button" className="directory-close" aria-label="Close navigation" onClick={closeDirectory}>Close <span aria-hidden="true">×</span></button>
        </div>
        <label className="directory-search"><span>Find a page</span><input ref={search} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages…" autoComplete="off" /></label>
        <p className="directory-count" role="status">{count} {count === 1 ? "page" : "pages"}{query.trim() ? " found" : " to explore"}</p>
        {groups.length ? <nav className="directory-grid" aria-label="All site pages">{groups.map(({ parent, children }) =>
          <div className="directory-group" key={parent.href}>
            <Link href={parent.href} aria-current={isCurrentLink(parent, path) ? "page" : undefined} onClick={closeDirectory} className="directory-page">
              <strong>{parent.label}</strong><span aria-hidden="true">→</span>{parent.description ? <small>{parent.description}</small> : null}
            </Link>
            {children.length ? <div className="directory-children">{children.map((child) => <NavLink item={child} path={path} key={child.href} onNavigate={closeDirectory} />)}</div> : null}
          </div>
        )}</nav> : <div className="directory-empty"><h3>No matching pages</h3><p>Try another word, or browse all available pages.</p><button type="button" onClick={() => { setQuery(""); search.current?.focus(); }}>Show all pages</button></div>}
      </div>
    </dialog>
  </header>;
}
