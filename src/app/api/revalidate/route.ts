import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { manifestCacheTag, tenantResourcesCacheTag } from "@/lib/cache-tags";

type Payload = { tenant_key?: string; hostnames?: string[] };

function matchesSecret(request: Request) {
  const expected = process.env.CACHE_REVALIDATE_SECRET ?? "";
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  if (!matchesSecret(request)) return NextResponse.json({ detail: "Invalid revalidation secret." }, { status: 401 });
  const body = await request.json().catch(() => ({})) as Payload;
  const hostnames = [...new Set((body.hostnames ?? []).filter((value): value is string => typeof value === "string"))].slice(0, 100);
  for (const hostname of hostnames) revalidateTag(manifestCacheTag(hostname), { expire: 0 });
  if (typeof body.tenant_key === "string" && body.tenant_key) {
    revalidateTag(tenantResourcesCacheTag(body.tenant_key), { expire: 0 });
  }
  return NextResponse.json({ revalidated: true, hostnames: hostnames.length, resources: Boolean(body.tenant_key) });
}
