"use client";

import { OptimizedImage as Image } from "@/components/ui/optimized-image";
import { useId, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, ShieldCheck } from "lucide-react";
import type { Testimonial } from "@/content/site";

export function TestimonialSlider({
  items,
}: {
  items: readonly Testimonial[];
}) {
  const approved = items.filter((item) => item.publicationApproved);
  const [index, setIndex] = useState(0);
  const id = useId();
  const currentIndex = approved.length ? index % approved.length : 0;
  const current = approved[currentIndex];

  if (!current)
    return (
      <div className="testimonial-empty">
        <span className="testimonial-empty__icon">
          <ShieldCheck size={29} aria-hidden="true" />
        </span>
        <div>
          <h3>روایت همکاری، با اجازه صاحب آن</h3>
          <p>
            نظرات مشتریان پس از تأیید و دریافت اجازه انتشار، در این بخش قرار
            می‌گیرند.
          </p>
        </div>
        <Quote className="testimonial-quote" size={34} aria-hidden="true" />
      </div>
    );

  function move(delta: number) {
    setIndex(
      (previous) => (previous + delta + approved.length) % approved.length,
    );
  }

  return (
    <div
      className="testimonial-slider"
      role="region"
      aria-roledescription="اسلایدر"
      aria-label="تجربه مشتریان"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          move(1);
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          move(-1);
        }
      }}
    >
      <div
        className="testimonial-card"
        id={id}
        aria-live="polite"
        aria-atomic="true"
      >
        <Quote className="testimonial-quote" size={32} aria-hidden="true" />
        <blockquote>
          <p>{current.quote}</p>
          <footer>
            <strong>{current.name}</strong>
            <span>{current.role}</span>
          </footer>
        </blockquote>
        {current.avatar && (
          <Image
            src={current.avatar}
            width={64}
            height={64}
            alt={`تصویر ${current.name}`}
            className="testimonial-avatar"
          />
        )}
      </div>
      {approved.length > 1 && (
        <div className="slider-controls">
          <button
            className="icon-button"
            aria-label="نظر قبلی"
            aria-controls={id}
            onClick={() => move(-1)}
          >
            <ChevronRight size={18} />
          </button>
          <span aria-live="polite">
            {new Intl.NumberFormat("fa-IR").format(currentIndex + 1)} از{" "}
            {new Intl.NumberFormat("fa-IR").format(approved.length)}
          </span>
          <button
            className="icon-button"
            aria-label="نظر بعدی"
            aria-controls={id}
            onClick={() => move(1)}
          >
            <ChevronLeft size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
