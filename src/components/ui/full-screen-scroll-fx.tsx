"use client";

import type { CSSProperties, ReactNode } from "react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") gsap.registerPlugin(ScrollTrigger);

export type FullScreenFXSection = {
  id?: string;
  background?: string;
  leftLabel?: ReactNode;
  title: ReactNode;
  rightLabel?: ReactNode;
  description?: ReactNode;
};

export type FullScreenFXAPI = {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  getIndex: () => number;
  refresh: () => void;
};

type FullScreenFXProps = {
  sections: FullScreenFXSection[];
  header?: ReactNode;
  footer?: ReactNode;
  className?: string;
  style?: CSSProperties;
  initialIndex?: number;
  onIndexChange?: (index: number) => void;
  apiRef?: React.Ref<FullScreenFXAPI>;
  ariaLabel?: string;
};

const clamp = (value: number, lower: number, upper: number) => Math.max(lower, Math.min(upper, value));

export const FullScreenScrollFX = forwardRef<HTMLDivElement, FullScreenFXProps>(function FullScreenScrollFX({
  sections,
  header,
  footer,
  className = "",
  style,
  initialIndex = 0,
  onIndexChange,
  apiRef,
  ariaLabel = "Creative process",
}, ref) {
  const root = useRef<HTMLDivElement>(null);
  const sectionRefs = useRef<Array<HTMLDivElement | null>>([]);
  const titleRefs = useRef<Array<HTMLHeadingElement | null>>([]);
  const indexRef = useRef(clamp(initialIndex, 0, Math.max(0, sections.length - 1)));
  const [index, setIndex] = useState(indexRef.current);
  const reduceMotion = useRef(false);

  const setActive = useCallback((nextIndex: number, animate = true) => {
    const next = clamp(nextIndex, 0, Math.max(0, sections.length - 1));
    if (next === indexRef.current) return;
    const previous = indexRef.current;
    indexRef.current = next;
    setIndex(next);
    onIndexChange?.(next);

    if (reduceMotion.current || !animate) return;
    const direction = next > previous ? 1 : -1;
    const nextBackground = sectionRefs.current[next];
    const previousBackground = sectionRefs.current[previous];
    const nextTitle = titleRefs.current[next];
    const previousTitle = titleRefs.current[previous];
    if (nextBackground) gsap.fromTo(nextBackground, { autoAlpha: 0, scale: 1.06, yPercent: direction * 3 }, { autoAlpha: 1, scale: 1, yPercent: 0, duration: 0.7, ease: "power3.out", overwrite: true });
    if (previousBackground) gsap.to(previousBackground, { autoAlpha: 0, yPercent: direction * -3, duration: 0.5, ease: "power2.out", overwrite: true });
    if (nextTitle) gsap.fromTo(nextTitle, { autoAlpha: 0, yPercent: direction * 22 }, { autoAlpha: 1, yPercent: 0, duration: 0.55, delay: 0.08, ease: "power3.out", overwrite: true });
    if (previousTitle) gsap.to(previousTitle, { autoAlpha: 0, yPercent: direction * -16, duration: 0.32, ease: "power2.out", overwrite: true });
  }, [onIndexChange, sections.length]);

  const scrollTo = useCallback((nextIndex: number) => {
    const rootElement = root.current;
    if (!rootElement || sections.length < 2) return;
    const next = clamp(nextIndex, 0, sections.length - 1);
    const start = rootElement.getBoundingClientRect().top + window.scrollY;
    const span = Math.max(1, rootElement.offsetHeight - window.innerHeight);
    window.scrollTo({ top: start + span * (next / (sections.length - 1)), behavior: reduceMotion.current ? "auto" : "smooth" });
  }, [sections.length]);

  useImperativeHandle(apiRef, () => ({
    next: () => scrollTo(indexRef.current + 1),
    prev: () => scrollTo(indexRef.current - 1),
    goTo: scrollTo,
    getIndex: () => indexRef.current,
    refresh: () => ScrollTrigger.refresh(),
  }), [scrollTo]);

  useLayoutEffect(() => {
    const rootElement = root.current;
    if (!rootElement || sections.length === 0) return;
    reduceMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.set(sectionRefs.current, { autoAlpha: 0, scale: 1.03 });
    gsap.set(titleRefs.current, { autoAlpha: 0, yPercent: 18 });
    gsap.set(sectionRefs.current[indexRef.current], { autoAlpha: 1, scale: 1 });
    gsap.set(titleRefs.current[indexRef.current], { autoAlpha: 1, yPercent: 0 });

    if (reduceMotion.current || sections.length < 2) return;
    const trigger = ScrollTrigger.create({
      trigger: rootElement,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => setActive(Math.min(sections.length - 1, Math.floor(self.progress * sections.length))),
    });
    return () => trigger.kill();
  }, [sections.length, setActive]);

  useEffect(() => {
    const rootElement = root.current;
    if (!rootElement) return;
    const handleKey = (event: KeyboardEvent) => {
      if (!rootElement.matches(":focus-within")) return;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") { event.preventDefault(); scrollTo(indexRef.current + 1); }
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") { event.preventDefault(); scrollTo(indexRef.current - 1); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [scrollTo]);

  if (!sections.length) return null;
  const hasLeftLabels = sections.some((section) => section.leftLabel !== undefined);
  const hasRightLabels = sections.some((section) => section.rightLabel !== undefined);
  return <div ref={(node) => { root.current = node; if (typeof ref === "function") ref(node); else if (ref) ref.current = node; }} className={`fx ${className}`.trim()} style={{ "--fx-count": sections.length, ...style } as CSSProperties} aria-label={ariaLabel} role="region">
    <div className="fx-stage">
      <div className="fx-backgrounds" aria-hidden="true">{sections.map((section, itemIndex) => <div className="fx-background" ref={(node) => { sectionRefs.current[itemIndex] = node; }} style={section.background ? { backgroundImage: `linear-gradient(90deg, rgb(7 12 10 / .72), rgb(7 12 10 / .24)), url(${section.background})` } : undefined} key={section.id ?? itemIndex} />)}</div>
      <div className="fx-grid">
        {header ? <div className="fx-header">{header}</div> : null}
        {hasLeftLabels ? <div className="fx-side fx-side-left" aria-hidden="true">{sections.map((section, itemIndex) => <span className={itemIndex === index ? "active" : ""} key={section.id ?? itemIndex}>{section.leftLabel}</span>)}</div> : null}
        <div className="fx-center">{sections.map((section, itemIndex) => <div className={itemIndex === index ? "fx-copy active" : "fx-copy"} key={section.id ?? itemIndex}><p>Chapter {String(itemIndex + 1).padStart(2, "0")}</p><h3 ref={(node) => { titleRefs.current[itemIndex] = node; }}>{section.title}</h3>{section.description ? <div className="fx-description">{section.description}</div> : null}</div>)}</div>
        {hasRightLabels ? <div className="fx-side fx-side-right" aria-hidden="true">{sections.map((section, itemIndex) => <span className={itemIndex === index ? "active" : ""} key={section.id ?? itemIndex}>{section.rightLabel}</span>)}</div> : null}
        <div className="fx-footer">{footer ? <div>{footer}</div> : null}<div className="fx-progress" aria-live="polite"><span>{String(index + 1).padStart(2, "0")}</span><i><b style={{ transform: `scaleX(${sections.length > 1 ? index / (sections.length - 1) : 1})` }} /></i><span>{String(sections.length).padStart(2, "0")}</span></div></div>
      </div>
    </div>
  </div>;
});
