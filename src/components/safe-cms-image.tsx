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
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={placeholderClassName} aria-hidden="true"><span>{placeholder}</span></div>;
  return <div className={className}><Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized onError={() => setFailed(true)} /></div>;
}
