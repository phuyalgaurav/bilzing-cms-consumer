import { cmsFetch } from "@/lib/cms-fetch";
import { headers } from "next/headers";
import { cookies } from "next/headers";
import { manifestCacheTag, tenantResourcesCacheTag } from "@/lib/cache-tags";
import type { PublicFeature } from "@/lib/public-features";

const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const cachePublicData = process.env.NODE_ENV === "production";

export type Section = { id: string; type: string; variant?: string; body?: string; title?: string; module?: string; resource?: string; bundleUrl?: string; props?: Record<string, unknown> };
export type MediaAsset = { id: string; url: string; kind: "image" | "document"; mime_type: string; width?: number | null; height?: number | null; bytes?: number | null; checksum_sha256?: string; dominant_color?: string; credit?: string; copyright_owner?: string; rights_status?: "unknown" | "cleared" | "restricted" | "expired"; rights_expires_at?: string | null; title: string; alt: string };
export type MediaPreset = { key: string; label: string; role: string; aspect_ratio: string; min_width: number; min_height: number; sizes: string; fit: "cover" | "contain"; priority: boolean };
export type ManifestPage = { path: string; title: string; excerpt: string; seo: { title?: string; description?: string; canonical_url?: string; og_image?: string; robots?: string }; sections: Section[] };
export type ResourceField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "email" | "url" | "number" | "date" | "datetime" | "time" | "select" | "boolean" | "json" | "relation" | "file" | "media" | "media_list";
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
  version: number;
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
  const token = (await cookies()).get("bilzing_site_access")?.value;
  const query = new URLSearchParams({ hostname: resolvedHostname });
  if (preview) query.set("preview", preview);
  // Preview and access-granted responses are private and must never enter the
  // shared data cache. Anonymous manifests are cached per hostname and are
  // invalidated by Django when public tenant state changes.
  const response = await cmsFetch(`${apiUrl}/api/v1/public/site-manifest/?${query}`, token || preview || !cachePublicData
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

export async function publicRecords(manifest: Manifest, moduleKey: string, resourceKey?: string) {
  const resource = findResource(manifest, moduleKey, resourceKey);
  if (!resource) throw new Error(`No public ${resourceKey ?? moduleKey} resource is configured.`);
  const response = await cmsFetch(`${apiUrl}${resource.public_endpoint}`, cachePublicData
    ? { headers: { "X-Tenant-Key": manifest.site.tenant_key }, next: { revalidate: 300, tags: [`resource:${manifest.site.tenant_key}:${resource.key}`, tenantResourcesCacheTag(manifest.site.tenant_key)] } }
    : { headers: { "X-Tenant-Key": manifest.site.tenant_key }, cache: "no-store" });
  if (!response.ok) throw new Error(`CMS returned ${response.status} for ${resource.key}.`);
  const body = await response.json() as unknown;
  return Array.isArray(body) ? body : body && typeof body === "object" && "results" in body && Array.isArray(body.results) ? body.results : [];
}
