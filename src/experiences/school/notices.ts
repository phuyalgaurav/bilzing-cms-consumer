export type PublicSchoolMedia = {
  id: string;
  url: string;
  kind: "image" | "document";
  mime_type?: string;
  bytes?: number | null;
  title?: string;
  alt?: string;
  credit?: string;
};

export type SchoolRecord = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function safeSchoolMediaHref(value: unknown) {
  const raw = text(value);
  if (!raw || /[\\\s\u0000-\u001f]/.test(raw)) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === "https:") return raw;
    if (url.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname)) return raw;
  } catch {
    return "";
  }
  return "";
}

export function publicSchoolMedia(value: unknown): PublicSchoolMedia | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const media = value as Record<string, unknown>;
  const id = text(media.id);
  const url = safeSchoolMediaHref(media.url);
  const kind = media.kind;
  if (!id || !url || (kind !== "image" && kind !== "document")) return null;
  return {
    id,
    url,
    kind,
    mime_type: text(media.mime_type) || undefined,
    bytes: typeof media.bytes === "number" && Number.isFinite(media.bytes) && media.bytes >= 0 ? media.bytes : null,
    title: text(media.title) || undefined,
    alt: text(media.alt) || undefined,
    credit: text(media.credit) || undefined,
  };
}

export function schoolNoticeAttachments(record: SchoolRecord) {
  if (!Array.isArray(record.attachments)) return [] as PublicSchoolMedia[];
  return record.attachments.flatMap((item) => {
    const media = publicSchoolMedia(item);
    return media ? [media] : [];
  });
}

export function schoolPublicationFile(record: SchoolRecord) {
  const media = publicSchoolMedia(record.file_media);
  const canonicalId = text(record.file_media_id);
  return media?.kind === "document" && canonicalId && media.id === canonicalId ? media : null;
}

function validDateOnly(value: unknown) {
  const raw = text(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
  const date = new Date(`${raw}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === raw ? raw : "";
}

export function isCurrentSchoolRecord(record: SchoolRecord, todayUtc: string, now = Date.now()) {
  const publishedAt = text(record.published_at);
  if (publishedAt) {
    const timestamp = Date.parse(publishedAt);
    if (!Number.isFinite(timestamp) || timestamp > now) return false;
  }
  const expiry = text(record.expires_at);
  if (expiry) {
    const validExpiry = validDateOnly(expiry);
    if (!validExpiry || validExpiry < todayUtc) return false;
  }
  return true;
}

export function orderSchoolNotices(records: SchoolRecord[]) {
  return [...records].sort((left, right) => {
    const pinned = Number(right.is_pinned === true) - Number(left.is_pinned === true);
    if (pinned) return pinned;
    const pinOrder = (Number(left.pin_order) || 0) - (Number(right.pin_order) || 0);
    if (left.is_pinned === true && right.is_pinned === true && pinOrder) return pinOrder;
    const leftTime = Date.parse(text(left.published_at)) || 0;
    const rightTime = Date.parse(text(right.published_at)) || 0;
    return rightTime - leftTime;
  });
}

export function schoolNoticeParagraphs(value: unknown) {
  return text(value).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

export function formatSchoolFileSize(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return "";
  if (value < 1024) return `${value} bytes`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}
