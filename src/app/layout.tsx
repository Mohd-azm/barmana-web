import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SiteInteractions } from "@/components/providers/site-interactions";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import {
  brandAssets,
  companyProfile,
  companyContact,
} from "@/content/company-profile";
import { pageMetadata, configuredSiteUrl } from "@/lib/metadata";
import { StructuredData } from "@/components/seo/structured-data";
import "./globals.css";
import "../styles/pages.css";
import "../styles/resume-integration.css";
import "../styles/sales.css";
import "../styles/cms.css";
import "../styles/news.css";
import "../styles/blog-card.css";

const vazirmatn = localFont({
  src: "../../public/fonts/vazirmatn-arabic-wght-normal.woff2",
  variable: "--font-vazirmatn",
  display: "swap",
  weight: "100 900",
  preload: true,
});

const vazirmatnLatin = localFont({
  src: "../../public/fonts/vazirmatn-latin-wght-normal.woff2",
  variable: "--font-vazirmatn-latin",
  display: "swap",
  weight: "100 900",
  preload: false,
});

export const metadata: Metadata = {
  ...pageMetadata(companyProfile.tagline, companyProfile.shortDescription, "/"),
  applicationName: "بارمانا",
  icons: {
    icon: [
      { url: brandAssets.icon, sizes: "32x32", type: "image/png" },
      { url: "/favicon.ico", sizes: "32x32" },
    ],
    apple: [{ url: brandAssets.apple, sizes: "180x180", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#061B30",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="fa"
      dir="rtl"
      className={`${vazirmatn.variable} ${vazirmatnLatin.variable}`}
    >
      <body id="top">
        <StructuredData
          value={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: companyProfile.name,
            legalName: companyProfile.legalName,
            url: configuredSiteUrl()!.href,
            logo: new URL(brandAssets.mark2x, configuredSiteUrl()).href,
            telephone: companyContact.phone,
            email: companyContact.email,
          }}
        />
        <a className="skip-link" href="#main-content">
          رفتن به محتوای اصلی
        </a>
        <SiteInteractions>
          <SiteHeader />
          {children}
          <SiteFooter />
        </SiteInteractions>
      </body>
    </html>
  );
}
