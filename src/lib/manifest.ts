import { cmsFetch } from "@/lib/cms-fetch";
import { headers } from "next/headers";
import { cookies } from "next/headers";
import { manifestCacheTag, tenantResourcesCacheTag } from "@/lib/cache-tags";
import type { PublicFeature } from "@/lib/public-features";
import { experienceId } from "@/lib/experiences";
import { isTimeSensitivePublicResource } from "@/lib/public-cache-policy";

const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const cachePublicData = process.env.NODE_ENV === "production";
const maxHeroPublicDataBytes = 256 * 1024;

export type Section = { id: string; type: string; variant?: string; body?: string; title?: string; module?: string; resource?: string; bundleUrl?: string; props?: Record<string, unknown> };
export type MediaAsset = { id: string; url: string; kind: "image" | "document"; mime_type: string; width?: number | null; height?: number | null; bytes?: number | null; checksum_sha256?: string; dominant_color?: string; credit?: string; copyright_owner?: string; rights_status?: "unknown" | "cleared" | "restricted" | "expired"; rights_expires_at?: string | null; title: string; alt: string };
export type MediaPreset = { key: string; label: string; role: string; aspect_ratio: string; min_width: number; min_height: number; sizes: string; fit: "cover" | "contain"; priority: boolean };
export type ManifestPage = { path: string; title: string; excerpt: string; seo: { title?: string; description?: string; canonical_url?: string; og_image?: string; robots?: string }; sections: Section[] };
export type Experience = { id: string; version: number; variant: string; settings: Record<string, unknown> };
export type ResourceField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "email" | "url" | "number" | "date" | "datetime" | "time" | "select" | "boolean" | "json" | "relation" | "file" | "media" | "media_list" | "media_asset_list";
  required: boolean;
  options?: Array<[string, string]>;
  help_text?: string;
  relation_endpoint?: string;
  relation_label_field?: string;
};
export type Resource = {
  key: string;
  public_endpoint: string;
  public_read: boolean;
  public_create: boolean;
  fields?: ResourceField[];
  public_create_fields?: string[];
};
export type Manifest = {
  schema_version?: number;
  version: number;
  experience?: Experience;
  preview?: boolean;
  site: { tenant_key: string; name: string; canonical_domain: string; active: boolean; access: "public" | "password_protected" | "authenticated" | "invite_only" };
  branding: Record<string, string>;
  theme: Record<string, string>;
  navigation: Record<string, Array<{ label?: string; href?: string; description?: string }>>;
  navigation_options?: { directory_enabled?: boolean };
  footer: { text?: string; links?: Array<{ label?: string; href?: string }> };
  seo: { title?: string; description?: string; favicon_url?: string; robots?: string };
  hero: { version?: string; sdk_version?: string; cta_label?: string; cta_href?: string; media_slots?: Record<string, { media_id: string; preset?: string }> };
  media?: Record<string, MediaAsset>;
  media_presets?: Record<string, MediaPreset>;
  pages: ManifestPage[];
  features?: PublicFeature[];
  modules: Array<{ key: string; name?: string; description?: string; resources: Resource[] }>;
};

export async function requestHost() {
  const requestHeaders = await headers();
  return (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "").split(":", 1)[0].toLowerCase();
}

export class ManifestRequestError extends Error {
  constructor(public status: number, public access?: Manifest["site"]["access"]) {
    super(status === 404 ? "No site is mapped to this hostname." : "The site manifest could not be loaded.");
  }
}

