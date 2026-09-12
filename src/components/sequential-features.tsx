"use client";

import { useEffect, useState } from "react";

type Feature = { title: string; description: string; image?: string };

type SequentialFeaturesProps = { items: Feature[]; title: string; body?: string };

export function SequentialFeatures({ items, title, body }: SequentialFeaturesProps) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const update = () => {
      const section = document.querySelector<HTMLElement>("[data-sequential-features]");
      if (!section) return;
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const headerHeight = document.querySelector<HTMLElement>(".site-header")?.getBoundingClientRect().height ?? 0;
      const scrollable = Math.max(1, section.offsetHeight - (window.innerHeight - headerHeight));
      const progress = Math.max(0, Math.min(0.999, (window.scrollY - sectionTop) / scrollable));
      setActive(Math.min(items.length - 1, Math.floor(progress * items.length)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [items.length]);
  return <div className="sequential-features" data-sequential-features style={{ "--feature-count": items.length } as React.CSSProperties}>
    <div className="sequential-sticky"><div className="process-intro"><p className="chapter-label">{title}</p></div><div className="sequential-copy">{items.map((item, index) => <article className={index === active ? "active" : ""} key={`${item.title}-${index}`} aria-hidden={index !== active}><div className="process-text"><p className="process-eyebrow">Step {String(index + 1).padStart(2, "0")}</p><h3>{item.title}</h3><span className="process-divider" aria-hidden="true" /><p>{item.description}</p></div><div className="process-image" aria-hidden="true" style={item.image ? { backgroundImage: `url(${item.image})` } : undefined} /></article>)}</div><div className="sequential-progress" aria-label={`Step ${active + 1} of ${items.length}`}>{items.map((item, index) => <span className={index === active ? "active" : ""} key={item.title} />)}</div></div>
  </div>;
}
