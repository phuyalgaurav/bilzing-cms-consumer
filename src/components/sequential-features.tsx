"use client";

import { FullScreenScrollFX } from "@/components/ui/full-screen-scroll-fx";

type Feature = { title: string; description: string; image?: string };

type SequentialFeaturesProps = { items: Feature[]; title: string; body?: string };

export function SequentialFeatures({ items, title }: SequentialFeaturesProps) {
  return <FullScreenScrollFX
    className="sequential-fx"
    header={<><p className="chapter-label">The approach</p><h2>{title}</h2></>}
    footer={<span>Scroll to move through the process</span>}
    sections={items.map((item, index) => ({
      id: `${item.title}-${index}`,
      title: item.title,
      background: item.image,
    }))}
  />;
}
