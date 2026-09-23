import { cmsFetch } from "@/lib/cms-fetch";
import { NextResponse } from "next/server";

const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

type PublicResource = { key?: string; public_endpoint?: string; public_create?: boolean; public_create_fields?: string[] };
type PublicModule = { key?: string; resources?: PublicResource[] };

function requestCookie(request: Request, name: string) {
  const raw = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
  if (!raw) return undefined;
  try { return decodeURIComponent(raw); } catch { return undefined; }
}

export async function POST(request: Request) {
  try {
  const hostname = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":", 1)[0].toLowerCase();
  if (!hostname) return NextResponse.json({ detail: "Hostname is required." }, { status: 400 });

  const body = await request.json().catch(() => null) as { module?: string; resource?: string; payload?: Record<string, unknown> } | null;
  if (!body?.module || !body.resource || !body.payload || typeof body.payload !== "object" || Array.isArray(body.payload)) {
    return NextResponse.json({ detail: "The submission is incomplete." }, { status: 400 });
  }

  const accessToken = requestCookie(request, "bilzing_site_access");
  const previewToken = requestCookie(request, "bilzing_site_preview");
  const manifestQuery = new URLSearchParams({ hostname });
  if (previewToken) manifestQuery.set("preview", previewToken);
  const manifestResponse = await cmsFetch(`${apiUrl}/api/v1/public/site-manifest/?${manifestQuery}`, {
    headers: accessToken ? { "X-Site-Access": accessToken } : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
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

  const response = await cmsFetch(`${apiUrl}${resource.public_endpoint}`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Tenant-Key": manifest.site.tenant_key, ...(previewToken ? { "X-Site-Preview": previewToken } : {}) },
    body: JSON.stringify(body.payload),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (response.ok) return process.env.CMS_MOCK_MODE === "true"
    ? NextResponse.json({ mock: true }, { status: 202 })
    : new NextResponse(null, { status: 202 });
  const error = await response.json().catch(() => null) as Record<string, unknown> | null;
  const details = error ? Object.entries(error).flatMap(([field, value]) => {
    const messages = Array.isArray(value) ? value.filter((item) => typeof item === "string") : typeof value === "string" ? [value] : [];
    return messages.map((message) => `${field === "detail" || field === "non_field_errors" ? "" : `${field.replaceAll("_", " ")}: `}${message}`);
  }).join(" ") : "";
  const responseBody: { detail: string; retry_after_seconds?: number } = {
    detail: response.status >= 500 ? "The service is temporarily unavailable. Please try again shortly." : details || "Please check your details and try again.",
  };
  const responseHeaders = new Headers();
  if (response.status === 429) {
    const upstreamRetry = response.headers.get("Retry-After");
    const retryFromHeader = upstreamRetry && /^\d+$/.test(upstreamRetry) ? Number(upstreamRetry) : 0;
    const rateLimit = error?.rate_limit && typeof error.rate_limit === "object" && !Array.isArray(error.rate_limit)
      ? error.rate_limit as Record<string, unknown>
      : null;
    const retryFromBody = typeof rateLimit?.retry_after_seconds === "number" ? rateLimit.retry_after_seconds : 0;
    const retryAfter = Math.min(86400, Math.max(0, Math.ceil(retryFromHeader || retryFromBody)));
    if (retryAfter > 0) {
      responseBody.retry_after_seconds = retryAfter;
      responseHeaders.set("Retry-After", String(retryAfter));
    }
    for (const header of ["X-RateLimit-Scope", "X-RateLimit-Limit"]) {
      const value = response.headers.get(header);
      if (value) responseHeaders.set(header, value);
    }
  }
  return NextResponse.json(responseBody, { status: response.status, headers: responseHeaders });
  } catch {
    return NextResponse.json({ detail: "We could not confirm delivery. Please check your connection before trying again." }, { status: 502 });
  }
}
