"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Manifest } from "@/lib/manifest";
import { buildHeroDocument } from "@/lib/hero-sandbox";

const allowedMethods = new Set(["bilzing.site.get", "bilzing.cta.get", "bilzing.cta.activate", "bilzing.media.get", "bilzing.navigation.go", "bilzing.analytics.track", "bilzing.frame.resize", "bilzing.hero.ready", "bilzing.hero.error"]);

type HeroSiteContext = Pick<Manifest, "site" | "theme" | "branding" | "hero" | "media">;

type HeroFrameProps = {
  context: HeroSiteContext;
  src?: string;
  source?: string;
  compiledSource?: string;
  height?: number;
  title?: string;
  body?: string;
  eyebrow?: string;
};

export function HeroFrame({ context, src = "", source = "", compiledSource = "", height = 520, title = "", body = "", eyebrow = "" }: HeroFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [heightOverride, setHeightOverride] = useState<number | null>(null);
  const origin = useMemo(() => { try { return new URL(src).origin; } catch { return ""; } }, [src]);
  const validSource = Boolean(compiledSource || (origin && src.startsWith("https://")));
  const [status, setStatus] = useState<"loading" | "ready" | "error">(() => validSource ? "loading" : "error");
  const frameHeight = heightOverride ?? height;
  useEffect(() => {
    if (!validSource) return;
    const timeout = window.setTimeout(() => setStatus((current) => current === "loading" ? "error" : current), 6000);
    return () => window.clearTimeout(timeout);
  }, [compiledSource, src, validSource]);
  useEffect(() => {
    if (!validSource) return;
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || (!source && event.origin !== origin)) return;
      const message = event.data as { id?: string; method?: string; params?: { href?: string; name?: string; metadata?: Record<string, unknown>; height?: number } };
      if (!message.method || !allowedMethods.has(message.method)) return;
      if (message.method === "bilzing.hero.ready") { setStatus("ready"); return; }
      if (message.method === "bilzing.hero.error") { setStatus("error"); return; }
      if (!message.id) return;
      const targetOrigin = source ? "*" : origin;
      if (message.method === "bilzing.site.get") frame.current?.contentWindow?.postMessage({ id: message.id, result: context }, targetOrigin);
      if (message.method === "bilzing.cta.get") frame.current?.contentWindow?.postMessage({ id: message.id, result: { label: context.hero.cta_label ?? "", href: context.hero.cta_href ?? "" } }, targetOrigin);
      if (message.method === "bilzing.media.get") {
        const name = message.params?.name ?? "";
        const mediaId = context.hero.media_slots?.[name]?.media_id;
        const asset = mediaId ? context.media?.[mediaId] : undefined;
        frame.current?.contentWindow?.postMessage(asset?.kind === "image"
          ? { id: message.id, result: asset }
          : { id: message.id, error: "This hero media slot is not configured with an image." }, targetOrigin);
      }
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
  }, [context, origin, source, src, validSource]);

  const fallbackTitle = title.trim() || context.site.name;
  const ctaHref = context.hero.cta_href ?? "";
  const ctaAllowed = (ctaHref.startsWith("/") && !ctaHref.startsWith("//")) || ctaHref.startsWith("https://");

  return <section className={`custom-hero-shell custom-hero-${status}`} style={{ minHeight: Math.min(900, Math.max(320, frameHeight)) }}>
    <div className={status === "error" ? "custom-hero-fallback" : "sr-only"}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1>{fallbackTitle}</h1>
      {status === "error" && body ? <p className="hero-lede">{body}</p> : null}
      {status === "error" && ctaAllowed && context.hero.cta_label ? <a className="button-primary" href={ctaHref}>{context.hero.cta_label}<span aria-hidden="true">↗</span></a> : null}
    </div>
    {status === "loading" ? <div className="custom-hero-loading" aria-hidden="true"><span /><span /><span /></div> : null}
    {validSource ? <iframe ref={frame} className="hero-frame" hidden={status === "error"} style={{height:Math.min(900,Math.max(320,frameHeight))}} title={`${context.site.name} introduction`} src={compiledSource ? undefined : src} srcDoc={compiledSource ? buildHeroDocument(source, compiledSource) : undefined} sandbox="allow-scripts" referrerPolicy="no-referrer" onLoad={() => {
      frame.current?.contentWindow?.postMessage({ method: "bilzing.hero.ping" }, "*");
      window.setTimeout(() => setStatus((current) => current === "loading" ? "ready" : current), 250);
    }} /> : null}
  </section>;
}
