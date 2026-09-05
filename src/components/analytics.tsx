"use client";
import { useEffect } from "react";
const sentPageViews = new Set<string>();
function send(event_name: string, startedAt: number, pageTitle: string, metadata?: Record<string, unknown>) {
  const body = JSON.stringify({ event_name, path: window.location.pathname, page_title: pageTitle || document.title, duration_ms: Date.now() - startedAt, client_event_id: crypto.randomUUID(), metadata });
  if (event_name === "engagement" && navigator.sendBeacon) navigator.sendBeacon("/api/analytics", new Blob([body], { type: "application/json" }));
  else void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true });
}
export function Analytics({ pageTitle }: { pageTitle: string }) {
  useEffect(() => {
    const startedAt = Date.now();
    const pageKey = `${window.location.pathname}:${performance.timeOrigin}`;
    if (!sentPageViews.has(pageKey)) { sentPageViews.add(pageKey); send("page_view", startedAt, pageTitle); }
    const finish = () => send("engagement", startedAt, pageTitle);
    const conversion = (event: Event) => { const target = (event.target as Element | null)?.closest<HTMLElement>("[data-bilzing-conversion]"); if (target) send("conversion", startedAt, pageTitle, { action: target.dataset.bilzingConversion }); };
    window.addEventListener("pagehide", finish, { once: true });
    document.addEventListener("click", conversion);
    return () => { window.removeEventListener("pagehide", finish); document.removeEventListener("click", conversion); };
  }, [pageTitle]);
  return null;
}
