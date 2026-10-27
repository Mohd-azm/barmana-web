"use client";

import type { ButtonHTMLAttributes } from "react";
import { useSiteActions } from "@/components/providers/site-interactions";

export function ServiceDetailsButton({
  serviceId,
  children,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "type"> & {
  serviceId: string;
}) {
  const { openService } = useSiteActions();
  return (
    <button {...props} type="button" onClick={() => openService(serviceId)}>
      {children}
    </button>
  );
}
