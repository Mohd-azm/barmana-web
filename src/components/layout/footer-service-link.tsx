"use client";

import { useSiteActions } from "@/components/providers/site-interactions";

export function FooterServiceLink({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const { openService } = useSiteActions();
  return (
    <button type="button" onClick={() => openService(id)}>
      {title}
    </button>
  );
}
