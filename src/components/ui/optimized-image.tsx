/* eslint-disable @next/next/no-img-element -- Local derivatives, srcSet and intrinsic dimensions are generated ahead of time; native images avoid hydration work. */
import type { ImgHTMLAttributes } from "react";

type OptimizedImageProps = Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "width" | "height"
> & {
  src: string;
  alt: string;
  width: number;
  height: number;
  fill?: boolean;
  priority?: boolean;
};

export function OptimizedImage({
  fill = false,
  priority = false,
  loading = "lazy",
  className = "",
  alt,
  width,
  height,
  ...props
}: OptimizedImageProps) {
  return (
    <img
      {...props}
      alt={alt}
      width={width}
      height={height}
      className={`${fill ? "optimized-image--fill" : ""} ${className}`}
      loading={priority ? "eager" : loading}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
