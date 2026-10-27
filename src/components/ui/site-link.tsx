import NextLink from "next/link";
import type { ComponentProps } from "react";

// Route prefetch can preload another page's priority artwork into the current page.
// Keep navigation on demand unless a measured use case explicitly opts in.
export function SiteLink(props: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
