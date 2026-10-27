import type { Metadata } from "next";
import { companyContact, brandAssets } from "@/content/company-profile";

export function configuredSiteUrl(): URL | undefined {
  const raw = process.env.SITE_URL || companyContact.website;
  const url = new URL(raw);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw new Error(
      "SITE_URL must be an HTTPS origin without credentials, a path, query or fragment.",
    );
  return url;
}
export function pageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  const base = configuredSiteUrl();
  return {
    title: `${title} | بارمانا`,
    description,
    ...(base ? { metadataBase: base, alternates: { canonical: path } } : {}),
    openGraph: {
      title: `${title} | بارمانا`,
      description,
      locale: "fa_IR",
      type: "website",
      siteName: "بارمانا",
      ...(base
        ? {
            url: new URL(path, base).href,
            images: [
              {
                url: new URL(brandAssets.openGraph, base).href,
                width: 1200,
                height: 630,
                alt: "گروه بارمانا؛ لوگوی رسمی و زمینه‌های فعالیت",
              },
            ],
          }
        : {}),
    },
  };
}
