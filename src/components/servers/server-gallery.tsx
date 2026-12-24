"use client";

import { useState } from "react";
import Image from "next/image";
import type { ServerImage } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/** Main photo with thumbnails. Only rendered when a model has at least one image. */
export function ServerGallery({ images }: { images: ServerImage[] }) {
  const [active, setActive] = useState(0);
  const current = images[active] ?? images[0];
  if (!current) return null;

  return (
    <div className="w-full max-w-md space-y-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-hero-border bg-hero-foreground/5">
        <Image
          src={current.src}
          alt={current.alt}
          fill
          sizes="(max-width: 1024px) 100vw, 448px"
          className="object-contain"
          preload
        />
      </div>
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2">
          {images.map((image, index) => (
            <li key={image.src}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-current={index === active}
                className={cn(
                  "relative block size-16 overflow-hidden rounded-lg border bg-card transition-colors",
                  index === active ? "border-primary" : "border-border hover:border-primary/50",
                )}
              >
                <Image src={image.src} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
