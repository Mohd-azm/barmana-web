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
  src,
  ...props
}: OptimizedImageProps) {
  const responsiveProject =
    src.startsWith("/images/projects/") ||
    src.startsWith("/images/project-captures/");
  const projectStem = responsiveProject ? src.slice(0, -5) : "";
  return (
    <img
      {...props}
      src={src}
      {...(responsiveProject
        ? {
            srcSet: `${projectStem}-640.webp 640w, ${projectStem}-960.webp 960w, ${src} 1280w`,
            sizes:
              props.sizes ??
              "(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 820px",
          }
        : {})}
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
