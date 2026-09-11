import { cmsFetch } from "@/lib/cms-fetch";
import { NextResponse } from "next/server";
const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
export async function POST(request: Request) {
  const hostname = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":", 1)[0].toLowerCase();
  if (!hostname) return NextResponse.json({ detail: "Hostname is required." }, { status: 400 });
  const manifestResponse = await cmsFetch(`${apiUrl}/api/v1/public/site-manifest/?hostname=${encodeURIComponent(hostname)}`, { cache: "no-store" });
  if (!manifestResponse.ok) return NextResponse.json({ detail: "Unknown site." }, { status: 404 });
  const manifest = await manifestResponse.json() as { site?: { tenant_key?: string } };
  if (!manifest.site?.tenant_key) return NextResponse.json({ detail: "Invalid site manifest." }, { status: 502 });
  const payload = await request.json() as Record<string, unknown>;
  const response = await cmsFetch(`${apiUrl}/api/v1/analytics-events/`, { method: "POST", headers: { "content-type": "application/json", "X-Tenant-Key": manifest.site.tenant_key }, body: JSON.stringify({ ...payload, source: "shared-consumer" }) });
  return new NextResponse(null, { status: response.ok ? 202 : response.status });
}
