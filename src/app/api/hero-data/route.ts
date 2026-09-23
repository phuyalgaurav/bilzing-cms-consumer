import { NextRequest, NextResponse } from "next/server";
import { loadManifest, publicRecords } from "@/lib/manifest";

const keyPattern = /^[a-z][a-z0-9_:-]{0,63}$/i;
const maxRecords = 50;

export async function GET(request: NextRequest) {
  const moduleKey = request.nextUrl.searchParams.get("module") ?? "";
  const resourceKey = request.nextUrl.searchParams.get("resource") ?? "";
  const id = request.nextUrl.searchParams.get("id");
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  const ordering = request.nextUrl.searchParams.get("ordering") ?? undefined;
  const page = Number(request.nextUrl.searchParams.get("page") ?? "1");
  const pageSize = Number(request.nextUrl.searchParams.get("page_size") ?? request.nextUrl.searchParams.get("limit") ?? String(maxRecords));
  if (!keyPattern.test(moduleKey) || !keyPattern.test(resourceKey)) {
    return NextResponse.json({ detail: "Invalid public resource." }, { status: 400 });
  }
  if ((search !== undefined && search.length > 120) || (ordering !== undefined && !/^-?(title|slug|created_at|updated_at)$/.test(ordering))) {
    return NextResponse.json({ detail: "Invalid public resource query." }, { status: 400 });
  }
  if (!Number.isInteger(page) || page < 1 || page > 1000 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > maxRecords) {
    return NextResponse.json({ detail: "Page and page_size must be between 1 and their supported limits." }, { status: 400 });
  }
  try {
    const manifest = await loadManifest();
    const resource = manifest.modules.find((module) => module.key === moduleKey)?.resources.find((item) => item.key === resourceKey && item.public_read);
    if (!resource) return NextResponse.json({ detail: "That public resource is not enabled." }, { status: 404 });
    const records = await publicRecords(manifest, moduleKey, resourceKey, { maxResponseBytes: 256 * 1024, search, ordering });
    if (id) {
      const record = records.find((item) => {
        if (!item || typeof item !== "object") return false;
        const value = (item as Record<string, unknown>).id ?? (item as Record<string, unknown>).slug;
        return String(value) === id;
      });
      return record ? NextResponse.json(record) : NextResponse.json({ detail: "Public record not found." }, { status: 404 });
    }
    const start = (page - 1) * pageSize;
    return NextResponse.json(records.slice(start, start + pageSize));
  } catch {
    return NextResponse.json({ detail: "Public data is temporarily unavailable." }, { status: 502 });
  }
}
