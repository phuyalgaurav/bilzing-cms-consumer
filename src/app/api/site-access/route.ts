import { cmsFetch } from "@/lib/cms-fetch";
import { NextResponse } from "next/server";
const apiUrl = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
export async function POST(request: Request) {
  const hostname = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").split(":", 1)[0].toLowerCase();
  const { email, password } = await request.json() as { email?: string; password?: string };
  const response = await cmsFetch(`${apiUrl}/api/v1/public/site-access/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ hostname, email, password }) });
  const body = await response.json().catch(() => ({})) as { access_token?: string; detail?: string };
  if (!response.ok || !body.access_token) return NextResponse.json({ detail: body.detail ?? "Access was denied." }, { status: response.status });
  const result = NextResponse.json({ ok: true });
  result.cookies.set("bilzing_site_access", body.access_token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30, path: "/" });
  return result;
}
