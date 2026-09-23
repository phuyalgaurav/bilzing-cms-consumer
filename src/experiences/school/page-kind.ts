const aboutRouteAliases = new Set(["about", "about-us", "our-school", "our-story", "history"]);

export function isSchoolAboutPage(path: string, title: string) {
  const firstSegment = path.split("/").filter(Boolean)[0]?.toLowerCase() ?? "";
  if (aboutRouteAliases.has(firstSegment)) return true;

  const normalizedTitle = title.trim().toLowerCase().replace(/\s+/g, " ");
  return /^(about(?:\s|$)|our school(?:\s|$)|our story(?:\s|$)|school history(?:\s|$))/.test(normalizedTitle);
}

export function isSchoolPrincipalRecord(record: Record<string, unknown>) {
  const role = typeof record.role === "string" ? record.role.trim() : "";
  return /principal|head\s*(?:teacher|master)/i.test(role);
}

export function isSchoolPrincipalPortrait(name: string, role: string, assetAlt: string) {
  const description = assetAlt.trim().toLowerCase().replace(/\s+/g, " ");
  if (!description) return false;
  const normalizedName = name.trim().toLowerCase().replace(/\s+/g, " ");
  if (normalizedName.length > 2 && description.includes(normalizedName)) return true;
  return /\b(?:principal|head teacher|headmaster|headmistress|school leader|portrait|headshot)\b/i.test(description) &&
    /principal|head\s*(?:teacher|master)/i.test(role);
}

export function isSchoolNamedPortrait(name: string, assetAlt: string) {
  const normalizedName = name.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  const description = assetAlt.trim().toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
  const groupPhoto = /\b(?:students?|children|class(?:room|mates)?|group|team photo|school field|football|laboratory|\blab\b|assembly)\b/i.test(description);
  return !groupPhoto && normalizedName.length > 2 && description.includes(normalizedName);
}

export function isSchoolMediaRightsCurrent(status: unknown, expiresAt: unknown, today = new Date().toISOString().slice(0, 10)) {
  if (status === "restricted" || status === "expired") return false;
  if (status !== "unknown" && status !== "cleared") return false;
  if (expiresAt === null || expiresAt === undefined || expiresAt === "") return true;
  if (typeof expiresAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(expiresAt)) return false;
  const parsed = new Date(`${expiresAt}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== expiresAt) return false;
  return expiresAt >= today;
}

export function isSchoolDemoPlaceholder(value: unknown) {
  if (typeof value !== "string") return false;
  return /^\s*this demonstration page is ready for the .+? module\b[\s\S]*\bfrom bilzing admin\.\s*$/i.test(value);
}

export function schoolAuthoredExcerpt(excerpt: string, sections: Array<{ body?: string }>) {
  const normalizedExcerpt = excerpt.trim().replace(/\s+/g, " ").toLowerCase();
  if (!normalizedExcerpt) return excerpt;
  const repeatedInSection = sections.some((section) =>
    typeof section.body === "string" && section.body.trim().replace(/\s+/g, " ").toLowerCase() === normalizedExcerpt,
  );
  return repeatedInSection ? "" : excerpt;
}

export function schoolAboutExcerpt(path: string, title: string, excerpt: string, sections: Array<{ body?: string }>) {
  return isSchoolAboutPage(path, title) ? schoolAuthoredExcerpt(excerpt, sections) : excerpt;
}

export type ApplicationWindowState = "upcoming" | "open" | "closed" | "unspecified";

export function applicationWindowState(startValue: unknown, endValue: unknown, today = new Date().toISOString().slice(0, 10)): ApplicationWindowState {
  const dateOnly = (value: unknown) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? value : "";
  };
  const start = dateOnly(startValue);
  const end = dateOnly(endValue);
  if (end && end < today) return "closed";
  if (start && start > today) return "upcoming";
  if (start || end) return "open";
  return "unspecified";
}
