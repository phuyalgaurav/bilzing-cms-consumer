import { NextRequest, NextResponse } from "next/server";

// A signed preview link is issued by Django. The host-only, HTTP-only cookie
// keeps the same draft visible while navigating internal pages and submitting
// a test form; Django revalidates the token for every preview manifest read.
export function proxy(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("preview");
  if (token && token.length <= 4096) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete("preview");
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.set("bilzing_site_preview", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      maxAge: 3600,
      path: "/",
    });
    return response;
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next|api|favicon.ico).*)"] };
