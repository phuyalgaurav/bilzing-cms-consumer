"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Manifest } from "@/lib/manifest";
import { buildHeroDocument } from "@/lib/hero-sandbox";

const allowedMethods = new Set(["bilzing.site.get", "bilzing.cta.get", "bilzing.cta.activate", "bilzing.media.get", "bilzing.media.getSlot", "bilzing.capabilities.get", "bilzing.data.list", "bilzing.data.get", "bilzing.content.get", "bilzing.navigation.list", "bilzing.navigation.go", "bilzing.analytics.track", "bilzing.frame.resize", "bilzing.hero.ready", "bilzing.hero.error"]);
const bridgeIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const maxBridgeMessageChars = 16_384;
const maxBridgeResponseBytes = 256 * 1024;
const maxBridgeRequests = 32;
const hasControlCharacter = (value: string) => Array.from(value).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
const safeExternalHttps = (value: unknown): value is string => {
  if (typeof value !== "string" || !value.toLowerCase().startsWith("https://") || value.includes("\\") || hasControlCharacter(value)) return false;
  try { const url = new URL(value); return url.protocol === "https:" && Boolean(url.hostname) && !url.username && !url.password; } catch { return false; }
};

async function readBoundedJson(response: Response): Promise<unknown> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBridgeResponseBytes) {
    throw new Error("The public response is too large for a custom hero.");
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The public response body is unavailable.");
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBridgeResponseBytes) {
      await reader.cancel().catch(() => {});
      throw new Error("The public response is too large for a custom hero.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

type HeroSiteContext = Pick<Manifest, "site" | "theme" | "branding" | "hero" | "media" | "media_presets" | "navigation" | "modules" | "pages" | "features" | "experience">;

const heroSdkMethods = ["site.get", "cta.get", "cta.activate", "media.get", "media.getSlot", "capabilities.get", "data.list", "data.get", "data.batch", "content.get", "navigation.list", "navigation.go", "analytics.track", "frame.resize"];
const safeHref = (value: unknown): value is string => typeof value === "string" && value.length <= 2048 && !hasControlCharacter(value) && !value.includes("\\")
  && ((value.startsWith("/") && !value.startsWith("//")) || safeExternalHttps(value) || /^(mailto|tel):/i.test(value) || /^#[\w-]+$/.test(value));
const safeInternalPath = (value: unknown): value is string => typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !hasControlCharacter(value)
  // Use a fixed origin so rendering this component on the server does not
  // touch `window` (the browser-only check used to trigger client recovery).
  && new URL(value, "https://bilzing.invalid").origin === "https://bilzing.invalid";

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
  const bridgeChannel = useRef("");
  const seenIds = useRef(new Map<string, number>());
  const activeIds = useRef(new Set<string>());
  const requestControllers = useRef(new Map<string, AbortController>());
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
      const target = frame.current?.contentWindow;
      if (!target || event.source !== target || (!source && event.origin !== origin)) return;
      const raw = event.data as unknown;
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
      let serializedLength: number;
      try { serializedLength = JSON.stringify(raw).length; } catch { return; }
      if (serializedLength > maxBridgeMessageChars) return;
      const message = raw as { id?: unknown; method?: unknown; channel?: unknown; params?: Record<string, unknown> };
      const activeChannel = bridgeChannel.current;
      if (!activeChannel || message.channel !== activeChannel || typeof message.method !== "string" || !allowedMethods.has(message.method)) return;
      if (message.method === "bilzing.hero.ready") { setStatus("ready"); return; }
      if (message.method === "bilzing.hero.error") { setStatus("error"); return; }
      if (typeof message.id !== "string" || !bridgeIdPattern.test(message.id)) return;
      const id = message.id;
      if (seenIds.current.has(id)) return;
      const now = Date.now();
      for (const [recentId, recordedAt] of seenIds.current) if (now - recordedAt > 60_000) seenIds.current.delete(recentId);
      if (seenIds.current.size >= 512) {
        target.postMessage({ id, channel: activeChannel, error: "The hero has exceeded its short-term request limit." }, source ? "*" : origin);
        return;
      }
      seenIds.current.set(id, now);
      const targetOrigin = source ? "*" : origin;
      const params = message.params && typeof message.params === "object" && !Array.isArray(message.params) ? message.params : {};
      const reply = (payload: { result?: unknown; error?: string }) => {
        activeIds.current.delete(id);
        const response = { ...payload, id, channel: activeChannel };
        let responseBytes = maxBridgeResponseBytes + 1;
        try { responseBytes = new TextEncoder().encode(JSON.stringify(response)).byteLength; } catch { /* Use the bounded error below. */ }
        target.postMessage(responseBytes <= maxBridgeResponseBytes ? response : { id, channel: activeChannel, error: "The hero response is too large or invalid." }, targetOrigin);
      };
      if (activeIds.current.size >= maxBridgeRequests) { reply({ error: "Too many hero requests are already running." }); return; }
      activeIds.current.add(id);
      if (message.method === "bilzing.site.get") {
        reply({ result: { site: context.site, theme: context.theme, branding: context.branding, hero: context.hero, media: context.media } });
        return;
      }
      if (message.method === "bilzing.cta.get") { reply({ result: { label: context.hero.cta_label ?? "", href: context.hero.cta_href ?? "" } }); return; }
      if (message.method === "bilzing.media.get") {
        const name = typeof params.name === "string" ? params.name : "";
        const mediaId = context.hero.media_slots?.[name]?.media_id;
        const asset = mediaId ? context.media?.[mediaId] : undefined;
        reply(asset?.kind === "image" ? { result: asset } : { error: "This hero media slot is not configured with an image." });
        return;
      }
      if (message.method === "bilzing.media.getSlot") {
        const name = typeof params.name === "string" ? params.name : "";
        const slots = (context.hero as { media_slots?: Record<string, { media_id?: string; preset?: string; alt?: string; alt_text?: string; caption?: string; decorative?: boolean; focal_point?: unknown }> }).media_slots;
        const placement = slots?.[name];
        const asset = placement?.media_id ? context.media?.[placement.media_id] : undefined;
        if (!placement || asset?.kind !== "image") { reply({ error: "This hero media slot is not configured with an image." }); return; }
        reply({ result: {
          name,
          media_id: placement.media_id,
          preset: placement.preset ?? "",
          preset_details: placement.preset ? context.media_presets?.[placement.preset] ?? null : null,
          alt: placement.decorative === true ? "" : placement.alt_text ?? placement.alt ?? asset.alt,
          caption: placement.caption ?? "",
          focal_point: placement.focal_point ?? null,
          decorative: placement.decorative === true,
          asset,
        } });
        return;
      }
      if (message.method === "bilzing.capabilities.get") {
        reply({ result: {
          experience: context.experience ?? { id: "legacy", version: 1, variant: "default", settings: {} },
          methods: heroSdkMethods,
          resources: context.modules.flatMap((module) => module.resources.filter((resource) => resource.public_read).map((resource) => ({ module: module.key, module_name: module.name ?? module.key, resource: resource.key, public_read: true }))),
        } });
        return;
      }
      if (message.method === "bilzing.navigation.list") {
        const name = typeof params.name === "string" ? params.name : "";
        const items = Object.prototype.hasOwnProperty.call(context.navigation, name) ? context.navigation[name] : undefined;
        if (!Array.isArray(items)) { reply({ error: "That navigation menu is not available to the public site." }); return; }
        reply({ result: items.slice(0, 50).flatMap((item) => safeHref(item.href) ? [{ label: typeof item.label === "string" ? item.label.slice(0, 200) : "", href: item.href, ...(typeof item.description === "string" ? { description: item.description.slice(0, 300) } : {}) }] : []) });
        return;
      }
      if (message.method === "bilzing.content.get") {
        const path = typeof params.path === "string" && params.path.length <= 512 ? params.path : "";
        const sectionId = typeof params.sectionId === "string" && params.sectionId.length <= 128 ? params.sectionId : "";
        const page = context.pages.find((item) => item.path === path);
        if (!page) { reply({ error: "That public page is not available." }); return; }
        const sections = page.sections.filter((item) => !/(custom.?hero|custom.?html|react.?hero)/i.test(item.type)).map((item) => ({
          id: item.id,
          type: item.type,
          ...(item.variant ? { variant: item.variant } : {}),
          ...(item.title ? { title: item.title } : {}),
          ...(item.body ? { body: item.body } : {}),
        }));
        if (sectionId) {
          const section = sections.find((item) => item.id === sectionId);
          reply(section ? { result: { path: page.path, section } } : { error: "That public section is not available." });
          return;
        }
        reply({ result: { path: page.path, title: page.title, excerpt: page.excerpt, sections } });
        return;
      }
      if (message.method === "bilzing.data.list" || message.method === "bilzing.data.get") {
        const moduleKey = typeof params.module === "string" ? params.module : "";
        const resourceKey = typeof params.resource === "string" ? params.resource : "";
        const requestedId = message.method === "bilzing.data.get" && typeof params.id === "string" ? params.id : undefined;
        if (!/^[a-z][a-z0-9_:-]{0,63}$/i.test(moduleKey) || !/^[a-z][a-z0-9_:-]{0,63}$/i.test(resourceKey) || (message.method === "bilzing.data.get" && (!requestedId || requestedId.length > 128))) {
          reply({ error: "A valid module, resource, and record id are required." }); return;
        }
        const query = new URLSearchParams({ module: moduleKey, resource: resourceKey });
        if (requestedId) query.set("id", requestedId);
        if (!requestedId) {
          const requestedQuery = params.params && typeof params.params === "object" && !Array.isArray(params.params) ? params.params as Record<string, unknown> : {};
          if (Object.keys(requestedQuery).some((key) => !["search", "ordering", "page", "page_size", "limit"].includes(key))) { reply({ error: "Only search, ordering, page, page_size, and limit are supported query fields." }); return; }
          if (requestedQuery.search !== undefined) {
            if (typeof requestedQuery.search !== "string" || requestedQuery.search.length > 120) { reply({ error: "Search text must be 120 characters or fewer." }); return; }
            query.set("search", requestedQuery.search);
          }
          if (requestedQuery.ordering !== undefined) {
            if (typeof requestedQuery.ordering !== "string" || !/^-?(title|slug|created_at|updated_at)$/.test(requestedQuery.ordering)) { reply({ error: "That public ordering field is not supported." }); return; }
            query.set("ordering", requestedQuery.ordering);
          }
          const requestedLimit = Number(requestedQuery.page_size ?? requestedQuery.limit ?? 50);
          const requestedPage = Number(requestedQuery.page ?? 1);
          if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || !Number.isInteger(requestedPage) || requestedPage < 1) { reply({ error: "Page and page_size must be positive integers." }); return; }
          const limit = Math.min(50, requestedLimit);
          const page = Math.min(1000, requestedPage);
          query.set("page_size", String(limit)); query.set("page", String(page));
        }
        const controller = new AbortController();
        requestControllers.current.set(id, controller);
        const timeout = window.setTimeout(() => controller.abort(), 12_000);
        void fetch(`/api/hero-data?${query.toString()}`, { headers: { "X-Requested-With": "hero-sandbox" }, cache: "no-store", signal: controller.signal })
          .then(async (response) => {
            const result = await readBoundedJson(response) as { detail?: unknown } | null;
            if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : "Public data request failed.");
            return result;
          })
          .then((result) => reply({ result }))
          .catch((error) => reply({ error: error instanceof Error ? error.message : "Public data request failed." }))
          .finally(() => { window.clearTimeout(timeout); requestControllers.current.delete(id); });
        return;
      }
      if (message.method === "bilzing.cta.activate") {
        const href = context.hero.cta_href ?? "";
        if (safeInternalPath(href) || safeExternalHttps(href)) { reply({ result: { navigating: true } }); window.location.assign(href); }
        else reply({ error: "This hero has no configured CTA destination." });
        return;
      }
      if (message.method === "bilzing.navigation.go") {
        const href = typeof params.href === "string" ? params.href : "";
        if (safeInternalPath(href)) { reply({ result: { navigating: true } }); window.location.assign(href); }
        else reply({ error: "Only same-site paths are allowed." });
        return;
      }
      if (message.method === "bilzing.analytics.track") {
        const name = typeof params.name === "string" ? params.name : "";
        if (!/^[a-z][a-z0-9_:-]{0,63}$/i.test(name)) reply({ error: "Use a short event name with letters, numbers, _, :, or -." });
        else {
          const metadata = params.metadata && typeof params.metadata === "object" && !Array.isArray(params.metadata) ? params.metadata : {};
          void fetch("/api/analytics", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ event_name: name, path: window.location.pathname, page_title: document.title, client_event_id: crypto.randomUUID(), metadata }), keepalive: true });
          reply({ result: { tracked: true } });
        }
        return;
      }
      if (message.method === "bilzing.frame.resize") {
        const requested = params.height;
        if (typeof requested !== "number" || !Number.isFinite(requested)) reply({ error: "Height must be a number." });
        else {
          const nextHeight = Math.min(900, Math.max(320, Math.round(requested)));
          setHeightOverride(nextHeight);
          reply({ result: { height: nextHeight } });
        }
      }
    }
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [context, origin, source, src, validSource]);
  useEffect(() => () => {
    for (const controller of requestControllers.current.values()) controller.abort();
    requestControllers.current.clear();
    activeIds.current.clear();
    bridgeChannel.current = "";
  }, []);

  const fallbackTitle = title.trim() || context.site.name;
  const ctaHref = context.hero.cta_href ?? "";
  const ctaAllowed = safeInternalPath(ctaHref) || safeExternalHttps(ctaHref);

  return <section className={`custom-hero-shell custom-hero-${status}`} style={{ minHeight: Math.min(900, Math.max(320, frameHeight)) }}>
    <div className={status === "error" ? "custom-hero-fallback" : "sr-only"}>
      {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
      <h1>{fallbackTitle}</h1>
      {status === "error" && body ? <p className="hero-lede">{body}</p> : null}
      {status === "error" && ctaAllowed && context.hero.cta_label ? <a className="button-primary" href={ctaHref}>{context.hero.cta_label}<span aria-hidden="true">↗</span></a> : null}
    </div>
    {status === "loading" ? <div className="custom-hero-loading" aria-hidden="true"><span /><span /><span /></div> : null}
    {validSource ? <iframe key={src || compiledSource || source} ref={frame} className="hero-frame" hidden={status === "error"} style={{height:Math.min(900,Math.max(320,frameHeight))}} title={`${context.site.name} introduction`} src={compiledSource ? undefined : src} srcDoc={compiledSource ? buildHeroDocument(source, compiledSource) : undefined} sandbox="allow-scripts" referrerPolicy="no-referrer" onLoad={() => {
      // Loading the iframe document is not proof that the React runtime or hero
      // rendered. Keep the skeleton until the isolated frame answers this ping.
      for (const controller of requestControllers.current.values()) controller.abort();
      requestControllers.current.clear();
      activeIds.current.clear();
      seenIds.current.clear();
      const channel = crypto.randomUUID();
      bridgeChannel.current = channel;
      frame.current?.contentWindow?.postMessage({ method: "bilzing.hero.ping", channel }, "*");
    }} /> : null}
  </section>;
}
