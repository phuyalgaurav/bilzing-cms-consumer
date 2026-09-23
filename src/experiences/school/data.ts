import type { Manifest, ManifestPage } from "@/lib/manifest";
import { manifestFeatures, manifestResource } from "@/lib/public-features";
import { publicRecords } from "@/lib/manifest";
import { resolveMedia } from "@/lib/media";
import { sectionUsesFeature } from "@/lib/section-features";
import { isSchoolPrincipalPortrait } from "@/experiences/school/page-kind";

export type SchoolRecord = Record<string, unknown>;

export type SchoolHomeData = {
  programmes: SchoolRecord[];
  principal?: SchoolRecord;
  notices: SchoolRecord[];
  publications: SchoolRecord[];
  gallery: SchoolRecord[];
  paths: {
    programmes: string;
    principal: string;
    notices: string;
    publications: string;
    gallery: string;
    admissions: string;
    contact: string;
  };
  show: {
    programmes: boolean;
    principal: boolean;
    notices: boolean;
    publications: boolean;
    gallery: boolean;
    admissions: boolean;
    contact: boolean;
  };
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeLabel(value: unknown) {
  return text(value).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function recordTitle(record: SchoolRecord) {
  return text(record.title) || text(record.name);
}

function authoredFeatureTitles(page: ManifestPage) {
  const titles = new Set<string>();
  for (const section of page.sections) {
    if (section.type !== "feature_grid" || !Array.isArray(section.props?.items)) continue;
    for (const item of section.props.items) {
      if (!item || typeof item !== "object" || Array.isArray(item)) continue;
      const row = item as Record<string, unknown>;
      const title = normalizeLabel(row.title ?? row.name);
      if (title) titles.add(title);
    }
  }
  return titles;
}

function authoredMediaIds(page: ManifestPage) {
  const mediaIds = new Set<string>();
  const visit = (value: unknown, key = "") => {
    if (Array.isArray(value)) {
      if (/^(media|image|asset)[_-]?ids?$/i.test(key)) {
        for (const item of value) if (typeof item === "string" && item) mediaIds.add(item);
      }
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") {
      if (/^(media|image|asset)[_-]?id$/i.test(key) && typeof value === "string" && value) mediaIds.add(value);
      return;
    }
    for (const [childKey, child] of Object.entries(value)) visit(child, childKey);
  };
  for (const section of page.sections) visit(section.props);
  return mediaIds;
}

function hasPathLink(page: ManifestPage, paths: string[]) {
  const availablePaths = paths.filter(Boolean);
  if (!availablePaths.length) return false;
  let found = false;
  const matchesPath = (candidate: string) => availablePaths.some((path) =>
    candidate === path || candidate.startsWith(`${path}/`) || path.startsWith(`${candidate}/`),
  );
  const visit = (value: unknown, key = "") => {
    if (found) return;
    if (typeof value === "string") {
      if (["href", "cta_href", "path"].includes(key) && matchesPath(value)) found = true;
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (value && typeof value === "object") {
      for (const [childKey, child] of Object.entries(value)) visit(child, childKey);
    }
  };
  for (const section of page.sections) visit(section.props);
  return found;
}

async function records(
  manifest: Manifest,
  moduleKey: string,
  resourceKey: string,
): Promise<SchoolRecord[]> {
  if (!manifestResource(manifest, moduleKey, resourceKey, "read")) return [];
  try {
    return await publicRecords(manifest, moduleKey, resourceKey, {
      maxResponseBytes: 256 * 1024,
      ordering: "sort_order",
    }) as SchoolRecord[];
  } catch {
    return [];
  }
}

function firstPath(
  manifest: Manifest,
  moduleKey: string,
  resourceKey: string,
  fallback: string,
) {
  const feature = manifestFeatures(manifest).find((item) =>
    item.module === moduleKey && item.read === resourceKey && item.enabled !== false,
  );
  return feature?.path ?? fallback;
}

export async function loadSchoolHomeData(
  manifest: Manifest,
  page: ManifestPage,
): Promise<SchoolHomeData> {
  const admissionsPaths = manifestFeatures(manifest).filter((item) =>
    item.module === "admissions" && item.enabled !== false && (item.read === "programs" || item.create === "applications"),
  ).map((item) => item.path);
  const contactPaths = manifestFeatures(manifest).filter((item) =>
    item.module === "contact_management" && item.enabled !== false && item.create === "inquiries",
  ).map((item) => item.path);
  const show = {
    programmes: !page.sections.some((section) => sectionUsesFeature(section, "admissions", "programs")),
    principal: !page.sections.some((section) => sectionUsesFeature(section, "team_management", "team-members")),
    notices: !page.sections.some((section) => sectionUsesFeature(section, "blog", "notices")),
    publications: !page.sections.some((section) => sectionUsesFeature(section, "document_management", "publications")),
    gallery: !page.sections.some((section) => sectionUsesFeature(section, "gallery", "gallery-items")),
    admissions: !page.sections.some((section) => sectionUsesFeature(section, "admissions", "programs", "applications")) && !hasPathLink(page, admissionsPaths),
    contact: !page.sections.some((section) => sectionUsesFeature(section, "contact_management", undefined, "inquiries")) &&
      !hasPathLink(page, contactPaths),
  };
  show.contact = show.contact && show.admissions;

  const [programmeRows, teamRows, notices, publications, gallery] = await Promise.all([
    show.programmes ? records(manifest, "admissions", "programs") : Promise.resolve([]),
    show.principal ? records(manifest, "team_management", "team-members") : Promise.resolve([]),
    show.notices ? records(manifest, "blog", "notices") : Promise.resolve([]),
    show.publications ? records(manifest, "document_management", "publications") : Promise.resolve([]),
    show.gallery ? records(manifest, "gallery", "gallery-items") : Promise.resolve([]),
  ]);

  const authoredTitles = authoredFeatureTitles(page);
  const authoredMedia = authoredMediaIds(page);
  const principalCandidate = teamRows.find((record) => {
    const role = typeof record.role === "string" ? record.role : "";
    return /principal|head ?teacher|head ?master/i.test(role);
  });
  const candidateMedia = principalCandidate
    ? resolveMedia(manifest, principalCandidate, recordTitle(principalCandidate))
    : null;
  const candidateRole = typeof principalCandidate?.role === "string" ? principalCandidate.role : "";
  const principal = candidateMedia?.assetId && candidateMedia.asset && candidateMedia.src &&
    isSchoolPrincipalPortrait(recordTitle(principalCandidate ?? {}), candidateRole, candidateMedia.asset.alt) &&
    !authoredMedia.has(candidateMedia.assetId)
    ? principalCandidate
    : undefined;
  const programmes = programmeRows.filter((record) => !authoredTitles.has(normalizeLabel(recordTitle(record))));
  const uniqueGallery = gallery.filter((record) => {
    const media = resolveMedia(manifest, record, recordTitle(record));
    return !media.assetId || !authoredMedia.has(media.assetId);
  });
  return {
    programmes: programmes.slice(0, 4),
    principal,
    notices: notices.slice(0, 4),
    publications: publications.slice(0, 4),
    gallery: uniqueGallery.slice(0, 5),
    paths: {
      programmes: firstPath(manifest, "admissions", "programs", "/admissions"),
      principal: firstPath(manifest, "team_management", "team-members", "/team"),
      notices: firstPath(manifest, "blog", "notices", "/notices"),
      publications: firstPath(manifest, "document_management", "publications", "/publications"),
      gallery: firstPath(manifest, "gallery", "gallery-items", "/gallery"),
      admissions: manifestResource(manifest, "admissions", "applications", "create")
        ? manifestFeatures(manifest).find((item) => item.module === "admissions" && item.create === "applications" && item.enabled !== false)?.path ?? "/admissions"
        : "",
      contact: manifestResource(manifest, "contact_management", "inquiries", "create")
        ? manifestFeatures(manifest).find((item) => item.module === "contact_management" && item.create === "inquiries" && item.enabled !== false)?.path ?? "/contact"
        : "",
    },
    show,
  };
}
