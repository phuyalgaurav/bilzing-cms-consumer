import type { Manifest, MediaAsset, MediaPreset } from "@/lib/manifest";

type MediaSource = Record<string, unknown>;

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function safeMediaUrl(value: unknown) {
  const url = text(value);
  return (url.startsWith("/") && !url.startsWith("//")) ||
    url.startsWith("https://") ||
    url.startsWith("http://localhost") ||
    url.startsWith("http://127.0.0.1")
    ? url
    : "";
}

export type ResolvedMedia = {
  asset?: MediaAsset;
  assetId: string;
  alt: string;
  caption: string;
  credit: string;
  dominantColor: string;
  focalPoint: { x: number; y: number };
  preset?: MediaPreset;
  src: string;
};

function embeddedAsset(value: unknown): MediaAsset | undefined {
  if (!value || typeof value !== "object") return undefined;
  const asset = value as Record<string, unknown>;
  const id = text(asset.id);
  const url = safeMediaUrl(asset.url);
  if (!id || !url || asset.kind !== "image") return undefined;
  return asset as unknown as MediaAsset;
}

export function resolveMedia(
  manifest: Pick<Manifest, "media" | "media_presets">,
  source: MediaSource,
  fallbackAlt = "",
): ResolvedMedia {
  const mediaId = text(source.media_id) || text(source.featured_media_id) || text(source.photo_media_id);
  const preset = manifest.media_presets?.[text(source.preset)];
  const embedded = embeddedAsset(source.media) ?? embeddedAsset(source.featured_media) ?? embeddedAsset(source.photo_media);
  const focal = source.focal_point && typeof source.focal_point === "object" ? source.focal_point as Record<string, unknown> : {};
  const focalPoint = {
    x: typeof focal.x === "number" && focal.x >= 0 && focal.x <= 1 ? focal.x : 0.5,
    y: typeof focal.y === "number" && focal.y >= 0 && focal.y <= 1 ? focal.y : 0.5,
  };
  const asset = (mediaId ? manifest.media?.[mediaId] : undefined) ??
    (embedded && (!mediaId || embedded.id === mediaId) ? embedded : undefined);
  if (asset?.kind === "image") {
    return {
      asset,
      assetId: asset.id,
      alt: source.decorative === true
        ? ""
        : text(source.alt) || text(source.alt_text) || asset.alt || fallbackAlt,
      caption: text(source.caption),
      credit: text(asset.credit),
      dominantColor: text(asset.dominant_color),
      focalPoint,
      preset,
      src: safeMediaUrl(asset.url),
    };
  }

  const legacyUrl =
    source.image ??
    source.image_url ??
    source.cover_image ??
    source.featured_image ??
    source.thumbnail ??
    source.photo ??
    source.url ??
    source.src;
  return {
    assetId: mediaId,
    alt: source.decorative === true
      ? ""
      : text(source.alt) || text(source.alt_text) || fallbackAlt,
    caption: text(source.caption),
    credit: "",
    dominantColor: "",
    focalPoint,
    preset,
    src: safeMediaUrl(legacyUrl),
  };
}

export function mediaPresentation(media: ResolvedMedia, fallbackSizes: string) {
  return {
    className: media.preset ? `media-preset-${media.preset.key.replaceAll("_", "-")}` : "",
    fit: media.preset?.fit ?? "cover",
    priority: media.preset?.priority ?? false,
    sizes: media.preset?.sizes || fallbackSizes,
    objectPosition: `${media.focalPoint.x * 100}% ${media.focalPoint.y * 100}%`,
  };
}