export async function loadManifest(hostname?: string, preview?: string): Promise<Manifest> {
  const resolvedHostname = hostname ?? await requestHost();
  if (!resolvedHostname) throw new ManifestRequestError(400);
  const requestCookies = await cookies();
  const token = requestCookies.get("bilzing_site_access")?.value;
  const storedPreviewToken = requestCookies.get("bilzing_site_preview")?.value;
  let previewToken = preview || storedPreviewToken;
  if (!preview && storedPreviewToken) {
    try { previewToken = decodeURIComponent(storedPreviewToken); } catch { previewToken = ""; }
  }
  const query = new URLSearchParams({ hostname: resolvedHostname });
  if (previewToken) query.set("preview", previewToken);
  // Preview and access-granted responses are private and must never enter the
  // shared data cache. Anonymous manifests are cached per hostname and are
  // invalidated by Django when public tenant state changes.
  const response = await cmsFetch(`${apiUrl}/api/v1/public/site-manifest/?${query}`, token || previewToken || !cachePublicData
    ? { headers: token ? { "X-Site-Access": token } : undefined, cache: "no-store" }
    : { next: { revalidate: 300, tags: [manifestCacheTag(resolvedHostname)] } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { access?: Manifest["site"]["access"] };
    throw new ManifestRequestError(response.status, body.access);
  }
  const manifest = await response.json() as Manifest;
  if (!manifest.site?.tenant_key || !Array.isArray(manifest.pages) || !Array.isArray(manifest.modules)) {
    throw new ManifestRequestError(502);
  }
  const experience = manifest.experience ?? { id: "legacy", version: 1, variant: "default", settings: {} };
  if (typeof experience.id !== "string" || typeof experience.version !== "number" || typeof experience.variant !== "string" || !experience.settings || typeof experience.settings !== "object") {
    throw new ManifestRequestError(502);
  }
  if (experienceId(experience.id) !== experience.id) throw new ManifestRequestError(502);
  manifest.experience = experience;
  return manifest;
}

export function findResource(manifest: Manifest, moduleKey: string, resourceKey?: string) {
  return manifest.modules.find((module) => module.key === moduleKey)?.resources.find(
    (resource) => resource.public_read && (!resourceKey || resource.key === resourceKey),
  ) ?? null;
}

export function findCreateResource(manifest: Manifest, moduleKey: string, resourceKey?: string) {
  return manifest.modules.find((module) => module.key === moduleKey)?.resources.find(
    (resource) => resource.public_create && (!resourceKey || resource.key === resourceKey),
  ) ?? null;
}

async function readBoundedJson(response: Response, maxBytes: number): Promise<unknown> {
  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) throw new Error("Public data response exceeded the size limit.");
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Public data response body is unavailable.");
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new Error("Public data response exceeded the size limit.");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

export async function publicRecords(manifest: Manifest, moduleKey: string, resourceKey?: string, options?: { maxResponseBytes?: number; search?: string; ordering?: string }) {
  const resource = findResource(manifest, moduleKey, resourceKey);
  if (!resource) throw new Error(`No public ${resourceKey ?? moduleKey} resource is configured.`);
  const endpoint = new URL(resource.public_endpoint, apiUrl);
  if (endpoint.origin !== new URL(apiUrl).origin || !endpoint.pathname.startsWith("/api/v1/")) throw new Error("Public resource endpoint is invalid.");
  if (options?.search !== undefined) endpoint.searchParams.set("search", options.search);
  if (options?.ordering !== undefined) endpoint.searchParams.set("ordering", options.ordering);
  // Public notices and publications can disappear at an expiry boundary even
  // when no editor publishes a cache invalidation. Let the backend's
  // no-cache/revalidation contract remain authoritative for those resources.
  const timeSensitive = isTimeSensitivePublicResource(moduleKey, resource.key);
  const response = await cmsFetch(endpoint.toString(), cachePublicData && !timeSensitive
    ? { headers: { "X-Tenant-Key": manifest.site.tenant_key }, next: { revalidate: 300, tags: [`resource:${manifest.site.tenant_key}:${resource.key}`, tenantResourcesCacheTag(manifest.site.tenant_key)] } }
    : { headers: { "X-Tenant-Key": manifest.site.tenant_key }, cache: "no-store" });
  if (!response.ok) throw new Error(`CMS returned ${response.status} for ${resource.key}.`);
  const body = options?.maxResponseBytes
    ? await readBoundedJson(response, Math.min(maxHeroPublicDataBytes, options.maxResponseBytes))
    : await response.json() as unknown;
  return Array.isArray(body) ? body : body && typeof body === "object" && "results" in body && Array.isArray(body.results) ? body.results : [];
}
