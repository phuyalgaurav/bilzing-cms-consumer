"use client";

import Image from "next/image";
import { useState } from "react";

type SafeCmsImageProps = {
  src: string;
  alt: string;
  sizes: string;
  className: string;
  placeholderClassName: string;
  placeholder: string;
  priority?: boolean;
};

export function SafeCmsImage({ src, alt, sizes, className, placeholderClassName, placeholder, priority = false }: SafeCmsImageProps) {
  const [failedSrc, setFailedSrc] = useState("");
  const [loadedSrc, setLoadedSrc] = useState("");
  const failed = failedSrc === src;
  const loaded = loadedSrc === src;
  if (!src || failed) return <div className={placeholderClassName} aria-hidden="true"><span>{placeholder}</span></div>;
  return <div className={`${className} cms-image ${loaded ? "is-loaded" : "is-loading"}`} data-image-state={loaded ? "loaded" : "loading"}>
    <span className="cms-image-loading" aria-hidden="true" />
    <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized onLoad={() => setLoadedSrc(src)} onError={() => setFailedSrc(src)} />
  </div>;
}
