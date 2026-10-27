import type { MetadataRoute } from "next";
import { companyProfile } from "@/content/company-profile";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: companyProfile.tradeName,
    short_name: companyProfile.name,
    description: companyProfile.shortDescription,
    lang: "fa",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#061B30",
    theme_color: "#061B30",
    icons: [192, 512].map((size) => ({
      src: `/brand/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose: "any",
    })),
  };
}
