import { NextResponse } from "next/server";

export function GET() {
  // A relative Location preserves the tenant hostname even behind a local
  // reverse proxy whose internal request URL may say localhost.
  const response = new NextResponse(null, { status: 303, headers: { Location: "/" } });
  response.cookies.set("bilzing_site_preview", "", { path: "/", maxAge: 0 });
  return response;
}
