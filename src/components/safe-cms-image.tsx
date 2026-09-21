"use client";

import Image from "next/image";
import { useState } from "react";

type SafeCmsImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className: string;
  placeholderClassName: string;
  priority?: boolean;
  objectPosition?: string;
  mediaId?: string;
  placeholderColor?: string;
};

export function SafeCmsImage({ src, alt, sizes, className, placeholderClassName, priority = false, objectPosition = "50% 50%", mediaId = "", placeholderColor = "" }: SafeCmsImageProps) {
  const [failedSrc, setFailedSrc] = useState("");
  const [loadedSrc, setLoadedSrc] = useState("");
  const failed = failedSrc === src;
  const loaded = loadedSrc === src;
  if (!src) return null;
  if (failed) return <div className={`${placeholderClassName} media-error`.trim()} data-image-state="error" data-media-id={mediaId || undefined} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM7 16l3.5-4 2.5 3 2-2 2 3M9 9h.01" /></svg>
    <span>Image unavailable</span>
  </div>;
  return <div className={`${className} cms-image ${loaded ? "is-loaded" : "is-loading"}`} data-image-state={loaded ? "loaded" : "loading"}>
    <span className="cms-image-loading" aria-hidden="true" style={placeholderColor ? { "--media-placeholder-color": placeholderColor } as React.CSSProperties : undefined} />
    <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized style={{ objectPosition }} onLoad={() => setLoadedSrc(src)} onError={() => {
      window.dispatchEvent(new CustomEvent("bilzing:media-error", { detail: { assetId: mediaId || null } }));
      setFailedSrc(src);
    }} />
  </div>;
}
