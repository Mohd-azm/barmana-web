import type { CompanyMilestone } from "@/content/publications";
import { EmptyState } from "@/components/ui/empty-state";
import { Flag } from "lucide-react";
export function Timeline({
  milestones,
}: {
  milestones: readonly CompanyMilestone[];
}) {
  const approved = milestones.filter((item) => item.publicationApproved);
  if (!approved.length)
    return (
      <EmptyState
        compact
        icon="chart"
        title="مسیر رشد، با روایت دقیق"
        description="رویدادها و سال‌های مهم فعالیت شرکت، پس از تأیید تاریخچه رسمی منتشر می‌شوند."
      />
    );
  return (
    <ol className="company-timeline">
      {approved.map((item) => (
        <li key={item.id}>
          <span className="timeline-year">{item.year}</span>
          <Flag size={24} aria-hidden="true" />
          <h3>{item.title}</h3>
          <p>{item.description}</p>
        </li>
      ))}
    </ol>
  );
}
