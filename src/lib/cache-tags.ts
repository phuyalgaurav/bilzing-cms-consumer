const safePart = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9.-]/g, "").slice(0, 180);

export function manifestCacheTag(hostname: string) {
  return `site-manifest:${safePart(hostname)}`;
}

export function tenantResourcesCacheTag(tenantKey: string) {
  return `tenant-resources:${safePart(tenantKey)}`;
}
