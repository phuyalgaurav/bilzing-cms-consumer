import { NextResponse } from "next/server";

const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

type PublicResource = { key?: string; public_endpoint?: string; public_create?: boolean; public_create_fields?: string[] };
type PublicModule = { key?: string; resources?: PublicResource[] };

export async function POST(request: Request) {
  const hostname = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":", 1)[0].toLowerCase();
  if (!hostname) return NextResponse.json({ detail: "Hostname is required." }, { status: 400 });

  const body = await request.json().catch(() => null) as { module?: string; resource?: string; payload?: Record<string, unknown> } | null;
  if (!body?.module || !body.resource || !body.payload || typeof body.payload !== "object") {
    return NextResponse.json({ detail: "The submission is incomplete." }, { status: 400 });
  }

  const accessToken = request.headers.get("cookie")?.match(/(?:^|;\s*)bilzing_site_access=([^;]+)/)?.[1];
  const manifestResponse = await fetch(`${apiUrl}/api/v1/public/site-manifest/?hostname=${encodeURIComponent(hostname)}`, {
    headers: accessToken ? { "X-Site-Access": accessToken } : undefined,
    cache: "no-store",
  });
  if (!manifestResponse.ok) return NextResponse.json({ detail: "This site is not available." }, { status: 404 });
  const manifest = await manifestResponse.json() as { site?: { tenant_key?: string }; modules?: PublicModule[] };
  const resource = manifest.modules?.find((item) => item.key === body.module)?.resources?.find((item) => item.key === body.resource && item.public_create);
  if (!resource?.public_endpoint || !manifest.site?.tenant_key) {
    return NextResponse.json({ detail: "This form is not enabled for the site." }, { status: 404 });
  }

  const allowed = new Set(resource.public_create_fields ?? []);
  const unsupported = Object.keys(body.payload).filter((key) => !allowed.has(key));
  if (unsupported.length) return NextResponse.json({ detail: "The form contains unsupported fields." }, { status: 400 });

  const response = await fetch(`${apiUrl}${resource.public_endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Tenant-Key": manifest.site.tenant_key },
    body: JSON.stringify(body.payload),
    cache: "no-store",
  });
  if (response.ok) return new NextResponse(null, { status: 202 });
  const error = await response.json().catch(() => null) as { detail?: string } | null;
  return NextResponse.json({ detail: error?.detail ?? "The CMS rejected this request." }, { status: response.status });
}
