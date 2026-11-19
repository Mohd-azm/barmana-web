"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";
import { OptimizedImage } from "@/components/ui/optimized-image";

export function BlogCardCover({
  src,
  alt,
  priority,
}: {
  src: string;
  alt: string;
  priority: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="blog-card__fallback"
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
      >
        <ImageOff size={28} aria-hidden="true" />
      </div>
    );
  }

  return (
    <OptimizedImage
      src={src}
      alt={alt}
      width={960}
      height={520}
      priority={priority}
      ref={(image) => {
        // A cached failure can occur before the card hydrates.
        if (image?.complete && !image.naturalWidth) setFailed(true);
      }}
      onError={() => setFailed(true)}
    />
  );
}
