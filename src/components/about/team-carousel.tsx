"use client";
import { useId, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { EmptyState } from "@/components/ui/empty-state";
import type { TeamMember } from "@/content/publications";
import { persianNumber } from "@/lib/catalog";
export function TeamMemberCard({ member }: { member: TeamMember }) {
  return (
    <article className="team-card">
      <OptimizedImage
        src={member.image}
        alt={member.imageAlt}
        width={480}
        height={400}
      />
      <div>
        <h3>{member.name}</h3>
        <p>{member.role}</p>
        {member.biography && <p>{member.biography}</p>}
        {member.professionalUrl && (
          <a
            className="text-link"
            href={member.professionalUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            پروفایل حرفه‌ای
            <ExternalLink size={15} aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
export function TeamCarousel({ members }: { members: readonly TeamMember[] }) {
  const approved = members.filter((member) => member.publicationApproved);
  const [index, setIndex] = useState(0);
  const id = useId();
  if (!approved.length)
    return (
      <EmptyState
        compact
        icon="users"
        title="آشنایی با همراهان بارمانا"
        description="معرفی اعضای تیم پس از تأیید اطلاعات و دریافت اجازه انتشار تصویر در این بخش قرار می‌گیرد."
      />
    );
  const groups = Math.ceil(approved.length / 4);
  const current = index % groups;
  const move = (direction: number) =>
    setIndex((previous) => (previous + direction + groups) % groups);
  return (
    <div
      className="team-carousel"
      role="region"
      aria-roledescription="نمایش اسلاید"
      aria-label="اعضای تیم"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          move(1);
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          move(-1);
        }
      }}
    >
      <div id={id} className="team-grid">
        {approved.slice(current * 4, current * 4 + 4).map((member) => (
          <TeamMemberCard key={member.id} member={member} />
        ))}
      </div>
      {groups > 1 && (
        <div className="carousel-controls">
          <button
            className="icon-button"
            type="button"
            onClick={() => move(-1)}
            aria-controls={id}
            aria-label="اعضای قبلی"
          >
            <ChevronRight aria-hidden="true" />
          </button>
          <p role="status">
            گروه {persianNumber(current + 1)} از {persianNumber(groups)}
          </p>
          <button
            className="icon-button"
            type="button"
            onClick={() => move(1)}
            aria-controls={id}
            aria-label="اعضای بعدی"
          >
            <ChevronLeft aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
