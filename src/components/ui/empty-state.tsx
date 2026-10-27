import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/content/site";
export function EmptyState({
  title,
  description,
  icon = "folder",
  children,
  compact = false,
  headingLevel = 3,
}: {
  title: string;
  description: string;
  icon?: IconName;
  children?: ReactNode;
  compact?: boolean;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <div className={`empty-state ${compact ? "empty-state--compact" : ""}`}>
      <span className="empty-state__icon">
        <Icon name={icon} size={32} />
      </span>
      <Heading>{title}</Heading>
      <p>{description}</p>
      {children}
    </div>
  );
}
