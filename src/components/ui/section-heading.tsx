import type { ReactNode } from "react";

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  id?: string;
  children?: ReactNode;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  children,
}: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div className="section-heading__copy">
        <span className="eyebrow">
          <span aria-hidden="true" />
          {eyebrow}
        </span>
        <h2 id={id}>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {children && <div className="section-heading__action">{children}</div>}
    </div>
  );
}
