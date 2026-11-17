import type { Metadata } from "next";
import "@/styles/admin.css";
export const metadata: Metadata = {
  title: "مدیریت محتوای بارمانا",
  robots: { index: false, follow: false },
  alternates: { canonical: null },
  openGraph: { title: "مدیریت محتوای بارمانا" },
};
export const dynamic = "force-dynamic";
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
