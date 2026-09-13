"use client";

import { useEffect, useState } from "react";

export function CountUp({ value }: { value: string }) {
  const match = value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  const [display, setDisplay] = useState(match ? 0 : value);
  useEffect(() => {
    const parsed = value.match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!parsed) return;
    let frame = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => setDisplay(parsed[2]));
      return () => cancelAnimationFrame(frame);
    }
    const target = Number(parsed[2]);
    const start = performance.now();
    const duration = 900;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target % 1 ? (target * eased).toFixed(1) : Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{match ? `${match[1]}${display}${match[3]}` : display}</>;
}
