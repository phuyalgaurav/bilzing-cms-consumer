import { loadManifest } from "@/lib/manifest";

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export async function GET() {
  try {
    const manifest = await loadManifest();
    const color = /^#[0-9a-f]{6}$/i.test(manifest.theme.primary_color) ? manifest.theme.primary_color : "#172033";
    const letter = xml(manifest.site.name.trim().slice(0, 1).toUpperCase() || "B");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="${color}"/><text x="32" y="43" text-anchor="middle" font-family="Arial,sans-serif" font-size="34" font-weight="700" fill="white">${letter}</text></svg>`;
    return new Response(svg, { headers: { "content-type": "image/svg+xml", "cache-control": "public, max-age=300" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
