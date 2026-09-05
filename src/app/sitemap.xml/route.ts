import { loadManifest } from "@/lib/manifest";
import { featureEnabled, manifestFeatures } from "@/lib/public-features";

function escapeXml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}

export async function GET() {
  try {
    const manifest = await loadManifest();
    const authored = manifest.pages.map((page) => page.path);
    const generated = manifestFeatures(manifest).filter((feature) => featureEnabled(manifest, feature)).map((feature) => feature.path);
    const urls = [...new Set([...authored, ...generated])].map((path) => `<url><loc>${escapeXml(`https://${manifest.site.canonical_domain}${path}`)}</loc></url>`).join("");
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=60, s-maxage=300" } });
  } catch { return new Response("Site unavailable", { status: 503 }); }
}
