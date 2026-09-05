"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Manifest } from "@/lib/manifest";
import { buildHeroDocument } from "@/lib/hero-sandbox";

const allowedMethods = new Set(["bilzing.site.get", "bilzing.cta.get", "bilzing.cta.activate", "bilzing.navigation.go", "bilzing.analytics.track", "bilzing.frame.resize"]);

type HeroSiteContext = Pick<Manifest, "site" | "theme" | "branding" | "hero">;

export function HeroFrame({ context, src = "", source = "", height = 520 }: { context: HeroSiteContext; src?: string; source?: string; height?: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [heightOverride, setHeightOverride] = useState<number | null>(null);
  const frameHeight = heightOverride ?? height;
  const origin = useMemo(() => { try { return new URL(src).origin; } catch { return ""; } }, [src]);
  useEffect(() => {
    if (!source && (!origin || !src.startsWith("https://"))) return;
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || (!source && event.origin !== origin)) return;
      const message = event.data as { id?: string; method?: string; params?: { href?: string; name?: string; metadata?: Record<string, unknown>; height?: number } };
      if (!message.id || !message.method || !allowedMethods.has(message.method)) return;
      const targetOrigin = source ? "*" : origin;
      if (message.method === "bilzing.site.get") frame.current?.contentWindow?.postMessage({ id: message.id, result: context }, targetOrigin);
      if (message.method === "bilzing.cta.get") frame.current?.contentWindow?.postMessage({ id: message.id, result: { label: context.hero.cta_label ?? "", href: context.hero.cta_href ?? "" } }, targetOrigin);
      if (message.method === "bilzing.cta.activate") {
        const href = context.hero.cta_href ?? "";
        if (href.startsWith("/") && !href.startsWith("//")) window.location.assign(href);
        else if (href.startsWith("https://")) window.location.assign(href);
        else frame.current?.contentWindow?.postMessage({ id: message.id, error: "This hero has no configured CTA destination." }, targetOrigin);
      }
      if (message.method === "bilzing.navigation.go") {
        const href = message.params?.href ?? "";
        if (href.startsWith("/") && !href.startsWith("//")) window.location.assign(href);
        else frame.current?.contentWindow?.postMessage({ id: message.id, error: "Only same-site paths are allowed." }, targetOrigin);
      }
      if (message.method === "bilzing.analytics.track") {
        const name = message.params?.name ?? "";
        if (!/^[a-z][a-z0-9_:-]{0,63}$/i.test(name)) frame.current?.contentWindow?.postMessage({ id: message.id, error: "Use a short event name with letters, numbers, _, :, or -." }, targetOrigin);
        else {
          void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event_name: name, path: window.location.pathname, page_title: document.title, client_event_id: crypto.randomUUID(), metadata: message.params?.metadata ?? {} }), keepalive: true });
          frame.current?.contentWindow?.postMessage({ id: message.id, result: { tracked: true } }, targetOrigin);
        }
      }
      if (message.method === "bilzing.frame.resize") {
        const requested = message.params?.height;
        if (typeof requested !== "number" || !Number.isFinite(requested)) frame.current?.contentWindow?.postMessage({ id: message.id, error: "Height must be a number." }, targetOrigin);
        else {
          const nextHeight = Math.min(900, Math.max(320, Math.round(requested)));
          setHeightOverride(nextHeight);
          frame.current?.contentWindow?.postMessage({ id: message.id, result: { height: nextHeight } }, targetOrigin);
        }
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [context, origin, source, src]);
  if (!source && (!origin || !src.startsWith("https://"))) return <p className="data-error">Add sandbox source code or an HTTPS hero bundle.</p>;
  return <iframe ref={frame} className="hero-frame" style={{height:Math.min(900,Math.max(320,frameHeight))}} title="Custom hero" src={source ? undefined : src} srcDoc={source ? buildHeroDocument(source) : undefined} sandbox="allow-scripts" referrerPolicy="no-referrer" />;
}
